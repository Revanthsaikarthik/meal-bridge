import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import Layout from "../../components/Layout";
import '../../styles/NGODonationRequests.css';
import {
  Table,
  Card,
  Tag,
  Button,
  Space,
  message,
  Spin,
  Empty,
  Select,
  Row,
  Col,
  Modal,
  Descriptions,
  Badge,
  Timeline,
  Statistic,
  Tabs,
  Input
} from "antd";
import {
  EyeOutlined,
  ReloadOutlined,
  FilterOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  MailOutlined,
  TeamOutlined,
  UserOutlined
} from "@ant-design/icons";
import moment from "moment";

const { Option } = Select;
const { TabPane } = Tabs;
const { TextArea } = Input;

const NGODonationRequests = () => {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);
  const [completeModalVisible, setCompleteModalVisible] = useState(false);
  const [donationToAction, setDonationToAction] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(null);
  
  const [filters, setFilters] = useState({
    status: "",
    foodType: ""
  });

  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  const stats = useMemo(() => {
    const pending = donations.filter(d => d.status === 'pending').length;
    const confirmed = donations.filter(d => d.status === 'confirmed').length;
    const completed = donations.filter(d => d.status === 'completed').length;
    const cancelled = donations.filter(d => d.status === 'cancelled').length;
    
    return {
      pending,
      confirmed,
      completed,
      cancelled,
      total: donations.length
    };
  }, [donations]);

  useEffect(() => {
    fetchDonations();
  }, []);

  // Redirect non-NGO users away from NGO donation requests
  useEffect(() => {
    if (user && !user.isNGO) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const fetchDonations = async (filterParams = {}) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        message.error("Please login to view donation requests");
        navigate("/login");
        return;
      }

      const params = {
        ...filterParams
      };

      const res = await axios.get("/api/v1/food-donation/ngo-donations", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params
      });

      if (res.data.success) {
        setDonations(res.data.data || []);
      } else {
        message.error(res.data.message || "Failed to fetch donation requests");
      }
    } catch (error) {
      console.error("Error fetching donations:", error);
      message.error("Failed to load donation requests");
    } finally {
      setLoading(false);
      setFilterLoading(false);
    }
  };

  const handleFilter = () => {
    setFilterLoading(true);
    const filterParams = {};

    if (filters.status) {
      filterParams.status = filters.status;
    }

    if (filters.foodType) {
      filterParams.foodType = filters.foodType;
    }

    fetchDonations(filterParams);
  };

  const handleResetFilters = () => {
    setFilters({
      status: "",
      foodType: ""
    });
    fetchDonations();
  };

  const showDonationDetails = (donation) => {
    setSelectedDonation(donation);
    setDetailModalVisible(true);
  };

  const handleStatusUpdate = async (donationId, newStatus, rejectionReason = "") => {
    setUpdatingStatus(donationId);
    try {
      const token = localStorage.getItem("token");
      
      const updateData = { 
        status: newStatus 
      };
      
      if (rejectionReason) {
        updateData.rejectionReason = rejectionReason;
      }

      const res = await axios.put(
        `/api/v1/food-donation/status/${donationId}`,
        updateData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        }
      );

      if (res.data.success) {
        message.success(`Donation ${newStatus} successfully`);
        setDonations(prevDonations =>
          prevDonations.map(donation =>
            donation._id === donationId
              ? { 
                  ...donation, 
                  status: newStatus,
                  cancellationReason: rejectionReason || donation.cancellationReason
                }
              : donation
          )
        );
        setDetailModalVisible(false);
        setRejectModalVisible(false);
        setAcceptModalVisible(false);
        setCompleteModalVisible(false);
        setDonationToAction(null);
        try {
          await fetchDonations(filters);
        } catch (refreshError) {
          console.error('Error refreshing donations after update:', refreshError);
        }
      } else {
        message.error(res.data.message || "Failed to update donation status");
      }
    } catch (error) {
      console.error("❌ Error updating donation status:", error);
      
      if (error.response) {
        console.error("Detailed error response:", {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          headers: error.response.headers
        });
      }
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          "Failed to update donation status. Check console for details.";
      message.error(errorMessage);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleAcceptDonation = (donation) => {
    setDonationToAction(donation);
    setAcceptModalVisible(true);
  };

  const handleConfirmAccept = () => {
    if (donationToAction) {
      handleStatusUpdate(donationToAction._id, "confirmed");
      window.location.reload();
    }
  };

  const handleCancelAccept = () => {
    setAcceptModalVisible(false);
    setDonationToAction(null);
  };

  const handleCompleteDonation = (donation) => {
    setDonationToAction(donation);
    setCompleteModalVisible(true);
  };

  const handleConfirmComplete = () => {
    if (donationToAction) {
      handleStatusUpdate(donationToAction._id, "completed");
      window.location.reload();
    }
  };

  const handleCancelComplete = () => {
    setCompleteModalVisible(false);
    setDonationToAction(null);
  };

  const showRejectModal = (donation) => {
    setSelectedDonation(donation);
    setRejectModalVisible(true);
  };

  const getStatusTag = (status) => {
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
  };

  const getFoodTypeTag = (foodType) => {
    const typeConfig = {
      veg: { color: "green", text: "Vegetarian" },
      nonveg: { color: "red", text: "Non-Vegetarian" },
      both: { color: "blue", text: "Both" }
    };

    const config = typeConfig[foodType] || typeConfig.veg;
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const calculateTotalMeals = (donation) => {
    return (donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0);
  };

  const calculateRewardPoints = (donation) => {
    const totalMeals = calculateTotalMeals(donation);
    return totalMeals * 10;
  };

  const columns = [
    {
      title: "Donor Details",
      dataIndex: "userId",
      key: "donorDetails",
        render: (userId, record) => (
          <div className="donor-details">
            <div className="donor-details-name">
              <UserOutlined /> {record.userId?.name || "Donor"}
            </div>
            <div className="donor-details-phone">
              <PhoneOutlined /> {record.contactPhone}
            </div>
            <div className="donor-details-email">
              <MailOutlined /> {record.contactEmail}
            </div>
          </div>
        ),
      width: 180,
    },
    {
      title: "Food Details",
      key: "foodDetails",
        render: (_, record) => (
          <div className="food-details">
            <div className="food-details-type">
              {getFoodTypeTag(record.foodType)}
            </div>
            <div className="food-details-meals">
              <TeamOutlined /> {calculateTotalMeals(record)} meals
            </div>
            {record.foodType === 'both' && (
              <div className="food-details-breakdown">
                ({record.vegMemberCount} veg + {record.nonvegMemberCount} non-veg)
              </div>
            )}
          </div>
        ),
      width: 120,
    },
    {
      title: "Pickup Details",
      key: "pickup",
        render: (_, record) => (
          <div className="pickup-details">
            <div className="pickup-details-date">
              {moment(record.pickupDate).format("DD MMM YYYY")}
            </div>
            <div className="pickup-details-time">
              at {record.pickupTime}
            </div>
            <div className="pickup-details-city">
              <EnvironmentOutlined /> {record.pickupCity}
            </div>
          </div>
        ),
      width: 130,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => getStatusTag(status),
      width: 120,
    },
    {
      title: "Submitted On",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => (
        <div>
          <div>{moment(date).format("DD MMM YYYY")}</div>
          <div style={{ fontSize: "11px", color: "#666" }}>
            {moment(date).format("hh:mm A")}
          </div>
        </div>
      ),
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      width: 130,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space size="small">
          <Button
            type="primary"
            icon={<EyeOutlined />}
            onClick={() => showDonationDetails(record)}
            size="small"
          >
            View
          </Button>
          
          {record.status === 'pending' && (
            <>
              <Button
                type="primary"
                ghost
                icon={<CheckCircleOutlined />}
                onClick={() => handleAcceptDonation(record)}
                size="small"
                loading={updatingStatus === record._id}
              >
                Accept
              </Button>
              <Button
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => showRejectModal(record)}
                size="small"
                loading={updatingStatus === record._id}
              >
                Reject
              </Button>
            </>
          )}
          
          {record.status === 'confirmed' && (
            <Button
              type="primary"
              ghost
              icon={<CheckCircleOutlined />}
              onClick={() => handleCompleteDonation(record)}
              size="small"
              loading={updatingStatus === record._id}
            >
              Complete
            </Button>
          )}
        </Space>
      ),
      width: 200,
    },
  ];

  const DonationDetailModal = () => (
    <Modal
      title="Donation Request Details"
      open={detailModalVisible}
      onCancel={() => setDetailModalVisible(false)}
      footer={[
        <Button key="close" onClick={() => setDetailModalVisible(false)}>
          Close
        </Button>,
        selectedDonation?.status === 'pending' && (
          <>
            <Button 
              key="reject"
              danger
              onClick={() => showRejectModal(selectedDonation)}
              loading={updatingStatus === selectedDonation?._id}
            >
              Reject
            </Button>
            <Button 
              key="accept"
              type="primary"
              onClick={() => handleAcceptDonation(selectedDonation)}
              loading={updatingStatus === selectedDonation?._id}
            >
              Accept Donation
            </Button>
          </>
        ),
        selectedDonation?.status === 'confirmed' && (
          <Button 
            key="complete"
            type="primary"
            onClick={() => handleCompleteDonation(selectedDonation)}
            loading={updatingStatus === selectedDonation?._id}
          >
            Mark as Completed
          </Button>
        )
      ]}
      width={700}
    >
      {selectedDonation && (
        <Tabs defaultActiveKey="details">
          <TabPane tab="Donation Details" key="details">
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Donor Name" span={2}>
                <strong>{selectedDonation.userId?.name || "N/A"}</strong>
              </Descriptions.Item>
              
              <Descriptions.Item label="Status">
                {getStatusTag(selectedDonation.status)}
              </Descriptions.Item>
              
              <Descriptions.Item label="Food Type">
                {getFoodTypeTag(selectedDonation.foodType)}
              </Descriptions.Item>

              <Descriptions.Item label="Vegetarian Meals">
                <TeamOutlined style={{ marginRight: 8, color: '#52c41a' }} />
                {selectedDonation.vegMemberCount || 0}
              </Descriptions.Item>
              
              <Descriptions.Item label="Non-Vegetarian Meals">
                <TeamOutlined style={{ marginRight: 8, color: '#ff4d4f' }} />
                {selectedDonation.nonvegMemberCount || 0}
              </Descriptions.Item>
              
              <Descriptions.Item label="Total Meals" span={2}>
                <Badge 
                  count={calculateTotalMeals(selectedDonation)} 
                  showZero 
                  color="#52c41a"
                  style={{ fontSize: '16px', fontWeight: 'bold' }}
                />
              </Descriptions.Item>

              {selectedDonation.status === 'confirmed' && (
                <Descriptions.Item label="Reward Points (on completion)" span={2}>
                  <Tag color="green">
                    {calculateRewardPoints(selectedDonation)} points
                  </Tag>
                  <span style={{ fontSize: '12px', color: '#666', marginLeft: '8px' }}>
                    (10 points per meal)
                  </span>
                </Descriptions.Item>
              )}

              <Descriptions.Item label="Pickup Date">
                {moment(selectedDonation.pickupDate).format("DD MMM YYYY")}
              </Descriptions.Item>
              
              <Descriptions.Item label="Pickup Time">
                {selectedDonation.pickupTime}
              </Descriptions.Item>

              <Descriptions.Item label="Pickup Address" span={2}>
                <EnvironmentOutlined style={{ marginRight: 8, color: '#1890ff' }} />
                {selectedDonation.pickupAddress}
                {selectedDonation.pickupLandmark && (
                  <div style={{ marginTop: 8 }}>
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
                <PhoneOutlined style={{ marginRight: 8 }} />
                {selectedDonation.contactPhone}
              </Descriptions.Item>
              
              <Descriptions.Item label="Contact Email">
                <MailOutlined style={{ marginRight: 8 }} />
                {selectedDonation.contactEmail}
              </Descriptions.Item>

              {selectedDonation.specialInstructions && (
                <Descriptions.Item label="Special Instructions" span={2}>
                  {selectedDonation.specialInstructions}
                </Descriptions.Item>
              )}

              {selectedDonation.cancellationReason && (
                <Descriptions.Item label="Cancellation Reason" span={2}>
                  <Tag color="red">{selectedDonation.cancellationReason}</Tag>
                </Descriptions.Item>
              )}

              <Descriptions.Item label="Submitted On">
                {moment(selectedDonation.createdAt).format("DD MMM YYYY, hh:mm A")}
              </Descriptions.Item>
            </Descriptions>
          </TabPane>

          <TabPane tab="Timeline" key="timeline">
            <Timeline>
              <Timeline.Item color="green">
                <p><strong>Donation Submitted</strong></p>
                <p>{moment(selectedDonation.createdAt).format("DD MMM YYYY, hh:mm A")}</p>
              </Timeline.Item>
              
              {selectedDonation.status === 'confirmed' && (
                <Timeline.Item color="blue">
                  <p><strong>Donation Accepted by NGO</strong></p>
                  <p>Waiting for pickup completion</p>
                </Timeline.Item>
              )}
              
              {selectedDonation.status === 'completed' && (
                <Timeline.Item color="green">
                  <p><strong>Donation Completed</strong></p>
                  <p>Food successfully picked up and distributed</p>
                  <p>Donor received {calculateRewardPoints(selectedDonation)} reward points</p>
                </Timeline.Item>
              )}
              
              {selectedDonation.status === 'cancelled' && selectedDonation.cancellationReason && (
                <Timeline.Item color="red">
                  <p><strong>Donation Rejected</strong></p>
                  <p>Reason: {selectedDonation.cancellationReason}</p>
                </Timeline.Item>
              )}
            </Timeline>
          </TabPane>
        </Tabs>
      )}
    </Modal>
  );

  const AcceptConfirmationModal = () => (
    <Modal
      title="Accept Food Donation"
      open={acceptModalVisible}
      onCancel={handleCancelAccept}
      footer={[
        <Button key="cancel" onClick={handleCancelAccept}>
          Cancel
        </Button>,
        <Button 
          key="accept"
          type="primary"
          loading={updatingStatus === donationToAction?._id}
          onClick={handleConfirmAccept}
        >
          Yes, Accept
        </Button>
      ]}
    >
      {donationToAction && (
        <div>
          <p>Are you sure you want to accept the donation from <strong>"{donationToAction.userId?.name || 'Donor'}"</strong>?</p>
          <p><strong>Details:</strong></p>
          <ul>
            <li>Food Type: {getFoodTypeTag(donationToAction.foodType).props.children}</li>
            <li>Total Meals: {calculateTotalMeals(donationToAction)}</li>
            <li>Pickup: {moment(donationToAction.pickupDate).format("DD MMM YYYY")} at {donationToAction.pickupTime}</li>
            <li>Location: {donationToAction.pickupCity}</li>
          </ul>
          <p>You will need to coordinate pickup with the donor.</p>
        </div>
      )}
    </Modal>
  );

  const CompleteConfirmationModal = () => (
    <Modal
      title="Mark Donation as Completed"
      open={completeModalVisible}
      onCancel={handleCancelComplete}
      footer={[
        <Button key="cancel" onClick={handleCancelComplete}>
          Cancel
        </Button>,
        <Button 
          key="complete"
          type="primary"
          loading={updatingStatus === donationToAction?._id}
          onClick={handleConfirmComplete}
        >
          Yes, Mark Completed
        </Button>
      ]}
    >
      {donationToAction && (
        <div>
          <p>Are you sure you want to mark this donation as completed?</p>
          <p><strong>This indicates that:</strong></p>
          <ul>
            <li>✅ Food has been successfully picked up from donor</li>
            <li>✅ Food has been distributed to beneficiaries</li>
            <li>✅ The donation process is fully complete</li>
          </ul>
          <div className="complete-confirmation-reward-box">
            <p className="complete-confirmation-reward-text">
              Donor will receive {calculateRewardPoints(donationToAction)} reward points for {calculateTotalMeals(donationToAction)} meals
            </p>
          </div>
        </div>
      )}
    </Modal>
  );

  const RejectReasonModal = () => {
    const [localRejectReason, setLocalRejectReason] = useState("");

    const handleOk = () => {
      if (!localRejectReason.trim()) {
        message.error("Please provide a reason for rejection");
        return;
      }

      if (selectedDonation) {
        handleStatusUpdate(selectedDonation._id, "cancelled", localRejectReason.trim());
      }
      window.location.reload();
    };

    const handleCancel = () => {
      setRejectModalVisible(false);
      setLocalRejectReason("");
    };

    return (
      <Modal
        title="Reject Food Donation"
        open={rejectModalVisible}
        onCancel={handleCancel}
        footer={[
          <Button key="cancel" onClick={handleCancel}>
            Cancel
          </Button>,
          <Button 
            key="reject"
            type="primary"
            danger
            loading={updatingStatus === selectedDonation?._id}
            onClick={handleOk}
          >
            Reject Donation
          </Button>
        ]}
      >
        <div className="reject-modal-header">
          <p><strong>Donor: {selectedDonation?.userId?.name || "N/A"}</strong></p>
          <p>Please provide a reason for rejecting this food donation:</p>
        </div>
        
        <div className="reject-modal-body">
          <div className="reject-modal-label">Rejection Reason *</div>
          <TextArea
            rows={4}
            placeholder="Enter the reason for rejection (e.g., Unable to pickup at specified time, Outside service area, Food type not suitable, Capacity constraints, etc.)"
            value={localRejectReason}
            onChange={(e) => setLocalRejectReason(e.target.value)}
            maxLength={500}
            showCount
          />
          
          <div className="reject-modal-common-reasons">
            <p><strong>Common reasons:</strong></p>
            <ul>
              <li>Unable to pickup at specified time</li>
              <li>Outside our service area</li>
              <li>Food type not suitable for our beneficiaries</li>
              <li>Capacity constraints</li>
              <li>Logistical issues</li>
            </ul>
          </div>
        </div>
      </Modal>
    );
  };

  return (
    <Layout>
  <div className="ngo-donation-requests-container">
        <div className="ngo-donation-requests-header">
          <h1 className="ngo-donation-requests-title">
            Food Donation Requests
          </h1>
          <p className="ngo-donation-requests-subtitle">
            Manage food donation requests from donors
          </p>
        </div>

        {/* Statistics */}
  <Row gutter={[16, 16]} className="ngo-donation-requests-stats-row">
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title="Total Requests"
                value={stats.total}
                valueStyle={{ color: '#1890ff' }}
                prefix={<TeamOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title="Pending"
                value={stats.pending}
                valueStyle={{ color: '#fa8c16' }}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title="Confirmed"
                value={stats.confirmed}
                valueStyle={{ color: '#1890ff' }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title="Completed"
                value={stats.completed}
                valueStyle={{ color: '#52c41a' }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>

        {/* Filters */}
  <Card className="ngo-donation-requests-filter-card">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={8}>
              <div>
                <div className="ngo-donation-requests-filter-label">Status</div>
                <Select
                  className="ngo-donation-requests-filter-select"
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
              <div>
                <div className="ngo-donation-requests-filter-label">Food Type</div>
                <Select
                  className="ngo-donation-requests-filter-select"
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
            <Col xs={24}>
              <Space>
                <Button
                  type="primary"
                  icon={<FilterOutlined />}
                  onClick={handleFilter}
                  loading={filterLoading}
                >
                  Apply Filters
                </Button>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleResetFilters}
                >
                  Reset Filters
                </Button>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={() => fetchDonations()}
                  loading={loading}
                >
                  Refresh
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>

        {/* Donations Table */}
        <Card>
          {loading ? (
            <div className="ngo-donation-requests-loading">
              <Spin size="large" />
              <div className="ngo-donation-requests-loading-text">Loading donation requests...</div>
            </div>
          ) : donations.length > 0 ? (
            <Table
              columns={columns}
              dataSource={donations.map(donation => ({
                ...donation,
                key: donation._id
              }))}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) =>
                  `${range[0]}-${range[1]} of ${total} requests`,
              }}
              scroll={{ x: 1000 }}
            />
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div>
                  <div className="ngo-donation-requests-empty-title">
                    No donation requests found
                  </div>
                  <div className="ngo-donation-requests-empty-subtitle">
                    You haven't received any food donation requests yet.
                  </div>
                  <Button 
                    type="primary" 
                    icon={<ReloadOutlined />}
                    onClick={() => fetchDonations()}
                  >
                    Refresh
                  </Button>
                </div>
              }
            />
          )}
        </Card>

        {/* Donation Details Modal */}
        <DonationDetailModal />
        
        {/* Accept Confirmation Modal */}
        <AcceptConfirmationModal />
        
        {/* Complete Confirmation Modal */}
        <CompleteConfirmationModal />
        
        {/* Reject Reason Modal */}
        <RejectReasonModal />
      </div>
    </Layout>
  );
};

export default NGODonationRequests;