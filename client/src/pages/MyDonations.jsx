import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import Layout from "../components/Layout";
import {
  Table,
  Card,
  Tag,
  Button,
  Space,
  message,
  Spin,
  Empty,
  Tabs,
  DatePicker,
  Select,
  Row,
  Col,
  Modal,
  Descriptions,
  Badge,
  Form,
  Input,
  InputNumber,
  TimePicker,
  Rate,
  Tooltip,
  Popconfirm,
  Pagination
} from "antd";
import {
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  MailOutlined,
  TeamOutlined,
  EditOutlined,
  StarOutlined,
  UserOutlined
} from "@ant-design/icons";
import moment from "moment";
import "../styles/MyDonations.css";

const { RangePicker } = DatePicker;
const { Option } = Select;
const { TextArea } = Input;
const { TabPane } = Tabs;

const MyDonations = () => {
  const [activeTab, setActiveTab] = useState('food');
  const [donations, setDonations] = useState([]);
  const [fundDonations, setFundDonations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingFunds, setLoadingFunds] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [selectedFund, setSelectedFund] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [fundDetailModalVisible, setFundDetailModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [editingDonation, setEditingDonation] = useState(null);
  const [ratingDonation, setRatingDonation] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [ratingId, setRatingId] = useState(null);
  const [currentFoodType, setCurrentFoodType] = useState('veg');
  
  // Food donations filters (scoped to Food tab)
  const [filters, setFilters] = useState({
    status: "",
    dateRange: [],
    foodType: ""
  });

  // Fund donations filters (scoped to Fund tab)
  const [fundFilters, setFundFilters] = useState({
    dateRange: [], // [moment, moment]
    minAmount: undefined,
    maxAmount: undefined,
    transactionId: ""
  });

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });

  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const [form] = Form.useForm();
  const [ratingForm] = Form.useForm();
  const filterTimeoutRef = useRef(null);

  // Redirect admin users to admin donations page
  useEffect(() => {
    if (user && user.isAdmin) {
      navigate('/admin/donations', { replace: true });
    }
  }, [user, navigate]);

  const fetchDonations = useCallback(async (filterParams = {}) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        message.error("Please login to view your donations");
        navigate("/login");
        return;
      }

      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        ...filterParams
      };

      const res = await axios.get("/api/v1/food-donation/my-donations", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params
      });

      if (res.data.success) {
        setDonations(res.data.data || []);
        setPagination(prev => ({
          ...prev,
          total: res.data.total || res.data.data?.length || 0
        }));
      } else {
        message.error("Failed to fetch donations");
      }
    } catch (error) {
      console.error("Error fetching donations:", error);
      message.error("Failed to load your donations");
    } finally {
      setLoading(false);
    }
  }, [navigate, pagination.current, pagination.pageSize]);

  useEffect(() => {
    // Only fetch food donations when on the Food tab
    if (activeTab === 'food') {
      fetchDonations();
    }
  }, [fetchDonations, activeTab]);

  // fetch fund donations for current user
  const fetchFundDonations = useCallback(async () => {
    setLoadingFunds(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await axios.get('/api/v1/funds/my-donations', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        setFundDonations(res.data.data || []);
      } else {
        // silently ignore or show message
      }
    } catch (err) {
      console.error('Error fetching fund donations', err);
    } finally {
      setLoadingFunds(false);
    }
  }, []);

  // fetch fund donations when user switches to the Fund tab (lazy load)
  useEffect(() => {
    if (activeTab === 'fund' && fundDonations.length === 0) {
      fetchFundDonations();
    }
  }, [activeTab, fetchFundDonations, fundDonations.length]);

  useEffect(() => {
    const filterParams = {};
    if (filters.status) filterParams.status = filters.status;
    if (filters.foodType) filterParams.foodType = filters.foodType;
    if (filters.dateRange && filters.dateRange.length === 2) {
      filterParams.startDate = filters.dateRange[0].format('YYYY-MM-DD');
      filterParams.endDate = filters.dateRange[1].format('YYYY-MM-DD');
    }

    setPagination(prev => ({ ...prev, current: 1 }));

    if (filterTimeoutRef.current) {
      clearTimeout(filterTimeoutRef.current);
    }

    // Apply food filters only when Food tab is active
    filterTimeoutRef.current = setTimeout(() => {
      if (activeTab === 'food') {
        fetchDonations(filterParams);
      }
    }, 300);

    return () => {
      if (filterTimeoutRef.current) {
        clearTimeout(filterTimeoutRef.current);
      }
    };
  }, [filters, fetchDonations, activeTab]);

  const handleResetFilters = () => {
    setFilters({ status: "", dateRange: [], foodType: "" });
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleResetFundFilters = () => {
    setFundFilters({ dateRange: [], minAmount: undefined, maxAmount: undefined, transactionId: "" });
  };

  const handlePaginationChange = (page, pageSize) => {
    setPagination({
      current: page,
      pageSize: pageSize,
      total: pagination.total
    });
  };

  const showDonationDetails = (donation) => {
    setSelectedDonation(donation);
    setDetailModalVisible(true);
  };

  const showEditDonation = (donation) => {
    if (donation.status !== 'pending') {
      message.warning("Only pending donations can be edited");
      return;
    }
    
    setEditingDonation(donation);
    setCurrentFoodType(donation.foodType);
    
    const formValues = {
      foodType: donation.foodType,
      pickupDate: moment(donation.pickupDate),
      pickupTime: donation.pickupTime ? moment(donation.pickupTime, 'HH:mm') : moment(),
      pickupAddress: donation.pickupAddress,
      pickupLandmark: donation.pickupLandmark || "",
      pickupCity: donation.pickupCity,
      pickupPincode: donation.pickupPincode,
      contactPhone: donation.contactPhone,
      contactEmail: donation.contactEmail,
      specialInstructions: donation.specialInstructions || ""
    };

    if (donation.foodType === 'veg' || donation.foodType === 'both') {
      formValues.vegMemberCount = donation.vegMemberCount || 1;
    }
    if (donation.foodType === 'nonveg' || donation.foodType === 'both') {
      formValues.nonvegMemberCount = donation.nonvegMemberCount || 1;
    }

    form.setFieldsValue(formValues);
    setEditModalVisible(true);
  };

  const showRatingModal = (donation) => {
    setRatingDonation(donation);
    ratingForm.setFieldsValue({
      rating: donation.userRating || 0,
      comment: donation.userRatingComment || ""
    });
    setRatingModalVisible(true);
  };

  const handleFoodTypeChange = (value) => {
    setCurrentFoodType(value);
    
    if (value === 'veg') {
      form.setFieldsValue({ 
        nonvegMemberCount: 0,
        vegMemberCount: form.getFieldValue('vegMemberCount') || 1
      });
    } else if (value === 'nonveg') {
      form.setFieldsValue({ 
        vegMemberCount: 0,
        nonvegMemberCount: form.getFieldValue('nonvegMemberCount') || 1
      });
    } else if (value === 'both') {
      const currentVeg = form.getFieldValue('vegMemberCount');
      const currentNonVeg = form.getFieldValue('nonvegMemberCount');
      
      form.setFieldsValue({ 
        vegMemberCount: currentVeg && currentVeg > 0 ? currentVeg : 1,
        nonvegMemberCount: currentNonVeg && currentNonVeg > 0 ? currentNonVeg : 1
      });
    }
  };

  const handleEditDonation = async (values) => {
    setUpdatingId(editingDonation._id);
    try {
      const token = localStorage.getItem("token");
      
      const updateData = {
        foodType: values.foodType,
        pickupDate: values.pickupDate.format('YYYY-MM-DD'),
        pickupTime: values.pickupTime.format('HH:mm'),
        pickupAddress: values.pickupAddress,
        pickupLandmark: values.pickupLandmark || "",
        pickupCity: values.pickupCity,
        pickupPincode: values.pickupPincode,
        contactPhone: values.contactPhone,
        contactEmail: values.contactEmail,
        specialInstructions: values.specialInstructions || ""
      };

      if (values.foodType === 'veg' || values.foodType === 'both') {
        updateData.vegMemberCount = values.vegMemberCount || 0;
      } else {
        updateData.vegMemberCount = 0;
      }

      if (values.foodType === 'nonveg' || values.foodType === 'both') {
        updateData.nonvegMemberCount = values.nonvegMemberCount || 0;
      } else {
        updateData.nonvegMemberCount = 0;
      }

      const res = await axios.put(
        `/api/v1/food-donation/update/${editingDonation._id}`,
        updateData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        }
      );

      if (res.data.success) {
        message.success("Donation updated successfully");
        setDonations(prevDonations =>
          prevDonations.map(donation =>
            donation._id === editingDonation._id
              ? { ...donation, ...res.data.data }
              : donation
          )
        );
        setEditModalVisible(false);
        setEditingDonation(null);
        setCurrentFoodType('veg');
        form.resetFields();
      } else {
        message.error(res.data.message || "Failed to update donation");
      }
    } catch (error) {
      console.error("Error updating donation:", error);
      message.error(error.response?.data?.message || "Failed to update donation");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmitRating = async (values) => {
    if (!ratingDonation) return;
    
    setRatingId(ratingDonation._id);
    try {
      const token = localStorage.getItem("token");

      const numericRating = Number(values.rating) || 0;
      const comment = (values.comment || "").toString().trim();

      if (numericRating < 1 || numericRating > 5) {
        message.error("Please select a rating between 1-5 stars");
        return;
      }

      const ratingData = {
        rating: numericRating,
        comment,
        donationId: ratingDonation._id
      };

      const res = await axios.post(
        `/api/v1/ngo/rate/${ratingDonation.ngoId._id}`,
        ratingData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.success) {
        message.success(res.data.data?.isEdit ? "Rating updated successfully!" : "Thank you for your rating!");
        
        setDonations(prevDonations =>
          prevDonations.map(donation =>
            donation._id === ratingDonation._id
              ? { 
                  ...donation, 
                  userRating: numericRating,
                  userRatingComment: comment,
                  ratedAt: new Date(),
                  ngoDetails: {
                    ...donation.ngoDetails,
                    rating: res.data.data?.newRating || donation.ngoDetails.rating,
                    ratingCount: res.data.data?.ratingCount || donation.ngoDetails.ratingCount
                  }
                }
              : donation
          )
        );
        
        setRatingModalVisible(false);
        setRatingDonation(null);
        ratingForm.resetFields();
      } else {
        message.error(res.data.message || "Failed to submit rating");
      }
    } catch (error) {
      console.error("Error submitting rating:", error);
      message.error(error.response?.data?.message || "Failed to submit rating. Please try again.");
    } finally {
      setRatingId(null);
    }
  };

  const handleCancelDonation = async (donationId) => {
    setCancellingId(donationId);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `/api/v1/food-donation/cancel/${donationId}`,
        {
          cancellationReason: "User cancelled the donation"
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.success) {
        message.success("Donation cancelled successfully");

        await fetchDonations();

        if (selectedDonation && selectedDonation._id === donationId) {
          setDetailModalVisible(false);
        }
      } else {
        message.error(res.data.message || "Failed to cancel donation");
      }
    } catch (error) {
      console.error("Error cancelling donation:", error);
      message.error("Failed to cancel donation");
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusTag = useCallback((status) => {
    const statusConfig = {
      pending: { color: "orange", icon: <ClockCircleOutlined />, text: "Pending" },
      confirmed: { color: "blue", icon: <CheckCircleOutlined />, text: "Confirmed" },
      completed: { color: "green", icon: <CheckCircleOutlined />, text: "Completed" },
      cancelled: { color: "red", icon: <CloseCircleOutlined />, text: "Cancelled" }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    );
  }, []);

  const getFoodTypeTag = useCallback((foodType) => {
    const typeConfig = {
      veg: { color: "green", text: "Vegetarian" },
      nonveg: { color: "red", text: "Non-Vegetarian" },
      both: { color: "blue", text: "Both" }
    };

    const config = typeConfig[foodType] || typeConfig.veg;
    return <Tag color={config.color}>{config.text}</Tag>;
  }, []);

  const calculateTotalMeals = useCallback((donation) => {
    return (donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0);
  }, []);

  const columns = useMemo(() => [
    {
      title: "NGO Details",
      dataIndex: "ngoId",
      key: "ngoDetails",
      width: 180,
      render: (ngoId, record) => (
        <div className="ngo-details-cell">
          <div className="ngo-name">
            <UserOutlined /> {record.ngoDetails?.ngoName || "NGO"}
          </div>
          <div className="ngo-city">
            <EnvironmentOutlined /> {record.ngoDetails?.city || "City"}
          </div>
          {record.ngoDetails?.phone && (
            <div className="ngo-phone">
              <PhoneOutlined /> {record.ngoDetails.phone}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Food Type",
      dataIndex: "foodType",
      key: "foodType",
      width: 120,
      render: (foodType) => getFoodTypeTag(foodType),
    },
    {
      title: "Total Meals",
      key: "totalMeals",
      width: 100,
      render: (_, record) => (
        <div className="meals-cell">
          <Badge 
            count={calculateTotalMeals(record)} 
            showZero 
            color="#52c41a"
            className="meals-badge"
          />
          {record.foodType === 'both' && (
            <div className="meals-breakdown">
              ({record.vegMemberCount}v + {record.nonvegMemberCount}nv)
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Pickup Details",
      key: "pickup",
      width: 140,
      render: (_, record) => (
        <div className="pickup-cell">
          <div className="pickup-date">
            {moment(record.pickupDate).format("DD MMM YYYY")}
          </div>
          <div className="pickup-time">
            at {record.pickupTime}
          </div>
          <div className="pickup-city">
            <EnvironmentOutlined /> {record.pickupCity}
          </div>
        </div>
      ),
      sorter: (a, b) => moment(a.pickupDate).valueOf() - moment(b.pickupDate).valueOf(),
      defaultSortOrder: 'descending',
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (status) => getStatusTag(status),
    },
    {
      title: "Rating",
      key: "rating",
      width: 120,
      render: (_, record) => (
        <div className="rating-cell">
          {record.userRating ? (
            <div className="rated-display">
              <Rate disabled value={record.userRating} className="rating-stars" />
              <div className="rating-value">
                {record.userRating}/5
              </div>
            </div>
          ) : record.status === 'completed' ? (
            <Tag color="orange" icon={<StarOutlined />} className="rate-tag">
              Rate Now
            </Tag>
          ) : (
            <span className="no-rating">-</span>
          )}
        </div>
      ),
    },
    {
      title: "Submitted On",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 130,
      render: (date) => (
        <div className="submission-cell">
          <div>{moment(date).format("DD MMM YYYY")}</div>
          <div className="submission-time">
            {moment(date).format("hh:mm A")}
          </div>
        </div>
      ),
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    },
    {
      title: "Actions",
      key: "actions",
      width: 250,
      render: (_, record) => (
        <Space size="small" className="actions-cell">
          <Button
            type="primary"
            icon={<EyeOutlined />}
            onClick={() => showDonationDetails(record)}
            size="small"
            className="view-btn"
          >
            View
          </Button>
          
          {record.status === 'completed' && !record.userRating && (
            <Tooltip title="Rate this NGO">
              <Button
                type="primary"
                ghost
                icon={<StarOutlined />}
                onClick={() => showRatingModal(record)}
                size="small"
                className="rate-btn"
              >
                Rate
              </Button>
            </Tooltip>
          )}
          
          {record.status === 'pending' && (
            <>
              <Button
                type="default"
                icon={<EditOutlined />}
                onClick={() => showEditDonation(record)}
                size="small"
                className="edit-btn"
              >
                Edit
              </Button>
              <Popconfirm
                title="Cancel Donation"
                description="Are you sure you want to cancel this donation?"
                onConfirm={() => handleCancelDonation(record._id)}
                okText="Yes, Cancel"
                cancelText="No"
                okType="danger"
              >
                <Button
                  type="primary"
                  danger
                  ghost
                  icon={<CloseCircleOutlined />}
                  size="small"
                  loading={cancellingId === record._id}
                  className="cancel-btn"
                >
                  Cancel
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ], [getStatusTag, getFoodTypeTag, calculateTotalMeals, cancellingId]);

  const fundColumns = useMemo(() => [
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => moment(date).format('DD MMM YYYY, hh:mm A'),
      width: 180,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amt) => (
        <span style={{ fontWeight: 600 }}>₹{Number(amt).toFixed(2)}</span>
      ),
      width: 120,
    },
    {
      title: 'Payment Method',
      // backend uses `paymentType`, older UI may have used `paymentMethod`
      dataIndex: 'paymentType',
      key: 'paymentType',
      render: (m, record) => {
        const method = m || record.paymentMethod; // fallback for older data
        return method ? method.charAt(0).toUpperCase() + method.slice(1) : '-';
      },
      width: 140,
    },
    {
      title: 'Transaction ID',
      dataIndex: 'transactionId',
      key: 'transactionId',
      render: (t) => t || '-',
      width: 220,
    }
  ], []);

  // Derived filtered fund donations based on fundFilters
  const filteredFundDonations = useMemo(() => {
    if (!fundDonations || fundDonations.length === 0) return [];

    return fundDonations.filter(d => {
      // Date range filter
      if (fundFilters.dateRange && fundFilters.dateRange.length === 2) {
        const [start, end] = fundFilters.dateRange;
        const created = moment(d.createdAt);
        if (!created.isBetween(start.startOf('day'), end.endOf('day'), undefined, '[]')) {
          return false;
        }
      }

      // Amount range filter
      const amt = Number(d.amount) || 0;
      if (typeof fundFilters.minAmount === 'number' && !Number.isNaN(fundFilters.minAmount)) {
        if (amt < fundFilters.minAmount) return false;
      }
      if (typeof fundFilters.maxAmount === 'number' && !Number.isNaN(fundFilters.maxAmount)) {
        if (amt > fundFilters.maxAmount) return false;
      }

      // Transaction ID search (case-insensitive, partial)
      if (fundFilters.transactionId && fundFilters.transactionId.trim()) {
        const term = fundFilters.transactionId.trim().toLowerCase();
        const tx = (d.transactionId || '').toString().toLowerCase();
        if (!tx.includes(term)) return false;
      }

      return true;
    });
  }, [fundDonations, fundFilters]);

  return (
    <Layout>
      <div className="my-donations-container">
        <div className="my-donations-header">
          <h1 className="my-donations-title">
            {activeTab === 'fund' ? 'My Fund Donations' : 'My Food Donations'}
          </h1>
          <p className="my-donations-subtitle">
            {activeTab === 'fund' 
              ? 'View and manage your fund donation history' 
              : 'View and manage your food donation history'}
          </p>
        </div>

        {/* Filters moved into their respective tabs below */}

        <Tabs activeKey={activeTab} onChange={(key) => setActiveTab(key)} style={{ marginTop: 20 }}>
          <TabPane tab="Food Donations" key="food">
            {/* Food Filters (scoped to Food tab) */}
            <Card className="filters-card">
              <Row gutter={[16, 16]} align="middle">
                <Col xs={24} sm={8}>
                  <div className="filter-item">
                    <div className="filter-label">Status</div>
                    <Select
                      className="filter-select"
                      placeholder="Filter by status"
                      value={filters.status}
                      onChange={(value) => setFilters({ ...filters, status: value })}
                      allowClear
                    >
                      <Option value="pending">Pending</Option>
                      <Option value="confirmed">Confirmed</Option>
                      <Option value="completed">Completed</Option>
                      <Option value="cancelled">Cancelled</Option>
                    </Select>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="filter-item">
                    <div className="filter-label">Food Type</div>
                    <Select
                      className="filter-select"
                      placeholder="Filter by food type"
                      value={filters.foodType}
                      onChange={(value) => setFilters({ ...filters, foodType: value })}
                      allowClear
                    >
                      <Option value="veg">Vegetarian</Option>
                      <Option value="nonveg">Non-Vegetarian</Option>
                      <Option value="both">Both</Option>
                    </Select>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="filter-item">
                    <div className="filter-label">Date Range</div>
                    <RangePicker
                      className="filter-date-picker"
                      value={filters.dateRange}
                      onChange={(dates) => setFilters({ ...filters, dateRange: dates })}
                    />
                  </div>
                </Col>
                <Col xs={24}>
                  <Space className="filter-actions">
                    <Button
                      icon={<ReloadOutlined />}
                      onClick={handleResetFilters}
                      className="reset-btn"
                    >
                      Reset Filters
                    </Button>
                    <Button
                      icon={<ReloadOutlined />}
                      onClick={() => fetchDonations()}
                      loading={loading}
                      className="refresh-btn"
                    >
                      Refresh
                    </Button>
                  </Space>
                </Col>
              </Row>
            </Card>

            <Card className="donations-card">
              {loading ? (
                <div className="loading-wrapper">
                  <Spin size="large" />
                  <div className="loading-text">Loading your donations...</div>
                </div>
              ) : donations.length > 0 ? (
                <div className="donations-table-wrapper">
                  <Table
                    columns={columns}
                    dataSource={donations.map(donation => ({
                      ...donation,
                      key: donation._id
                    }))}
                    pagination={false}
                    scroll={{ x: 1000 }}
                    className="donations-table"
                    size="middle"
                  />
                  
                  <div className="pagination-container">
                    <Pagination
                      current={pagination.current}
                      pageSize={pagination.pageSize}
                      total={pagination.total}
                      onChange={handlePaginationChange}
                      showSizeChanger={false}
                      showQuickJumper={false}
                      showTotal={(total, range) =>
                        `${range[0]}-${range[1]} of ${total} donations`
                      }
                    />
                  </div>
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    <div className="empty-description">
                      <div className="empty-title">No donations found</div>
                      <div className="empty-subtitle">
                        {Object.values(filters).some(val => val) 
                          ? "No donations match your current filters." 
                          : "You haven't made any food donations yet."
                        }
                      </div>
                      <Button type="primary" onClick={() => navigate("/")} className="empty-action-btn">
                        Make Your First Donation
                      </Button>
                    </div>
                  }
                />
              )}
            </Card>
          </TabPane>

          <TabPane tab="Fund Donations" key="fund">
            {/* Fund Filters (scoped to Fund tab) */}
            <Card className="filters-card">
              <Row gutter={[16, 16]} align="middle">
                <Col xs={24} sm={8}>
                  <div className="filter-item">
                    <div className="filter-label">Date Range</div>
                    <RangePicker
                      className="filter-date-picker"
                      value={fundFilters.dateRange}
                      onChange={(dates) => setFundFilters({ ...fundFilters, dateRange: dates || [] })}
                    />
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="filter-item">
                    <div className="filter-label">Min Amount</div>
                    <InputNumber
                      className="filter-number"
                      min={0}
                      value={fundFilters.minAmount}
                      onChange={(value) => setFundFilters({ ...fundFilters, minAmount: typeof value === 'number' ? value : undefined })}
                      style={{ width: '100%' }}
                      placeholder="e.g. 100"
                    />
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="filter-item">
                    <div className="filter-label">Max Amount</div>
                    <InputNumber
                      className="filter-number"
                      min={0}
                      value={fundFilters.maxAmount}
                      onChange={(value) => setFundFilters({ ...fundFilters, maxAmount: typeof value === 'number' ? value : undefined })}
                      style={{ width: '100%' }}
                      placeholder="e.g. 5000"
                    />
                  </div>
                </Col>
                <Col xs={24}>
                  <div className="filter-item">
                    <div className="filter-label">Search by Transaction ID</div>
                    <Input
                      allowClear
                      value={fundFilters.transactionId}
                      onChange={(e) => setFundFilters({ ...fundFilters, transactionId: e.target.value })}
                      placeholder="Enter full or partial transaction ID"
                    />
                  </div>
                </Col>
                <Col xs={24}>
                  <Space className="filter-actions">
                    <Button
                      icon={<ReloadOutlined />}
                      onClick={handleResetFundFilters}
                      className="reset-btn"
                    >
                      Reset Filters
                    </Button>
                    <Button
                      icon={<ReloadOutlined />}
                      onClick={() => fetchFundDonations()}
                      loading={loadingFunds}
                      className="refresh-btn"
                    >
                      Refresh
                    </Button>
                  </Space>
                </Col>
              </Row>
            </Card>

            <Card className="donations-card fund-donations-card">

              {loadingFunds ? (
                <div className="loading-wrapper">
                  <Spin size="large" />
                  <div className="loading-text">Loading your fund donations...</div>
                </div>
              ) : fundDonations.length > 0 ? (
                <div className="donations-table-wrapper">
                  <Table
                    columns={fundColumns}
                    dataSource={filteredFundDonations.map(fd => ({ ...fd, key: fd._id }))}
                    pagination={false}
                    scroll={{ x: 900 }}
                    size="middle"
                    onRow={(record) => ({
                      onClick: () => { setSelectedFund(record); setFundDetailModalVisible(true); }
                    })}
                  />
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    <div className="empty-description">
                      <div className="empty-title">No fund donations found</div>
                      <div className="empty-subtitle">
                        {(fundFilters.transactionId || fundFilters.dateRange?.length || typeof fundFilters.minAmount === 'number' || typeof fundFilters.maxAmount === 'number')
                          ? 'No fund donations match your current filters.'
                          : "You haven't made any fund donations yet."}
                      </div>
                    </div>
                  }
                />
              )}
            </Card>
          </TabPane>
        </Tabs>

        {/* Fund Donation Detail Modal */}
        <Modal
          title="Fund Donation Details"
          open={fundDetailModalVisible}
          onCancel={() => { setFundDetailModalVisible(false); setSelectedFund(null); }}
          footer={[
            <Button key="closeFund" onClick={() => { setFundDetailModalVisible(false); setSelectedFund(null); }}>Close</Button>
          ]}
          width={600}
        >
          {selectedFund && (
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Donated On">
                {moment(selectedFund.createdAt).format('DD MMM YYYY, hh:mm A')}
              </Descriptions.Item>
              <Descriptions.Item label="Amount">₹{Number(selectedFund.amount).toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="Payment Method">{selectedFund.paymentMethod || '-'}</Descriptions.Item>
              <Descriptions.Item label="Transaction ID">{selectedFund.transactionId || '-'}</Descriptions.Item>
            </Descriptions>
          )}
        </Modal>

        {/* Detail Modal */}
        <Modal
          title="Donation Details"
          open={detailModalVisible}
          onCancel={() => setDetailModalVisible(false)}
          footer={[
            <Button key="close" onClick={() => setDetailModalVisible(false)} className="modal-close-btn">
              Close
            </Button>,
            selectedDonation?.status === 'pending' && (
              <>
                <Button 
                  key="edit"
                  type="default"
                  icon={<EditOutlined />}
                  onClick={() => {
                    setDetailModalVisible(false);
                    showEditDonation(selectedDonation);
                  }}
                  className="modal-edit-btn"
                >
                  Edit Donation
                </Button>
                <Popconfirm
                  title="Cancel Donation"
                  description="Are you sure you want to cancel this donation?"
                  onConfirm={() => handleCancelDonation(selectedDonation._id)}
                  okText="Yes, Cancel"
                  cancelText="No"
                  okType="danger"
                >
                  <Button 
                    key="cancel"
                    type="primary"
                    danger
                    ghost
                    loading={cancellingId === selectedDonation._id}
                    className="modal-cancel-btn"
                  >
                    Cancel Donation
                  </Button>
                </Popconfirm>
              </>
            ),
            selectedDonation?.status === 'completed' && !selectedDonation.userRating && (
              <Button 
                key="rate"
                type="primary"
                ghost
                icon={<StarOutlined />}
                onClick={() => {
                  setDetailModalVisible(false);
                  showRatingModal(selectedDonation);
                }}
                className="modal-rate-btn"
              >
                Rate NGO
              </Button>
            )
          ]}
          width={700}
          className="detail-modal"
        >
          {selectedDonation && (
            <Descriptions bordered column={2} size="small" className="donation-descriptions">
              <Descriptions.Item label="NGO Name" span={2}>
                <strong className="ngo-name-text">{selectedDonation.ngoDetails?.ngoName || "N/A"}</strong>
              </Descriptions.Item>
              
              <Descriptions.Item label="Status">
                {getStatusTag(selectedDonation.status)}
              </Descriptions.Item>
              
              <Descriptions.Item label="Food Type">
                {getFoodTypeTag(selectedDonation.foodType)}
              </Descriptions.Item>

              {selectedDonation.userRating && (
                <Descriptions.Item label="Your Rating" span={2}>
                  <div className="rating-display">
                    <Rate disabled value={selectedDonation.userRating} className="detail-rating-stars" />
                    <span className="rating-text">{selectedDonation.userRating}/5</span>
                    {selectedDonation.userRatingComment && (
                      <div className="rating-comment">
                        <strong>Your comment:</strong> {selectedDonation.userRatingComment}
                      </div>
                    )}
                  </div>
                </Descriptions.Item>
              )}

              <Descriptions.Item label="Vegetarian Meals">
                <TeamOutlined className="veg-icon" />
                {selectedDonation.vegMemberCount || 0}
              </Descriptions.Item>
              
              <Descriptions.Item label="Non-Vegetarian Meals">
                <TeamOutlined className="nonveg-icon" />
                {selectedDonation.nonvegMemberCount || 0}
              </Descriptions.Item>
              
              <Descriptions.Item label="Total Meals" span={2}>
                <Badge 
                  count={calculateTotalMeals(selectedDonation)} 
                  showZero 
                  color="#52c41a"
                  className="total-meals-badge"
                />
              </Descriptions.Item>

              <Descriptions.Item label="Pickup Date">
                {moment(selectedDonation.pickupDate).format("DD MMM YYYY")}
              </Descriptions.Item>
              
              <Descriptions.Item label="Pickup Time">
                {selectedDonation.pickupTime}
              </Descriptions.Item>

              <Descriptions.Item label="Pickup Address" span={2}>
                <EnvironmentOutlined className="address-icon" />
                {selectedDonation.pickupAddress}
                {selectedDonation.pickupLandmark && (
                  <div className="landmark-text">
                    <strong>Landmark:</strong> {selectedDonation.pickupLandmark}
                  </div>
                )}
              </Descriptions.Item>

              <Descriptions.Item label="City">
                {selectedDonation.pickupCity}
              </Descriptions.Item>
              
              <Descriptions.Item label="Pincode">
                {selectedDonation.pickupPincode}
              </Descriptions.Item>

              <Descriptions.Item label="Contact Phone">
                <PhoneOutlined className="contact-icon" />
                {selectedDonation.contactPhone}
              </Descriptions.Item>
              
              <Descriptions.Item label="Contact Email">
                <MailOutlined className="contact-icon" />
                {selectedDonation.contactEmail}
              </Descriptions.Item>

              {selectedDonation.specialInstructions && (
                <Descriptions.Item label="Special Instructions" span={2}>
                  {selectedDonation.specialInstructions}
                </Descriptions.Item>
              )}

              <Descriptions.Item label="Submitted On">
                {moment(selectedDonation.createdAt).format("DD MMM YYYY, hh:mm A")}
              </Descriptions.Item>
            </Descriptions>
          )}
        </Modal>

        {/* Edit Modal */}
        <Modal
          title="Edit Donation"
          open={editModalVisible}
          onCancel={() => {
            setEditModalVisible(false);
            setEditingDonation(null);
            form.resetFields();
          }}
          footer={null}
          width={600}
          className="edit-modal"
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={handleEditDonation}
            className="edit-form"
          >
            <Row gutter={16}>
              <Col span={24}>
                <Form.Item
                  label="Food Type"
                  name="foodType"
                  rules={[{ required: true, message: "Please select food type" }]}
                >
                  <Select onChange={handleFoodTypeChange} className="food-type-select">
                    <Option value="veg">Vegetarian Only</Option>
                    <Option value="nonveg">Non-Vegetarian Only</Option>
                    <Option value="both">Both Vegetarian & Non-Vegetarian</Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              {(currentFoodType === 'veg' || currentFoodType === 'both') && (
                <Col span={currentFoodType === 'both' ? 12 : 24}>
                  <Form.Item
                    label="Number of Vegetarian Meals"
                    name="vegMemberCount"
                    rules={[{ required: true, message: "Please enter vegetarian meal count" }]}
                  >
                    <InputNumber
                      min={1}
                      max={1000}
                      className="meal-input"
                      placeholder="Enter vegetarian meals"
                    />
                  </Form.Item>
                </Col>
              )}
              
              {(currentFoodType === 'nonveg' || currentFoodType === 'both') && (
                <Col span={currentFoodType === 'both' ? 12 : 24}>
                  <Form.Item
                    label="Number of Non-Vegetarian Meals"
                    name="nonvegMemberCount"
                    rules={[{ required: true, message: "Please enter non-vegetarian meal count" }]}
                  >
                    <InputNumber
                      min={1}
                      max={1000}
                      className="meal-input"
                      placeholder="Enter non-vegetarian meals"
                    />
                  </Form.Item>
                </Col>
              )}
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Pickup Date"
                  name="pickupDate"
                  rules={[{ required: true, message: "Please select pickup date" }]}
                >
                  <DatePicker
                    className="date-picker"
                    disabledDate={(current) => current && current < moment().startOf('day')}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Pickup Time"
                  name="pickupTime"
                  rules={[{ required: true, message: "Please select pickup time" }]}
                >
                  <TimePicker
                    className="time-picker"
                    format="HH:mm"
                    minuteStep={15}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Pickup Address"
              name="pickupAddress"
              rules={[{ required: true, message: "Please enter pickup address" }]}
            >
              <Input.TextArea rows={2} placeholder="Enter complete address" className="address-textarea" />
            </Form.Item>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Landmark (Optional)"
                  name="pickupLandmark"
                >
                  <Input placeholder="Nearby landmark" className="landmark-input" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="City"
                  name="pickupCity"
                  rules={[{ required: true, message: "Please enter city" }]}
                >
                  <Input placeholder="Enter city" className="city-input" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="Pincode"
                  name="pickupPincode"
                  rules={[{ required: true, message: "Please enter pincode" }]}
                >
                  <Input placeholder="Enter pincode" className="pincode-input" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Contact Phone"
                  name="contactPhone"
                  rules={[{ required: true, message: "Please enter contact phone" }]}
                >
                  <Input placeholder="Enter phone number" className="phone-input" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Contact Email"
              name="contactEmail"
              rules={[
                { required: true, message: "Please enter contact email" },
                { type: 'email', message: "Please enter a valid email" }
              ]}
            >
              <Input placeholder="Enter email address" className="email-input" />
            </Form.Item>

            <Form.Item
              label="Special Instructions (Optional)"
              name="specialInstructions"
            >
              <Input.TextArea rows={3} placeholder="Any special instructions for pickup..." className="instructions-textarea" />
            </Form.Item>

            <Form.Item className="form-actions">
              <Space>
                <Button 
                  type="primary" 
                  htmlType="submit"
                  loading={updatingId === editingDonation?._id}
                  className="update-btn"
                >
                  Update Donation
                </Button>
                <Button 
                  onClick={() => {
                    setEditModalVisible(false);
                    setEditingDonation(null);
                    form.resetFields();
                  }}
                  className="cancel-edit-btn"
                >
                  Cancel
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        {/* Rating Modal */}
        <Modal
          title="Rate Your Experience"
          open={ratingModalVisible}
          onCancel={() => {
            setRatingModalVisible(false);
            setRatingDonation(null);
            ratingForm.resetFields();
          }}
          footer={null}
          className="rating-modal"
        >
          {ratingDonation && (
            <Form
              form={ratingForm}
              layout="vertical"
              onFinish={handleSubmitRating}
              className="rating-form"
            >
              <p className="rating-prompt">How was your experience with <strong>{ratingDonation.ngoDetails?.ngoName}</strong>?</p>
              
              <Form.Item
                name="rating"
                rules={[
                  { 
                    required: true, 
                    message: "Please provide a rating" 
                  },
                  {
                    validator: (_, value) => {
                      if (value > 0) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Please select at least 1 star'));
                    }
                  }
                ]}
                className="rating-item"
              >
                <div className="rating-stars-container">
                  <Rate 
                    style={{ fontSize: '32px' }} 
                    onChange={(value) => {
                      ratingForm.setFieldsValue({ rating: value });
                    }}
                    className="rating-stars-input"
                  />
                  <div className="rating-selection-text">
                    {ratingForm.getFieldValue('rating') ? (
                      <span>You selected: {ratingForm.getFieldValue('rating')} stars</span>
                    ) : (
                      <span>Click stars to rate</span>
                    )}
                  </div>
                </div>
              </Form.Item>

              <Form.Item
                name="comment"
                label="Additional Comments (Optional)"
                className="comment-item"
              >
                <TextArea
                  rows={4}
                  placeholder="Share your experience with this NGO..."
                  maxLength={500}
                  showCount
                  className="comment-textarea"
                />
              </Form.Item>

              <Form.Item className="rating-actions">
                <Space className="rating-buttons">
                  <Button 
                    onClick={() => {
                      setRatingModalVisible(false);
                      setRatingDonation(null);
                      ratingForm.resetFields();
                    }}
                    className="cancel-rating-btn"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="primary"
                    htmlType="submit"
                    loading={ratingId === ratingDonation._id}
                    className="submit-rating-btn"
                  >
                    Submit Rating
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          )}
        </Modal>
      </div>
    </Layout>
  );
};

export default MyDonations;