import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { Card, Button, message, Spin, Tabs, Badge, Radio, Input, Tag, Empty, Modal, Tooltip, Row, Col, Statistic } from "antd";
import { GiftOutlined, SearchOutlined, FireOutlined, StarOutlined, CrownOutlined, TrophyOutlined, RocketOutlined } from "@ant-design/icons";
import axios from "axios";
import "../styles/Rewards.css";
import { rewards as rewardData } from "../Data/data";
import { setUser } from "../redux/features/userSlice";
import Layout from "../components/Layout";

const { Search } = Input;

const Rewards = () => {
  const { user } = useSelector((state) => state.user);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(false);
  const [redeeming, setRedeeming] = useState(null);
  const [myRewards, setMyRewards] = useState([]);
  const [filter, setFilter] = useState('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [selectedReward, setSelectedReward] = useState(null);
  const [rewardStats, setRewardStats] = useState(null);
  const [popularRewards, setPopularRewards] = useState([]);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const categories = useMemo(() => {
    const source = catalog.length ? catalog : rewardData;
    const allCategories = [...new Set(source.map(item => item.category || item.company))];
    return ['all', ...allCategories];
  }, [catalog]);

  useEffect(() => {
    fetchCatalog();
    fetchMyRewards();
    fetchRewardStats();
    fetchPopularRewards();
  }, []);

  // Redirect admin users to admin rewards page
  useEffect(() => {
    if (user && user.isAdmin) {
      // Replace navigation so user cannot go back to public rewards with back button
      navigate('/admin/rewards', { replace: true });
    }
  }, [user, navigate]);

  const fetchCatalog = async () => {
    try {
      const { data } = await axios.get('/api/v1/rewards/catalog');
      if (data && data.success) {
        const mapped = (data.data || []).map((item) => {
          if (item.url && item.url.startsWith('/')) {
            return { ...item, url: (process.env.PUBLIC_URL || '') + item.url };
          }
          const local = rewardData.find(r => String(r.id) === String(item.id));
          if (local && local.url) return { ...item, url: local.url };
          return item;
        });

        const combined = [...(rewardData || [])];
        mapped.forEach((serverItem) => {
          const exists = combined.some(d => String(d.id) === String(serverItem.id));
          if (!exists) combined.push(serverItem);
        });

        setCatalog(combined);
        return;
      }
    } catch (err) {
      console.error('Failed to fetch catalog, falling back to local data', err);
    }
    setCatalog(rewardData || []);
  };

  const fetchMyRewards = async () => {
    const token = localStorage.getItem('token');
    if (!token) return setMyRewards([]);
    try {
      const { data } = await axios.get('/api/v1/rewards/my', { headers: { Authorization: 'Bearer ' + token } });
      if (data.success) setMyRewards(data.data || []);
    } catch (err) {
      console.error("Failed to fetch rewards:", err);
    }
  };

  const fetchRewardStats = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const { data } = await axios.get('/api/v1/rewards/stats', { 
        headers: { Authorization: 'Bearer ' + token } 
      });
      if (data.success) {
        setRewardStats(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch reward stats:", err);
    }
  };

  const fetchPopularRewards = async () => {
    try {
      const { data } = await axios.get('/api/v1/rewards/popular');
      if (data.success) {
        const mapped = (data.data || []).map((item) => {
          const local = rewardData.find(r => String(r.id) === String(item.id));
          if (local && local.url) return { ...item, url: local.url };
          if (item.url && typeof item.url === 'string' && item.url.startsWith('/')) {
            return { ...item, url: (process.env.PUBLIC_URL || '') + item.url };
          }
          return item;
        });
        setPopularRewards(mapped);
      }
    } catch (err) {
      console.error("Failed to fetch popular rewards:", err);
    }
  };

  const filteredRewards = useMemo(() => {
    let filtered = [...catalog];
    
    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(item => (item.category || item.company) === categoryFilter);
    }
    
    switch (sortBy) {
      case 'points-low':
        filtered.sort((a, b) => a.coin - b.coin);
        break;
      case 'points-high':
        filtered.sort((a, b) => b.coin - a.coin);
        break;
      case 'name':
        filtered.sort((a, b) => a.company.localeCompare(b.company));
        break;
      case 'popular':
        filtered.sort((a, b) => {
          const aPopular = popularRewards.find(p => p.id === a.id)?.redemptionCount || 0;
          const bPopular = popularRewards.find(p => p.id === b.id)?.redemptionCount || 0;
          return bPopular - aPopular;
        });
        break;
      default:
        break;
    }
    
    return filtered;
  }, [catalog, searchTerm, categoryFilter, sortBy, popularRewards]);

  // Badge color is now handled by CSS classes
  const getBadgeColor = (days, expired) => {
    if (expired) return 'badge-expired';
    const d = typeof days === 'number' ? days : Number(days) || 0;
    if (d > 15) return 'badge-green';
    if (d > 5) return 'badge-orange';
    return 'badge-expired';
  };

  const getRarityTag = (points) => {
    if (points >= 500) return { colorClass: 'rarity-gold', text: 'Premium', icon: <CrownOutlined /> };
    return null;
  };

  const handleRedeemClick = (item) => {
    if (!user) {
      message.info("Please login to redeem rewards");
      return;
    }
    
    if ((user.rewardPoints ?? 0) < item.coin) {
      message.warning("Not enough points");
      return;
    }
    
    setSelectedReward(item);
    setShowRedeemModal(true);
  };

  const handleRedeemConfirm = async () => {
    if (!selectedReward) return;
    
    try {
      setRedeeming(selectedReward.id);
      const token = localStorage.getItem("token");
      const { data } = await axios.post(
        "/api/v1/rewards/redeem",
        { rewardId: selectedReward.id },
        { headers: { Authorization: "Bearer " + token } }
      );
      
      if (data.success) {
        message.success(data.message || "Redeemed successfully!");
        
        try {
          const { data: userData } = await axios.post(
            "/api/v1/user/getUserData",
            {},
            { headers: { Authorization: "Bearer " + token } }
          );
          if (userData.success) {
            dispatch(setUser(userData.data));
            localStorage.setItem("user", JSON.stringify(userData.data));
            fetchMyRewards();
            fetchRewardStats();
            fetchPopularRewards();
          }
        } catch (err) {
          console.error("Failed to refresh user data:", err);
        }
        
        setShowRedeemModal(false);
        setSelectedReward(null);
      } else {
        message.error(data.message || "Redeem failed");
      }
    } catch (err) {
      console.error(err);
      message.error("Redeem request failed");
    } finally {
      setRedeeming(null);
    }
  };

  const RedeemModal = () => (
    <Modal
      title="Confirm Reward Redemption"
      open={showRedeemModal}
      onCancel={() => setShowRedeemModal(false)}
      footer={[
        <Button key="cancel" onClick={() => setShowRedeemModal(false)}>
          Cancel
        </Button>,
        <Button
          key="redeem"
          type="primary"
          loading={redeeming === selectedReward?.id}
          onClick={handleRedeemConfirm}
        >
          Confirm Redeem
        </Button>,
      ]}
    >
      {selectedReward && (
        <div className="redeem-modal-content">
          <div className="reward-preview">
            <img src={selectedReward.url} alt={selectedReward.company} />
            <h3>{selectedReward.company}</h3>
            <p>{selectedReward.description}</p>
          </div>
          <div className="redeem-details">
            <p><strong>Cost:</strong> {selectedReward.coin} points</p>
            <p><strong>Your balance:</strong> {user?.rewardPoints ?? 0} points</p>
            <p><strong>Remaining:</strong> {(user?.rewardPoints ?? 0) - selectedReward.coin} points</p>
          </div>
        </div>
      )}
    </Modal>
  );

  const StatsSection = () => (
    rewardStats && (
      <div className="stats-section">
        <h3>Your Reward Statistics</h3>
        <Row gutter={16} className="stats-grid">
          <Col xs={12} sm={6}>
            <Statistic
              title="Total Points"
              value={rewardStats.pointsBalance}
              prefix={<GiftOutlined />}
              className="stat-blue"
            />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic
              title="Points Spent"
              value={rewardStats.pointsSpent}
              prefix={<RocketOutlined />}
              className="stat-green"
            />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic
              title="Active Rewards"
              value={rewardStats.activeRewards}
              prefix={<TrophyOutlined />}
              className="stat-orange"
            />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic
              title="Total Claimed"
              value={rewardStats.totalRewards}
              prefix={<StarOutlined />}
              className="stat-purple"
            />
          </Col>
        </Row>
      </div>
    )
  );

  const PopularRewardsSection = () => (
    popularRewards.length > 0 && (
      <div className="popular-rewards-section">
        <h3>
          <FireOutlined />Most Popular Rewards
        </h3>
        <div className="popular-rewards-grid">
          {popularRewards.slice(0, 3).map((item, index) => (
            <Card key={item.id} className="popular-reward-card">
              <div className="popular-badge">#{index + 1}</div>
              <img src={item.url} alt={item.company} className="popular-reward-image" />
              <h4>{item.company}</h4>
              <p className="popular-reward-desc">{item.description}</p>
              <div className="popular-reward-footer">
                <span className="popular-reward-points">
                  <GiftOutlined /> {item.coin}
                </span>
                <Badge count={`${item.redemptionCount} redeemed`} className="badge-green" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    )
  );

  return (
    <Layout>
      <div className="rewards-page">
        <div className="rewards-header">
          <div className="rewards-title-section">
            <h2>
              <GiftOutlined /> Rewards Center
            </h2>
            <p className="rewards-subtitle">Redeem your points for exciting rewards and discounts</p>
          </div>
          <div className="rewards-points-card">
            <div className="points-balance">
              <GiftOutlined className="points-icon" />
              <div>
                <div className="points-label">Your Points</div>
                <div className="points-value">{user?.rewardPoints ?? 0}</div>
              </div>
            </div>
          </div>
        </div>

        <StatsSection />
        <PopularRewardsSection />

        <Tabs 
          defaultActiveKey="catalog" 
          items={[
            {
              key: 'catalog',
              label: 'Rewards Catalog',
              children: (
                <div className="catalog-tab">
                  {/* Filters and Search */}
                  <div className="rewards-filters">
                    <div className="filter-group">
                        <Search
                          placeholder="Search rewards..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="search-input"
                          allowClear
                          enterButton={<SearchOutlined />}
                        />
                    </div>
                    <div className="filter-group">
                      <span>Category: </span>
                      <Radio.Group value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                        {categories.map(cat => (
                          <Radio.Button key={cat} value={cat}>
                            {cat === 'all' ? 'All' : cat}
                          </Radio.Button>
                        ))}
                      </Radio.Group>
                    </div>
                    <div className="filter-group">
                      <span>Sort by: </span>
                      <Radio.Group value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                        <Radio.Button value="default">Default</Radio.Button>
                        <Radio.Button value="popular">Popular</Radio.Button>
                        <Radio.Button value="points-low">Points (Low to High)</Radio.Button>
                        <Radio.Button value="points-high">Points (High to Low)</Radio.Button>
                        <Radio.Button value="name">Name</Radio.Button>
                      </Radio.Group>
                    </div>
                  </div>

                  {/* Rewards Grid */}
                  {loading ? (
                    <div className="rewards-loading"><Spin size="large" /></div>
                  ) : filteredRewards.length === 0 ? (
                    <Empty 
                      description="No rewards found" 
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                  ) : (
                    <div className="rewards-grid">
                      {filteredRewards.map((item) => {
                        const rarity = getRarityTag(item.coin);
                        const canAfford = (user?.rewardPoints ?? 0) >= item.coin;
                        const popularReward = popularRewards.find(p => p.id === item.id);
                        
                        return (
                          <Card 
                            key={item.id} 
                            className={`reward-card ${!canAfford ? 'reward-card-insufficient' : ''} ${popularReward ? 'reward-card-popular' : ''}`}
                            cover={
                              <div className="reward-image-container">
                                <img alt={item.company} src={item.url} />
                                {rarity && (
                                  <Tag className={`rarity-tag ${rarity?.colorClass || ''}`}>
                                    {rarity?.icon} {rarity?.text}
                                  </Tag>
                                )}
                                {popularReward && (
                                  <div className="popular-indicator">
                                    <FireOutlined /> Popular
                                  </div>
                                )}
                              </div>
                            }
                          >
                            <div className="reward-content">
                              <h3>{item.company}</h3>
                              <p className="reward-desc">{item.description}</p>
                              
                              <div className="reward-footer">
                                <div className="reward-points">
                                  <GiftOutlined /> {item.coin} points
                                </div>
                                <Tooltip 
                                  title={!user ? "Please login to redeem" : !canAfford ? "Not enough points" : ""}
                                >
                                  <Button
                                    type="primary"
                                    onClick={() => handleRedeemClick(item)}
                                    disabled={!user || !canAfford}
                                    loading={redeeming === item.id}
                                    className="redeem-btn"
                                  >
                                    {!canAfford ? 'Need More Points' : 'Redeem'}
                                  </Button>
                                </Tooltip>
                              </div>
                              {popularReward && (
                                <div className="redemption-count">
                                  <small>{popularReward.redemptionCount} people redeemed this</small>
                                </div>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: 'my',
              label: (
                <span>
                  My Rewards <Badge count={myRewards.filter(r => !r.expired).length} offset={[10, 0]} />
                </span>
              ),
              children: (
                <div className="my-rewards-tab">
                  <div className="my-rewards-header">
                    <div>
                      <strong>My Claimed Rewards</strong>
                      <div className="rewards-stats">
                        Active: {myRewards.filter(r => !r.expired).length} | 
                        Expired: {myRewards.filter(r => r.expired).length} | 
                        Total: {myRewards.length}
                      </div>
                    </div>
                    <Radio.Group value={filter} onChange={(e) => setFilter(e.target.value)}>
                      <Radio.Button value="active">Active</Radio.Button>
                      <Radio.Button value="expired">Expired</Radio.Button>
                      <Radio.Button value="all">All</Radio.Button>
                    </Radio.Group>
                  </div>

                  {myRewards.length === 0 ? (
                    <Empty 
                      description="You haven't claimed any rewards yet" 
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                  ) : (
                    <div className="my-rewards-grid">
                      {myRewards
                        .filter((r) => filter === 'all' ? true : filter === 'active' ? !r.expired : r.expired)
                        .map((r) => (
                          <Card key={r._id} className={`reward-card ${r.expired ? 'reward-card-expired' : ''}`}>
                            <div className="reward-header">
                              <h4>{r.title}</h4>
                              {r.expired ? (
                                <Badge count="Expired" className={getBadgeColor(r.remainingDays, true)} />
                              ) : (
                                <Badge 
                                  count={`${r.remainingDays}d`} 
                                  className={getBadgeColor(r.remainingDays, false)} 
                                />
                              )}
                            </div>
                            
                            <div className="reward-details">
                              <p><strong>Points used:</strong> {r.coin}</p>
                              <p><strong>Claimed:</strong> {new Date(r.claimedAt).toLocaleDateString()}</p>
                              {r.couponCode && (
                                <div className="coupon-section">
                                  <p><strong>Coupon Code:</strong></p>
                                  <div className="coupon-code">
                                    {r.couponCode}
                                  </div>
                                </div>
                              )}
                              {r.expiresAt && (
                                <p className={r.expired ? 'expired-text' : ''}>
                                  <strong>Expires:</strong> {new Date(r.expiresAt).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </Card>
                        ))}
                    </div>
                  )}
                </div>
              ),
            },
          ]}
        />

        <RedeemModal />
      </div>
    </Layout>
  );
};

export default Rewards;