import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Layout from "../../components/Layout";
import { 
  Row, 
  Col, 
  Card, 
  Statistic, 
  Table, 
  Spin, 
  Typography, 
  DatePicker,
  Select,
  Alert,
  Progress,
  Tag,
  Space,
  Button,
  Tooltip,
  List,
  Avatar,
  Badge,
  Modal,
  Input,
  Form,
  message,
  Calendar,
  Tabs,
  
  Dropdown,
  Menu,
  Switch,
  Divider,
  FloatButton
} from "antd";
import {
  UserOutlined,
  TeamOutlined,
  GiftOutlined,
  RiseOutlined,
  DollarOutlined,
  CalendarOutlined,
  EyeOutlined,
  ReloadOutlined,
  BarChartOutlined,
  PieChartOutlined,
  InfoCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  BlockOutlined,
  UnlockOutlined,
  PlusOutlined,
  StarOutlined,
  MessageOutlined,
  UnorderedListOutlined,
  DownloadOutlined,
  FilterOutlined,
  ExportOutlined,
  SearchOutlined,
  DashboardOutlined,
  TrophyOutlined,
  SafetyCertificateOutlined,
  AlertOutlined,
  LineChartOutlined,
  AreaChartOutlined,
  EditOutlined,
  SettingOutlined,
  DeleteOutlined,
  PhoneOutlined,
  MailOutlined,
  GlobalOutlined,
  HeartOutlined,
  ShoppingOutlined
} from "@ant-design/icons";
import axios from "axios";
import moment from "moment";
import "../../styles/AdminDashboard.css";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;
const { TextArea } = Input;
const { TabPane } = Tabs;

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState([moment().subtract(30, 'days'), moment()]);
  const [timeFrame, setTimeFrame] = useState('30days');
  const [refreshing, setRefreshing] = useState(false);
  const [blockModalVisible, setBlockModalVisible] = useState(false);
  const [rewardModalVisible, setRewardModalVisible] = useState(false);
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [dateDonations, setDateDonations] = useState([]);
  const [dateDonationsLoading, setDateDonationsLoading] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [rewardPoints, setRewardPoints] = useState(0);
  const [rewardReason, setRewardReason] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  
  const [realTimeUpdates, setRealTimeUpdates] = useState(true);
  const [users, setUsers] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [donations, setDonations] = useState([]);

  // Fetch real data from backend
  const fetchAnalytics = async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      
      const token = localStorage.getItem("token");
      
      // Fetch all data in parallel
      const [analyticsRes, usersRes, ngosRes, donationsRes] = await Promise.all([
        axios.get("/api/v1/admin/analytics", {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            startDate: dateRange[0]?.format('YYYY-MM-DD'),
            endDate: dateRange[1]?.format('YYYY-MM-DD')
          }
        }),
        axios.get("/api/v1/admin/getAllUsers", {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get("/api/v1/admin/getAllngo", {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get("/api/v1/admin/donations", {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            startDate: dateRange[0]?.format('YYYY-MM-DD'),
            endDate: dateRange[1]?.format('YYYY-MM-DD')
          }
        })
      ]);

      setData(analyticsRes.data.data);
      setUsers(usersRes.data.data || []);
      setNgos(ngosRes.data.data || []);
      setDonations(donationsRes.data.data || []);
      
      setLoading(false);
      setRefreshing(false);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(err?.response?.data?.message || err.message || "Error fetching analytics");
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchDonationsByDate = async (date) => {
    try {
      setDateDonationsLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`/api/v1/admin/donations/date/${date.format('YYYY-MM-DD')}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDateDonations(response.data.data || []);
      setDateDonationsLoading(false);
    } catch (error) {
      console.error("Error fetching donations by date:", error);
      message.error("Error fetching donations for selected date");
      setDateDonationsLoading(false);
    }
  };

  const handleBlockUser = async (userId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`/api/v1/admin/block-user/${userId}`, 
        { reason: blockReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      message.success("User blocked successfully");
      setBlockModalVisible(false);
      setBlockReason("");
      fetchAnalytics(true);
    } catch (error) {
      console.error("Error blocking user:", error);
      message.error(error?.response?.data?.message || "Error blocking user");
    }
  };

  const handleUnblockUser = async (userId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`/api/v1/admin/unblock-user/${userId}`, 
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      message.success("User unblocked successfully");
      fetchAnalytics(true);
    } catch (error) {
      console.error("Error unblocking user:", error);
      message.error(error?.response?.data?.message || "Error unblocking user");
    }
  };

  const handleAddRewardPoints = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`/api/v1/admin/add-reward-points/${selectedUser._id}`, 
        { 
          points: parseInt(rewardPoints),
          reason: rewardReason 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      message.success(`Added ${rewardPoints} points to ${selectedUser.name}`);
      setRewardModalVisible(false);
      setRewardPoints(0);
      setRewardReason("");
      fetchAnalytics(true);
    } catch (error) {
      console.error("Error adding reward points:", error);
      message.error(error?.response?.data?.message || "Error adding reward points");
    }
  };

  useEffect(() => {
    if (realTimeUpdates) {
      const interval = setInterval(() => {
        fetchAnalytics(true);
      }, 300000); // 5 minutes
      return () => clearInterval(interval);
    }
  }, [realTimeUpdates]);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, timeFrame]);

  // Redirect non-admin users away from admin pages
  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnalytics(true);
  };

  const handleDateRangeChange = (dates) => {
    setDateRange(dates);
  };

  const handleTimeFrameChange = (value) => {
    setTimeFrame(value);
    const today = moment();
    switch (value) {
      case '7days':
        setDateRange([today.clone().subtract(7, 'days'), today]);
        break;
      case '30days':
        setDateRange([today.clone().subtract(30, 'days'), today]);
        break;
      case '90days':
        setDateRange([today.clone().subtract(90, 'days'), today]);
        break;
      case '1year':
        setDateRange([today.clone().subtract(1, 'year'), today]);
        break;
      default:
        break;
    }
  };

  const handleCalendarSelect = (date) => {
    setSelectedDate(date);
    fetchDonationsByDate(date);
    setCalendarModalVisible(true);
  };

  

  // Enhanced calendar cell rendering with real data
  const dateCellRender = (value) => {
    const dateStr = value.format('YYYY-MM-DD');
    const donationsOnDate = data?.donationsByDay?.find(d => d.date === dateStr);
    
    if (donationsOnDate) {
      const intensity = Math.min(donationsOnDate.count / 20, 1);
      const level = Math.max(1, Math.ceil(intensity * 5)); // 1..5
      return (
        <div className={`calendar-cell calendar-cell-intensity-${level}`}>
          <div className="calendar-cell-count">{donationsOnDate.count}</div>
          <div className="calendar-cell-meals">{donationsOnDate.totalMeals} meals</div>
        </div>
      );
    }
    
    // Check if there are any donations for this date in the full donations list
    const hasDonations = donations.some(donation => 
      moment(donation.createdAt).format('YYYY-MM-DD') === dateStr ||
      moment(donation.pickupDate).format('YYYY-MM-DD') === dateStr
    );
    
    if (hasDonations) {
      return (
        <div className="calendar-cell-minor">
          <div className="calendar-cell-dot"></div>
        </div>
      );
    }
    
    return null;
  };

  const getDonationStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'green';
      case 'confirmed': return 'blue';
      case 'pending': return 'orange';
      case 'cancelled': return 'red';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircleOutlined />;
      case 'confirmed': return <CheckCircleOutlined />;
      case 'pending': return <ClockCircleOutlined />;
      case 'cancelled': return <AlertOutlined />;
      default: return <InfoCircleOutlined />;
    }
  };

  // Enhanced columns for date donations
  const dateDonationsColumns = [
    {
      title: 'Donation ID',
      dataIndex: '_id',
      key: '_id',
      render: (id) => <Text code>DON{id.toString().slice(-6)}</Text>,
      width: 120
    },
    {
      title: 'Food Type',
      dataIndex: 'foodType',
      key: 'foodType',
      render: (type) => (
        <Tag color={type === 'veg' ? 'green' : type === 'nonveg' ? 'red' : 'orange'}>
          {type?.toUpperCase()}
        </Tag>
      ),
      filters: [
        { text: 'Veg', value: 'veg' },
        { text: 'Non-Veg', value: 'nonveg' },
        { text: 'Both', value: 'both' }
      ],
      onFilter: (value, record) => record.foodType === value,
      width: 100
    },
    {
      title: 'Meals',
      key: 'meals',
      render: (_, record) => {
        const totalMeals = (record.vegMemberCount || 0) + (record.nonvegMemberCount || 0);
        return <Badge count={totalMeals} className="badge-green" />;
      },
      sorter: (a, b) => {
        const aMeals = (a.vegMemberCount || 0) + (a.nonvegMemberCount || 0);
        const bMeals = (b.vegMemberCount || 0) + (b.nonvegMemberCount || 0);
        return aMeals - bMeals;
      },
      width: 80
    },
    {
      title: 'User',
      dataIndex: 'userId',
      key: 'user',
      render: (user) => (
        <Space>
          <Avatar size="small" icon={<UserOutlined />} className="user-avatar" />
          {user?.name || 'N/A'}
        </Space>
      ),
      width: 120
    },
    {
      title: 'NGO',
      dataIndex: 'ngoId',
      key: 'ngo',
      render: (ngo) => (
        <Space>
          <Avatar size="small" icon={<TeamOutlined />} className="ngo-avatar" />
          {ngo?.ngoName || 'N/A'}
        </Space>
      ),
      width: 150
    },
    {
      title: 'Location',
      dataIndex: 'pickupCity',
      key: 'location',
      render: (city) => <Tag icon={<EnvironmentOutlined />}>{city || 'N/A'}</Tag>,
      width: 120
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag 
          color={getDonationStatusColor(status)}
          icon={getStatusIcon(status)}
          className="status-tag"
        >
          {status?.charAt(0).toUpperCase() + status?.slice(1)}
        </Tag>
      ),
      filters: [
        { text: 'Completed', value: 'completed' },
        { text: 'Confirmed', value: 'confirmed' },
        { text: 'Pending', value: 'pending' },
        { text: 'Cancelled', value: 'cancelled' }
      ],
      onFilter: (value, record) => record.status === value,
      width: 120
    },
    {
      title: 'Date & Time',
      key: 'datetime',
      render: (_, record) => (
        <Text type="secondary">
          {moment(record.pickupDate).format('MMM DD, YYYY')} {record.pickupTime}
        </Text>
      ),
      width: 140
    }
  ];

  // Users Management Columns
  const usersColumns = [
    {
      title: 'User',
      dataIndex: 'name',
      key: 'name',
      render: (name, record) => (
        <Space>
          <Avatar icon={<UserOutlined />} className="user-avatar" />
          <div>
            <Text strong>{name}</Text>
            <br />
            <Text type="secondary" className="text-xs">{record.email}</Text>
          </div>
        </Space>
      )
    },
    {
      title: 'Join Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => moment(date).format('MMM DD, YYYY'),
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    },
    {
      title: 'Reward Points',
      dataIndex: 'rewardPoints',
      key: 'rewardPoints',
      sorter: (a, b) => a.rewardPoints - b.rewardPoints,
      render: (points) => <Tag color="gold"><StarOutlined /> {points || 0}</Tag>
    },
    {
      title: 'Total Donations',
      dataIndex: 'totalDonations',
      key: 'totalDonations',
      sorter: (a, b) => a.totalDonations - b.totalDonations,
      render: (donations) => <Badge count={donations} showZero />
    },
    {
      title: 'Status',
      dataIndex: 'isBlocked',
      key: 'status',
      render: (isBlocked, record) => (
        <Tag color={!isBlocked ? 'green' : 'red'}>
          {!isBlocked ? 'ACTIVE' : 'BLOCKED'}
        </Tag>
      ),
      filters: [
        { text: 'Active', value: false },
        { text: 'Blocked', value: true }
      ],
      onFilter: (value, record) => record.isBlocked === value
    },
    
  ];

  // NGOs Management Columns
  const ngosColumns = [
    {
      title: 'NGO',
      dataIndex: 'ngoName',
      key: 'name',
      render: (name, record) => (
        <Space>
          <Avatar icon={<TeamOutlined />} className="ngo-avatar" />
          <div>
            <Text strong>{name}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: '12px' }}>{record.email}</Text>
          </div>
        </Space>
      )
    },
    {
      title: 'City',
      dataIndex: 'city',
      key: 'city',
      render: (city) => <Tag icon={<EnvironmentOutlined />}>{city}</Tag>
    },
    {
      title: 'Registration No',
      dataIndex: 'registrationNumber',
      key: 'registrationNumber',
      render: (regNo) => <Text code>{regNo}</Text>
    },
    {
      title: 'Rating',
      dataIndex: 'rating',
      key: 'rating',
      sorter: (a, b) => a.rating - b.rating,
      render: (rating) => (
        <Space>
          <StarOutlined className="icon-gold" />
          <Text>{rating || 'N/A'}</Text>
        </Space>
      )
    },
    
  ];

  // Donations Management Columns
  const donationsColumns = [
    {
      title: 'Donation ID',
      dataIndex: '_id',
      key: '_id',
      render: (id) => <Text code>DON{id.toString().slice(-6)}</Text>
    },
    {
      title: 'Food Details',
      key: 'food',
      render: (_, record) => {
        const totalMeals = (record.vegMemberCount || 0) + (record.nonvegMemberCount || 0);
        return (
          <Space>
            <ShoppingOutlined />
            <div>
              <div>{record.foodType?.toUpperCase()} Food</div>
              <Text type="secondary" className="text-xs">
                {totalMeals} meals
              </Text>
            </div>
          </Space>
        );
      }
    },
    {
      title: 'Parties',
      key: 'parties',
      render: (_, record) => (
        <div>
          <div>👤 {record.userId?.name || 'N/A'}</div>
          <div>🏢 {record.ngoId?.ngoName || 'N/A'}</div>
        </div>
      )
    },
    {
      title: 'Location & Time',
      key: 'locationTime',
      render: (_, record) => (
        <div>
          <div>📍 {record.pickupCity}</div>
          <Text type="secondary" className="text-xs">
            {moment(record.pickupDate).format('MMM DD, YYYY')} {record.pickupTime}
          </Text>
        </div>
      )
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag 
          color={getDonationStatusColor(status)}
          icon={getStatusIcon(status)}
        >
          {status?.toUpperCase()}
        </Tag>
      )
    },
    
  ];

  if (loading && !refreshing) return (
    <div className="loading-container">
      <Spin size="large" tip="Loading analytics dashboard...">
        <div className="spacer-24" />
      </Spin>
    </div>
  );

  if (error)
    return (
      <Layout>
        <div className="error-container">
          <Title level={3}>Admin Dashboard</Title>
          <Alert
            message="Error Loading Dashboard"
            description={error}
            type="error"
            showIcon
            action={
              <Button size="small" onClick={fetchAnalytics}>
                Retry
              </Button>
            }
          />
        </div>
      </Layout>
    );

  const {
    totalUsers,
    totalNGOs,
    totalDonations,
    totalRewards,
    donationsByCity = [],
    ngosByCity = [],
    usersByCity = [],
    donationsByDay = [],
    topNGOs = [],
    foodTypeCounts = [],
    rewardsByCategory = []
  } = data || {};

  // Fund analytics returned from admin API
  const { fundSummary = null, fundDonationsByDay = [], recentFundDonations = [] } = data || {};

  const totalFundsRaised = fundSummary?.totalAmount || 0;
  const fundDonationsCount = fundSummary?.count || 0;
  const fundTotalAdminShare = fundSummary?.totalAdminShare || 0;
  const fundTotalPlatformShare = fundSummary?.totalPlatformShare || 0;

  // Calculate enhanced metrics
  const totalMealsDonated = donationsByCity.reduce((sum, city) => sum + (city.totalMeals || 0), 0);
  const avgMealsPerDonation = totalDonations ? Math.round(totalMealsDonated / totalDonations) : 0;
  
  // Enhanced stats data
  const statsData = [
    {
      title: "Total Users",
      value: totalUsers || 0,
      prefix: <UserOutlined />,
      color: '#1890ff',
      description: `${usersByCity.length} cities`,
    },
    {
      title: "Total NGOs",
      value: totalNGOs || 0,
      prefix: <TeamOutlined />,
      color: '#52c41a',
      description: `${ngosByCity.length} cities`,
    },
    {
      title: "Total Donations",
      value: totalDonations || 0,
      prefix: <GiftOutlined />,
      color: '#faad14',
      description: `${donationsByCity.length} cities`,
    },
    {
      title: "Total Meals",
      value: totalMealsDonated,
      prefix: <RiseOutlined />,
      color: '#f5222d',
      description: `${avgMealsPerDonation} avg per donation`,
    },
    {
      title: "Total Funds Raised",
      value: totalFundsRaised || 0,
      prefix: <DollarOutlined />,
      color: '#389e0d',
      description: `${fundDonationsCount} donations`,
    },
    {
      title: "Admin Share (Funds)",
      value: fundTotalAdminShare || 0,
      prefix: <SafetyCertificateOutlined />,
      color: '#722ed1',
      description: `Platform: ${fundTotalPlatformShare}`,
    },
    {
      title: "Rewards Claimed",
      value: totalRewards || 0,
      prefix: <DollarOutlined />,
      color: '#722ed1',
      description: `${rewardsByCategory.length} categories`,
    },
    {
      title: "Active Cities",
      value: donationsByCity.length,
      prefix: <EnvironmentOutlined />,
      color: '#13c2c2',
      description: "With donations",
    }
  ];

  // Quick actions stats
  const pendingNGOs = ngos.filter(ngo => ngo.status === 'pending').length;
  const blockedUsers = users.filter(user => user.isBlocked).length;
  const todayDonations = donations.filter(donation => 
    moment(donation.createdAt).isSame(moment(), 'day')
  ).length;

  const quickActionsData = [
    {
      title: "Today's Donations",
      value: todayDonations,
      icon: <GiftOutlined />,
      color: '#1890ff',
      action: () => setActiveTab("donations")
    },
    {
      title: "Pending NGO Approvals",
      value: pendingNGOs,
      icon: <ClockCircleOutlined />,
      color: '#faad14',
      action: () => setActiveTab("ngos")
    },
    {
      title: "Blocked Users",
      value: blockedUsers,
      icon: <AlertOutlined />,
      color: '#f5222d',
      action: () => setActiveTab("users")
    },
    {
      title: "Active NGOs",
      value: ngos.filter(ngo => ngo.status === 'approved').length,
      icon: <TeamOutlined />,
      color: '#52c41a',
      action: () => setActiveTab("ngos")
    }
  ];

  // Tab content components
  const DonationsTab = () => (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card 
            title="Donations Management"
            extra={
              <Space>
                <Text type="secondary">Total: {donations.length} donations</Text>
                <Button type="primary" icon={<FilterOutlined />}>
                  Filter
                </Button>
              </Space>
            }
          >
            <Table
              dataSource={donations}
              columns={donationsColumns}
              rowKey="_id"
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );

  const UsersTab = () => (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card 
            title="Users Management"
            extra={
              <Space>
                <Text type="secondary">Total: {users.length} users</Text>
              </Space>
            }
          >
            <Table
              dataSource={users}
              columns={usersColumns}
              rowKey="_id"
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );

  const NGOsTab = () => (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card 
            title="NGOs Management"
            extra={
              <Space>
                <Text type="secondary">Total: {ngos.filter(ngo => ngo.status === 'approved').length} NGOs</Text>
                <Button type="primary" icon={<TeamOutlined />}>
                  Add NGO
                </Button>
              </Space>
            }
          >
            <Table
              dataSource={ngos.filter(ngo => ngo.status === 'approved')}
              columns={ngosColumns}
              rowKey="_id"
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );

  return (
    <Layout>
      <div className="admin-dashboard">
        {/* Header Section */}
        <div className="dashboard-header">
          <div>
            <Title level={2} className="dashboard-title">
              <DashboardOutlined /> Admin Dashboard
            </Title>
            <Text type="secondary">
              Comprehensive overview of platform performance and analytics • Last updated: {moment().format('MMM DD, YYYY HH:mm')}
            </Text>
          </div>
          <Space wrap>
            <Select 
              value={timeFrame} 
              onChange={handleTimeFrameChange}
              className="timeframe-select"
              suffixIcon={<FilterOutlined />}
            >
              <Option value="7days">Last 7 Days</Option>
              <Option value="30days">Last 30 Days</Option>
              <Option value="90days">Last 90 Days</Option>
              <Option value="1year">Last Year</Option>
              <Option value="custom">Custom</Option>
            </Select>
            {timeFrame === 'custom' && (
              <RangePicker
                value={dateRange}
                onChange={handleDateRangeChange}
                format="YYYY-MM-DD"
                presets={[
                  { label: 'Last 7 Days', value: [moment().subtract(7, 'days'), moment()] },
                  { label: 'Last 30 Days', value: [moment().subtract(30, 'days'), moment()] },
                  { label: 'This Month', value: [moment().startOf('month'), moment().endOf('month')] },
                ]}
              />
            )}
            
            <Button 
              icon={<CalendarOutlined />}
              onClick={() => setCalendarModalVisible(true)}
            >
              Calendar
            </Button>
            <Button 
              icon={<ReloadOutlined />} 
              onClick={handleRefresh}
              loading={refreshing}
              type="primary"
            >
              Refresh
            </Button>
          </Space>
        </div>

        {/* Quick Stats */}
        <Row gutter={[16, 16]} className="quick-stats-grid">
          {quickActionsData.map((stat, index) => (
            <Col xs={24} sm={12} md={6} key={index}>
              <Card 
                size="small" 
                hoverable
                onClick={stat.action}
                className={`quick-stat-card ${`c-${stat.color.replace('#','').toLowerCase()}`}`}
              >
                <div className="flex-between-center">
                  <Statistic
                    title={stat.title}
                    value={stat.value}
                    prefix={stat.icon}
                  />
                  {stat.value > 0 && (
                    <Badge count={stat.value} className={`quick-stat-badge ${`c-${stat.color.replace('#','').toLowerCase()}`}`} />
                  )}
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Controls */}
        <div className="view-controls">
          <Space>
            <Switch
              checkedChildren="Auto-Refresh On"
              unCheckedChildren="Auto-Refresh Off"
              checked={realTimeUpdates}
              onChange={setRealTimeUpdates}
            />
          </Space>
        </div>

        {/* Main Content Tabs */}
        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab}
          type="card"
          items={[
            {
              key: "overview",
              label: (
                <span>
                  <DashboardOutlined />
                  Overview
                </span>
              ),
              children: (
                <>
                  {/* Key Metrics Grid */}
                  <Row gutter={[16, 16]} className="mb-24">
                    {statsData.map((stat, index) => (
                      <Col xs={24} sm={12} md={8} lg={6} key={index}>
                        <Card 
                          size="small" 
                          className={`stat-card ${`c-${stat.color.replace('#','').toLowerCase()}`}`}
                        >
                          <div className="flex-between-start">
                            <Statistic
                              title={
                                <Space>
                                  <span className="stat-prefix">{stat.prefix}</span>
                                  {stat.title}
                                </Space>
                              }
                              value={stat.value}
                              className="statistic-enhanced"
                            />
                            <div className="text-right">
                              <Text type="secondary" className="text-xs">
                                {stat.description}
                              </Text>
                            </div>
                          </div>
                          <Progress 
                            percent={Math.min((stat.value / (stat.value + 100)) * 100, 100)} 
                            showInfo={false}
                            strokeColor={stat.color}
                            size="small"
                          />
                        </Card>
                      </Col>
                    ))}
                  </Row>

                  {/* Charts and Visualizations */}
                  <Row gutter={[16, 16]}>
                    {/* Calendar Widget */}
                    <Col xs={24} lg={12}>
                      <Card 
                        title={
                          <Space>
                            <CalendarOutlined />
                            Donations Calendar
                          </Space>
                        }
                        extra={
                          <Button 
                            type="link" 
                            icon={<EyeOutlined />}
                            onClick={() => setCalendarModalVisible(true)}
                          >
                            View Full Calendar
                          </Button>
                        }
                        className="calendar-widget"
                      >
                        <Calendar
                          fullscreen={false}
                          onSelect={handleCalendarSelect}
                          dateCellRender={dateCellRender}
                          className="dashboard-calendar"
                          headerRender={({ value, type, onChange, onTypeChange }) => (
                            <div className="calendar-header-compact">
                              <Title level={4} className="m-0">
                                {value.format('MMMM YYYY')}
                              </Title>
                            </div>
                          )}
                        />
                      </Card>
                    </Col>

                    {/* Top NGOs */}
                    <Col xs={24} lg={12}>
                      <Card 
                        title={
                          <Space>
                            <TrophyOutlined />
                            Top Performing NGOs
                          </Space>
                        }
                        extra={
                          <Button type="link" icon={<UnorderedListOutlined />}>
                            View All
                          </Button>
                        }
                      >
                        <List
                          dataSource={topNGOs.slice(0, 5)}
                          renderItem={(ngo, index) => (
                            <List.Item>
                              <List.Item.Meta
                                avatar={
                                  <Badge count={index + 1} offset={[-5, 5]} className={index < 3 ? 'top-badge--primary' : 'top-badge--muted'}>
                                    <Avatar icon={<TeamOutlined />} />
                                  </Badge>
                                }
                                title={ngo.ngoName}
                                description={
                                  <Space>
                                    <EnvironmentOutlined />
                                    {ngo.city}
                                    <Divider type="vertical" />
                                    <GiftOutlined />
                                    {ngo.totalDonations} donations
                                  </Space>
                                }
                              />
                              <div>
                                <Tag color="gold">
                                  <StarOutlined /> {ngo.rating || 'N/A'}
                                </Tag>
                              </div>
                            </List.Item>
                          )}
                        />
                      </Card>
                    </Col>
                  </Row>

                  {/* Recent Activity */}
                  <Row gutter={[16, 16]} className="mt-16">
                    <Col span={24}>
                      <Card 
                        title={
                          <Space>
                            <RiseOutlined />
                            Recent Donation Activity
                          </Space>
                        }
                        extra={
                          <Button type="link" onClick={() => setActiveTab("donations")}>
                            View All Donations
                          </Button>
                        }
                      >
                        <Table
                          dataSource={donations.slice(0, 5)}
                          columns={donationsColumns}
                          rowKey="_id"
                          pagination={false}
                          size="small"
                        />
                      </Card>
                    </Col>
                  </Row>
                </>
              )
            },
            {
              key: "donations",
              label: (
                <span>
                  <GiftOutlined />
                  Donations ({donations.length})
                </span>
              ),
              children: <DonationsTab />
            },
            {
              key: "users",
              label: (
                <span>
                  <UserOutlined />
                  Users ({users.length})
                </span>
              ),
              children: <UsersTab />
            },
            {
              key: "ngos",
              label: (
                <span>
                  <TeamOutlined />
                  NGOs ({ngos.length})
                </span>
              ),
              children: <NGOsTab />
            }
          ]}
        />

        {/* Enhanced Calendar Modal */}
        <Modal
          title={
            <Space>
              <CalendarOutlined />
              Donations Calendar - {selectedDate ? selectedDate.format('MMMM YYYY') : moment().format('MMMM YYYY')}
            </Space>
          }
          open={calendarModalVisible}
          onCancel={() => setCalendarModalVisible(false)}
          footer={null}
          width="90%"
          className="calendar-modal"
        >
          <Row gutter={[16, 16]}>
            <Col span={16}>
              <Calendar
                fullscreen={true}
                onSelect={handleCalendarSelect}
                dateCellRender={dateCellRender}
                className="full-calendar"
                headerRender={({ value, onChange }) => (
                  <div className="calendar-modal-header">
                    <Row gutter={8} align="middle">
                      <Col>
                        <Button onClick={() => onChange(value.clone().subtract(1, 'month'))}>
                          &lt;
                        </Button>
                      </Col>
                      <Col flex="auto">
                        <Title level={3} className="text-center m-0">
                          {value.format('MMMM YYYY')}
                        </Title>
                      </Col>
                      <Col>
                        <Button onClick={() => onChange(value.clone().add(1, 'month'))}>
                          &gt;
                        </Button>
                      </Col>
                    </Row>
                  </div>
                )}
              />
            </Col>
            <Col span={8}>
              <Card 
                title={
                  <Space>
                    <GiftOutlined />
                    Donations on {selectedDate ? selectedDate.format('MMM DD, YYYY') : 'Selected Date'}
                  </Space>
                }
                loading={dateDonationsLoading}
              >
                {dateDonations.length > 0 ? (
                  <List
                    dataSource={dateDonations}
                    renderItem={(donation) => (
                      <List.Item>
                        <List.Item.Meta
                          avatar={<Avatar icon={<GiftOutlined />} />}
                          title={`${donation.userId?.name || 'User'} → ${donation.ngoId?.ngoName || 'NGO'}`}
                          description={
                            <Space direction="vertical" size={0}>
                              <Text>
                                {(donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0)} meals
                              </Text>
                              <Text type="secondary" className="text-xs">
                                {donation.pickupTime} • {donation.pickupCity}
                              </Text>
                            </Space>
                          }
                        />
                        <Tag color={getDonationStatusColor(donation.status)}>
                          {donation.status}
                        </Tag>
                      </List.Item>
                    )}
                  />
                ) : (
                  <div className="empty-state">
                    <GiftOutlined className="empty-icon" />
                    <Text type="secondary">No donations on this date</Text>
                  </div>
                )}
              </Card>
            </Col>
          </Row>
        </Modal>

        {/* Block User Modal */}
        <Modal
          title="Block User"
          open={blockModalVisible}
          onOk={() => handleBlockUser(selectedUser?._id)}
          onCancel={() => {
            setBlockModalVisible(false);
            setBlockReason("");
          }}
          okText="Block User"
          okType="danger"
        >
          <p>Are you sure you want to block {selectedUser?.name}?</p>
          <Form layout="vertical">
            <Form.Item label="Reason for blocking">
              <TextArea
                rows={3}
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Please provide a reason for blocking this user..."
              />
            </Form.Item>
          </Form>
        </Modal>

        {/* Reward Points Modal */}
        <Modal
          title="Add Reward Points"
          open={rewardModalVisible}
          onOk={handleAddRewardPoints}
          onCancel={() => {
            setRewardModalVisible(false);
            setRewardPoints(0);
            setRewardReason("");
          }}
          okText="Add Points"
        >
          <Form layout="vertical">
            <Form.Item label="User">
              <Input value={selectedUser?.name} disabled />
            </Form.Item>
            <Form.Item label="Current Points">
              <Input value={selectedUser?.rewardPoints || 0} disabled />
            </Form.Item>
            <Form.Item label="Points to Add" required>
              <Input
                type="number"
                value={rewardPoints}
                onChange={(e) => setRewardPoints(e.target.value)}
                placeholder="Enter points to add"
                prefix={<StarOutlined />}
              />
            </Form.Item>
            <Form.Item label="Reason">
              <TextArea
                rows={2}
                value={rewardReason}
                onChange={(e) => setRewardReason(e.target.value)}
                placeholder="Reason for adding reward points..."
              />
            </Form.Item>
          </Form>
        </Modal>

        {/* Floating Action Button */}
        <FloatButton.Group
          trigger="hover"
          type="primary"
          className="float-btn-group"
          icon={<SettingOutlined />}
        >
          <FloatButton
            icon={<ReloadOutlined />}
            tooltip="Refresh Data"
            onClick={handleRefresh}
          />
          <FloatButton
            icon={<CalendarOutlined />}
            tooltip="Open Calendar"
            onClick={() => setCalendarModalVisible(true)}
          />
          
        </FloatButton.Group>
      </div>
    </Layout>
  );
};

export default AdminDashboard;