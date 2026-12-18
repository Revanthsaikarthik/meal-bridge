import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../../components/Layout';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Row,
  Col,
  Card,
  List,
  Avatar,
  Statistic,
  Calendar,
  Badge,
  Spin,
  Empty,
  DatePicker,
  Space,
  message,
  Progress,
  Tag,
  Tooltip,
  Button,
  Divider,
  Alert,
  Typography
} from 'antd';
import {
  CrownOutlined,
  UserOutlined,
  FireOutlined,
  CalendarOutlined,
  TrophyOutlined,
  TeamOutlined,
  StarOutlined,
  HeartOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  RiseOutlined,
  BarChartOutlined,
  DollarOutlined,
  HistoryOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import '../../styles/NGODashboard.css';

const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

const NGODashboard = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  const [topDonors, setTopDonors] = useState([]);
  const [calendarData, setCalendarData] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState({
    start: dayjs().subtract(29, 'day'),
    end: dayjs(),
  });

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  useEffect(() => {
    if (user && !user.isNGO) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch all data in parallel for better performance
      const [analyticsRes, donorsRes, calendarRes] = await Promise.all([
        axios.get('/api/v1/ngo/analytics/dashboard', { headers }),
        axios.get('/api/v1/ngo/analytics/top-donors?limit=5', { headers }),
        axios.get('/api/v1/ngo/analytics/donations-by-day', {
          headers,
          params: {
            start: dateRange.start.format('YYYY-MM-DD'),
            end: dateRange.end.format('YYYY-MM-DD'),
          },
        }),
      ]);

      // Handle analytics data
      if (analyticsRes.data?.success) {
        const stats = analyticsRes.data.data;
        setDashboardStats({
          totalMeals: stats.totalMeals || 0,
          totalDonations: stats.totalDonations || 0,
          activeDonors: stats.activeDonors || 0,
          totalDonors: stats.totalDonors || 0,
          completionRate: stats.completionRate || 0,
          monthlyGrowth: stats.monthlyGrowth || 0,
          recentMeals: stats.recentMeals || 0,
          recentDonations: stats.recentDonations || 0
        });
      } else {
        message.error(analyticsRes.data?.message || 'Failed to load dashboard analytics');
      }

      // Handle top donors data
      if (donorsRes.data?.success) {
        setTopDonors(donorsRes.data.data || []);
      } else {
        message.error(donorsRes.data?.message || 'Failed to load top donors');
      }

      // Handle calendar data
      if (calendarRes.data?.success) {
        setCalendarData(calendarRes.data.data || []);
      } else {
        message.error(calendarRes.data?.message || 'Failed to load calendar data');
      }

    } catch (error) {
      console.error('Error loading NGO dashboard:', error);
      if (error.response?.status === 403) {
        message.error('Access denied. Please ensure your NGO profile is approved.');
      } else {
        message.error('Failed to load NGO dashboard data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (token) fetchDashboardData();
  }, [token, dateRange.start, dateRange.end]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const calendarCountMap = useMemo(() => {
    const m = new Map();
    for (const d of calendarData) {
      m.set(d.date, { 
        donations: d.donations, 
        meals: d.meals,
        impact: d.impact 
      });
    }
    return m;
  }, [calendarData]);

  const topDonor = topDonors?.[0] || null;

  const getDateIntensity = (donations, meals) => {
    if (donations >= 10 || meals >= 100) return 'high';
    if (donations >= 5 || meals >= 50) return 'medium';
    if (donations >= 1 || meals >= 10) return 'low';
    return 'none';
  };

  const dateCellRender = (value) => {
    const key = value.format('YYYY-MM-DD');
    const cell = calendarCountMap.get(key);
    if (!cell || cell.donations === 0) return null;
    
    const intensity = getDateIntensity(cell.donations, cell.meals);
    const intensityColors = {
      high: '#ff4d4f',
      medium: '#fa8c16',
      low: '#52c41a'
    };

    const isToday = value.isSame(dayjs(), 'day');
    
    const cellClasses = [
      'date-cell',
      isToday ? 'date-cell-today' : '',
      intensity !== 'none' ? `date-cell-${intensity}` : ''
    ].filter(Boolean).join(' ');

    return (
      <Tooltip 
        title={
          <div>
            <div><strong>{cell.donations}</strong> donations</div>
            <div><strong>{cell.meals}</strong> meals served</div>
            <div>Impact: <strong>{cell.impact}</strong> people fed</div>
          </div>
        }
      >
        <div className={cellClasses}>
          <Badge 
            count={cell.donations} 
            className={`calendar-badge calendar-badge-${intensity}`} 
          />
          <div className="date-cell-meals">
            {cell.meals} meals
          </div>
        </div>
      </Tooltip>
    );
  };

  const onRangeChange = (range) => {
    if (!range || range.length !== 2) return;
    setDateRange({ start: range[0], end: range[1] });
  };

  const getRankColor = (index) => {
    const colors = ['#ff4d4f', '#fa8c16', '#faad14', '#1890ff', '#52c41a'];
    return colors[index] || '#666';
  };

  const getRankIcon = (index) => {
    const icons = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    return icons[index] || '⭐';
  };

  // Enhanced stats cards with real data
  const statsCards = [
    {
      title: 'Total Meals Served',
      value: dashboardStats.totalMeals || 0,
      icon: <FireOutlined />,
      color: '#ff4d4f',
      suffix: 'meals',
      progress: Math.min((dashboardStats.totalMeals / 1000) * 100, 100),
      description: `${dashboardStats.recentMeals || 0} meals in last 30 days`
    },
    {
      title: 'Active Donors',
      value: dashboardStats.activeDonors || 0,
      icon: <TeamOutlined />,
      color: '#1890ff',
      suffix: 'donors',
      progress: Math.min((dashboardStats.activeDonors / 50) * 100, 100),
      description: `${dashboardStats.totalDonors || 0} total donors`
    },
    {
      title: 'Completion Rate',
      value: dashboardStats.completionRate || 0,
      icon: <CheckCircleOutlined />,
      color: '#52c41a',
      suffix: '%',
      progress: dashboardStats.completionRate || 0,
      description: 'Successful donation rate'
    },
    {
      title: 'Monthly Growth',
      value: dashboardStats.monthlyGrowth || 0,
      icon: <RiseOutlined />,
      color: dashboardStats.monthlyGrowth >= 0 ? '#52c41a' : '#ff4d4f',
      suffix: '%',
      progress: Math.min(Math.abs(dashboardStats.monthlyGrowth || 0), 100),
      description: 'Meals growth vs last month'
    }
  ];

  // Calculate total impact from calendar data
  const totalCalendarImpact = useMemo(() => {
    return calendarData.reduce((sum, day) => sum + (day.impact || 0), 0);
  }, [calendarData]);

  return (
    <Layout>
      <div className="ngo-dashboard-container">
        {/* Header Section */}
        <div className="ngo-dashboard-header">
          <div className="ngo-dashboard-header-top">
            <div>
              <Title level={1} className="ngo-dashboard-title">
                NGO Dashboard
              </Title>
              <Text className="ngo-dashboard-subtitle">
                Monitor your food donation impact and top contributors
              </Text>
            </div>
            
            <Space>
              <Tooltip title="Refresh data">
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleRefresh}
                  loading={refreshing}
                  type="text"
                />
              </Tooltip>
              
            </Space>
          </div>

          {/* Quick Stats Alert */}
          {!loading && (
            <Alert
              message="Impact Summary"
              description={
                <Space size="large">
                  <span>
                    <FireOutlined /> {dashboardStats.totalMeals || 0} total meals served
                  </span>
                  <span>
                    <TeamOutlined /> {dashboardStats.totalDonors || 0} total donors
                  </span>
                  <span>
                    <HistoryOutlined /> {dashboardStats.totalDonations || 0} total donations
                  </span>
                </Space>
              }
              type="info"
              showIcon
              closable
              className="impact-alert"
            />
          )}
        </div>

        {loading ? (
          <div className="loading-container">
            <Spin size="large" />
            <div className="loading-text">
              Loading your dashboard...
            </div>
          </div>
        ) : (
          <>
            {/* Statistics Cards */}
            <Row gutter={[16, 16]} className="stats-row">
              {statsCards.map((stat, index) => (
                <Col xs={24} sm={12} lg={6} key={index}>
                  <Card className="stat-card" hoverable>
                    <div className="stat-card-flex">
                      <div className="stat-card-flex-1">
                        <Text className="stat-meta">
                          {stat.title}
                        </Text>
                        <div className="stat-value">
                          {stat.value}
                          <Text className="stat-suffix">
                            {stat.suffix}
                          </Text>
                        </div>
                        <Text type="secondary" className="stat-description">
                          {stat.description}
                        </Text>
                        <Progress 
                          percent={stat.progress} 
                          showInfo={false}
                          strokeColor={stat.color}
                          size="small"
                          className="stat-progress"
                        />
                      </div>
                      <div
                        className={`stat-icon stat-icon-${index}`}
                        style={{ color: stat.color }}
                      >
                        {stat.icon}
                      </div>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>

            <Row gutter={[16, 16]}>
              {/* Top Donor Spotlight */}
              <Col xs={24} lg={12}>
                <Card
                  title={
                    <div className="top-donor-title">
                      <CrownOutlined className="crown-icon" />
                      <span>Top Donor Spotlight</span>
                    </div>
                  }
                  extra={
                    <Tag color="gold" icon={<CrownOutlined />}>
                      #1 Rank
                    </Tag>
                  }
                  className="top-donor-card"
                >
                  {topDonor ? (
                    <div className="top-donor-content">
                      <div className="top-donor-avatar-wrapper">
                        <Avatar 
                          size={80} 
                          icon={<UserOutlined />}
                          className="top-donor-avatar"
                          style={{ 
                            backgroundColor: getRankColor(0),
                            fontSize: '24px'
                          }}
                        >
                          {topDonor.user?.name?.charAt(0)?.toUpperCase()}
                        </Avatar>
                        <div className="badge-star">⭐</div>
                      </div>
                      
                      <Title level={3} className="top-donor-name">
                        {topDonor.user?.name || 'Anonymous Donor'}
                      </Title>
                      <Text type="secondary" className="top-donor-email">
                        {topDonor.user?.email || 'Email not available'}
                      </Text>

                      <Row gutter={[16, 16]} className="top-donor-stats-row">
                        <Col span={12}>
                          <Card size="small" className="top-donor-stat-success">
                            <Statistic
                              title="Meals Donated"
                              value={topDonor.meals}
                              valueStyle={{ color: '#10b981', fontSize: '24px' }}
                              prefix={<FireOutlined />}
                            />
                          </Card>
                        </Col>
                        <Col span={12}>
                          <Card size="small" className="top-donor-stat-info">
                            <Statistic
                              title="Total Donations"
                              value={topDonor.donationCount}
                              valueStyle={{ color: '#3b82f6', fontSize: '24px' }}
                              prefix={<TrophyOutlined />}
                            />
                          </Card>
                        </Col>
                      </Row>

                      <div className="top-donor-highlight">
                        <Text type="secondary">
                          🎉 This donor has helped feed approximately{" "}
                          <strong>{topDonor.totalImpact || (topDonor.meals * 10)}</strong> people!
                        </Text>
                      </div>

                      {topDonor.user?.rewardPoints && (
                        <div className="top-donor-rewards">
                          <Tag color="purple" icon={<StarOutlined />}>
                            {topDonor.user.rewardPoints} Reward Points
                          </Tag>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Empty 
                      description="No top donor yet" 
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    >
                      <Button type="primary">
                        Start Outreach
                      </Button>
                    </Empty>
                  )}
                </Card>
              </Col>

              {/* Top 5 Donors Leaderboard */}
              <Col xs={24} lg={12}>
                <Card
                  title={
                    <div className="leaderboard-title">
                      <TrophyOutlined className="trophy-icon" />
                      <span>Top Donors Leaderboard</span>
                    </div>
                  }
                  extra={
                    <Text type="secondary">
                      All time ranking
                    </Text>
                  }
                >
                  {topDonors?.length ? (
                    <List
                      itemLayout="horizontal"
                      dataSource={topDonors}
                      renderItem={(donor, index) => (
                        <List.Item
                          className={`leaderboard-item ${index === 0 ? 'leaderboard-item-top' : ''}`}
                          actions={[
                            <Tag 
                              color={getRankColor(index)} 
                              className={`leaderboard-rank leaderboard-rank-${index}`}
                            >
                              {getRankIcon(index)}
                            </Tag>
                          ]}
                        >
                          <List.Item.Meta
                            avatar={
                              <Avatar 
                                className={`leaderboard-avatar leaderboard-avatar-${index}`}
                                size="large"
                                style={{ backgroundColor: getRankColor(index) }}
                              >
                                {donor.user?.name?.charAt(0)?.toUpperCase() || index + 1}
                              </Avatar>
                            }
                            title={
                              <Text strong className="leaderboard-name">
                                {donor.user?.name || 'Anonymous Donor'}
                              </Text>
                            }
                            description={
                              <Space size="small" split={<Divider type="vertical" />}>
                                <span>
                                  <FireOutlined className="fire-icon" />
                                  {donor.meals} meals
                                </span>
                                <span>
                                  <HeartOutlined className="heart-icon" />
                                  {donor.donationCount} donations
                                </span>
                                {donor.lastDonation && (
                                  <span>
                                    <CalendarOutlined />
                                    Last: {dayjs(donor.lastDonation).format('MMM DD')}
                                  </span>
                                )}
                              </Space>
                            }
                          />
                        </List.Item>
                      )}
                    />
                  ) : (
                    <Empty 
                      description="No donors yet" 
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    >
                      <Text type="secondary">
                        Donors will appear here when they start contributing
                      </Text>
                    </Empty>
                  )}
                </Card>
              </Col>
            </Row>

            {/* Donations Calendar */}
            <Card 
              className="calendar-card"
              title={
                <div className="calendar-title">
                  <CalendarOutlined className="calendar-icon" />
                  <span>Donations Calendar</span>
                </div>
              }
              extra={
                <Space>
                  <RangePicker
                    value={[dateRange.start, dateRange.end]}
                    onChange={onRangeChange}
                    allowClear={false}
                  />
                </Space>
              }
            >
              <div className="calendar-inner">
                <Calendar 
                  fullscreen={false} 
                  dateCellRender={dateCellRender} 
                />
                
                <Divider />
                
                <Row gutter={[16, 16]} className="calendar-legend">
                  <Col span={24}>
                    <div className="legend-row">
                      <Space size="large">
                        <div className="legend-group">
                          <div className="legend-box legend-box-low"></div>
                          <Text type="secondary">1-4 donations</Text>
                        </div>
                        <div className="legend-group">
                          <div className="legend-box legend-box-medium"></div>
                          <Text type="secondary">5-9 donations</Text>
                        </div>
                        <div className="legend-group">
                          <div className="legend-box legend-box-high"></div>
                          <Text type="secondary">10+ donations</Text>
                        </div>
                      </Space>
                      
                      <div className="calendar-totals">
                        <Text type="secondary" className="calendar-totals-text">
                          📊 Total: {calendarData.reduce((sum, day) => sum + day.donations, 0)} donations •{" "}
                          {calendarData.reduce((sum, day) => sum + day.meals, 0)} meals •{" "}
                          {totalCalendarImpact} people fed
                        </Text>
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>
            </Card>

          </>
        )}
      </div>
    </Layout>
  );
};

export default NGODashboard;