import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import Layout from "../../components/Layout";
import APMap from "../../components/APMap";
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
  Tabs,
  Timeline,
  Statistic,
  Input,
  Pagination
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
  GlobalOutlined,
  IdcardOutlined,
  CalendarOutlined,
  BankOutlined
} from "@ant-design/icons";
import moment from "moment";
import "../../styles/AdminNGORequests.css";

const { Option } = Select;
const { TabPane } = Tabs;
const { TextArea } = Input;

const NGORequests = () => {
  const [ngoRequests, setNgoRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [requestToApprove, setRequestToApprove] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [filters, setFilters] = useState({
    status: "",
  });

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });

  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0
  });

  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  useEffect(() => {
    fetchNGORequests();
  }, []);

  // Redirect non-admin users away from NGO requests admin page
  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    calculateStats();
  }, [ngoRequests]);

  const fetchNGORequests = async (filterParams = {}) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        message.error("Please login to view NGO requests");
        navigate("/login");
        return;
      }

      const params = {
        ...filterParams
      };

      const res = await axios.get("/api/v1/ngo", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params
      });

      if (res.data.success) {
        const requests = res.data.data || [];
        setNgoRequests(requests);
        setPagination(prev => ({
          ...prev,
          total: requests.length
        }));
      } else {
        message.error(res.data.message || "Failed to fetch NGO requests");
      }
    } catch (error) {
      console.error("Error fetching NGO requests:", error);
      message.error("Failed to load NGO registration requests");
    } finally {
      setLoading(false);
      setFilterLoading(false);
    }
  };

  const calculateStats = () => {
    const pending = ngoRequests.filter(d => d.status === 'pending').length;
    const approved = ngoRequests.filter(d => d.status === 'approved').length;
    const rejected = ngoRequests.filter(d => d.status === 'rejected').length;
    
    setStats({
      pending,
      approved,
      rejected,
      total: ngoRequests.length
    });
  };

  const handleFilter = () => {
    setFilterLoading(true);
    const filterParams = {};

    if (filters.status) {
      filterParams.status = filters.status;
    }

    fetchNGORequests(filterParams);
  };

  const handleResetFilters = () => {
    setFilters({
      status: "",
    });
    fetchNGORequests();
  };

  const handlePaginationChange = (page, pageSize) => {
    setPagination({
      current: page,
      pageSize: pageSize,
      total: pagination.total
    });
  };

  const showRequestDetails = (request) => {
    setSelectedRequest(request);
    setDetailModalVisible(true);
  };

  const handleStatusUpdate = async (requestId, newStatus, rejectionReason = "") => {
    setUpdatingStatus(requestId);
    try {
      const token = localStorage.getItem("token");
      
      const updateData = { status: newStatus };
      if (rejectionReason) {
        updateData.rejectionReason = rejectionReason;
      }



      let res;
      let usedRoute = '';
      
      try {

        usedRoute = 'admin';
        res = await axios.put(
          `/api/v1/admin/changeNGOStatus/${requestId}`,
          updateData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
      } catch (adminError) {
        
        try {
          usedRoute = 'ngo';
          res = await axios.put(
            `/api/v1/ngo/status/${requestId}`,
            updateData,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
        } catch (ngoError) {
          throw ngoError;
        }
      }


      if (res.data.success) {
        message.success(`NGO request ${newStatus} successfully`);
        setNgoRequests(prevRequests =>
          prevRequests.map(request =>
            request._id === requestId
              ? { 
                  ...request, 
                  status: newStatus,
                  rejectionReason: rejectionReason || request.rejectionReason,
                  reviewedAt: new Date().toISOString()
                }
              : request
          )
        );
        setDetailModalVisible(false);
        setRejectModalVisible(false);
        setApproveModalVisible(false);
        setRequestToApprove(null);
      } else {
        message.error(res.data.message || "Failed to update NGO request status");
      }
    } catch (error) {
      console.error("❌ Error updating NGO request status:", error);
      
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
                          "Failed to update NGO request status. Check console for details.";
      message.error(errorMessage);
    } finally {
      setUpdatingStatus(null);
    }
  }; 

  const handleApproveRequest = (request) => {

    
    setRequestToApprove(request);
    setApproveModalVisible(true);
  };

  const handleConfirmApprove = () => {
    if (requestToApprove) {

      handleStatusUpdate(requestToApprove._id, "approved");
    }
  };

  const handleCancelApprove = () => {
    setApproveModalVisible(false);
    setRequestToApprove(null);
  };

  const showRejectModal = (request) => {
    setSelectedRequest(request);
    setRejectModalVisible(true);
  };

  const getStatusTag = (status) => {
    const statusConfig = {
      pending: { color: "orange", icon: <ClockCircleOutlined />, text: "Pending" },
      approved: { color: "green", icon: <CheckCircleOutlined />, text: "Approved" },
      rejected: { color: "red", icon: <CloseCircleOutlined />, text: "Rejected" }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <Tag color={config.color} icon={config.icon}>
        {config.text}
      </Tag>
    );
  };

  const getAreasOfFocusTags = (areas) => {
    if (!areas || areas.length === 0) return "-";

    // Limit the height to roughly 3 lines and allow internal scrolling so
    // long lists of focus areas don't expand the row. Styles are in CSS
    // to allow custom scrollbar pseudo-element styling.
    return (
      <div className="focusAreasContainer">
        <div className="focusAreasInner">
          {areas.map((area, index) => (
            <Tag key={index} color="blue" className="focus-area-tag">
              {area}
            </Tag>
          ))}
        </div>
      </div>
    );
  };

  const columns = [
    {
      title: "NGO Details",
      dataIndex: "ngoName",
      key: "ngoDetails",
      render: (ngoName, record) => (
        <div>
          <div className="ngo-name-text">
            <BankOutlined /> {ngoName}
          </div>
          <div className="ngo-reg-text">
            <IdcardOutlined /> Reg: {record.registrationNumber}
          </div>
          {record.website && (
            <div className="ngo-website-text">
              <GlobalOutlined /> {record.website}
            </div>
          )}
        </div>
      ),
      width: 200,
    },
    {
      title: "Contact Info",
      key: "contact",
      render: (_, record) => (
        <div>
          <div className="contact-email">
            <MailOutlined /> {record.email}
          </div>
          <div className="contact-phone">
            <PhoneOutlined /> {record.phone}
          </div>
          <div className="contact-city">
            <EnvironmentOutlined /> {record.city}
          </div>
        </div>
      ),
      width: 180,
    },
    {
      title: "Focus Areas",
      dataIndex: "areasOfFocus",
      key: "areasOfFocus",
      render: (areas) => getAreasOfFocusTags(areas),
      width: 150,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => getStatusTag(status),
      width: 120,
    },
    {
      title: "Applied On",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => (
        <div>
          <div>{moment(date).format("DD MMM YYYY")}</div>
          <div className="applied-on-time">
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
            onClick={() => showRequestDetails(record)}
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
                onClick={() => handleApproveRequest(record)}
                size="small"
                loading={updatingStatus === record._id}
              >
                Approve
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
        </Space>
      ),
      width: 200,
    },
  ];

  const RequestDetailModal = () => (
    <Modal
      title="NGO Registration Request Details"
      open={detailModalVisible}
      onCancel={() => setDetailModalVisible(false)}
      footer={[
        <Button key="close" onClick={() => setDetailModalVisible(false)}>
          Close
        </Button>,
        selectedRequest?.status === 'pending' && (
          <>
            <Button 
              key="reject"
              danger
              onClick={() => showRejectModal(selectedRequest)}
            >
              Reject
            </Button>
            <Button 
              key="approve"
              type="primary"
              onClick={() => handleApproveRequest(selectedRequest)}
            >
              Approve NGO
            </Button>
          </>
        )
      ]}
      width={700}
    >
      {selectedRequest && (
        <Tabs defaultActiveKey="details">
          <TabPane tab="NGO Details" key="details">
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="NGO Name" span={2}>
                <strong>{selectedRequest.ngoName}</strong>
              </Descriptions.Item>
              
              <Descriptions.Item label="Status">
                {getStatusTag(selectedRequest.status)}
              </Descriptions.Item>
              
              <Descriptions.Item label="Registration Number">
                <IdcardOutlined className="icon-gap" />
                {selectedRequest.registrationNumber}
              </Descriptions.Item>

              <Descriptions.Item label="Established Year">
                <CalendarOutlined className="icon-gap" />
                {selectedRequest.establishedYear || 'N/A'}
              </Descriptions.Item>
              
              <Descriptions.Item label="Contact Email">
                <MailOutlined className="icon-gap" />
                {selectedRequest.email}
              </Descriptions.Item>

              <Descriptions.Item label="Contact Phone">
                <PhoneOutlined className="icon-gap" />
                {selectedRequest.phone}
              </Descriptions.Item>

              <Descriptions.Item label="Website" span={2}>
                <GlobalOutlined className="icon-gap" />
                {selectedRequest.website || 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Address" span={2}>
                <EnvironmentOutlined className="icon-gap" />
                {selectedRequest.address}
              </Descriptions.Item>

              <Descriptions.Item label="Location" span={2}>
                <div>
                  <div className="location-coords">
                    Lat: {selectedRequest.latitude ?? 'N/A'} • Lng: {selectedRequest.longitude ?? 'N/A'}
                  </div>
                  {selectedRequest.latitude != null && selectedRequest.longitude != null && (
                    <div className="map-preview">
                      <APMap
                        selectedPosition={{ lat: selectedRequest.latitude, lng: selectedRequest.longitude }}
                        onSelect={() => {}}
                        cityLocations={[]}
                        mapFilteredCities={[]}
                        readOnly={true}
                      />
                    </div>
                  )}
                </div>
              </Descriptions.Item>

              <Descriptions.Item label="City">
                {selectedRequest.city}
              </Descriptions.Item>

              <Descriptions.Item label="Focus Areas" span={2}>
                {getAreasOfFocusTags(selectedRequest.areasOfFocus)}
              </Descriptions.Item>

              <Descriptions.Item label="Description" span={2}>
                {selectedRequest.description || 'No description provided'}
              </Descriptions.Item>

              {selectedRequest.rejectionReason && (
                <Descriptions.Item label="Rejection Reason" span={2}>
                  <Tag color="red">{selectedRequest.rejectionReason}</Tag>
                </Descriptions.Item>
              )}

              <Descriptions.Item label="Applied On">
                {moment(selectedRequest.createdAt).format("DD MMM YYYY, hh:mm A")}
              </Descriptions.Item>

              {selectedRequest.reviewedAt && (
                <Descriptions.Item label="Reviewed On">
                  {moment(selectedRequest.reviewedAt).format("DD MMM YYYY, hh:mm A")}
                </Descriptions.Item>
              )}
            </Descriptions>
          </TabPane>

          <TabPane tab="Timeline" key="timeline">
            <Timeline>
              <Timeline.Item color="blue">
                <p><strong>NGO Application Submitted</strong></p>
                <p>{moment(selectedRequest.createdAt).format("DD MMM YYYY, hh:mm A")}</p>
              </Timeline.Item>
              
              {selectedRequest.status === 'approved' && (
                <Timeline.Item color="green">
                  <p><strong>Application Approved</strong></p>
                  <p>{moment(selectedRequest.reviewedAt).format("DD MMM YYYY, hh:mm A")}</p>
                  <p>NGO now has full access to platform features</p>
                </Timeline.Item>
              )}
              
              {selectedRequest.status === 'rejected' && (
                <Timeline.Item color="red">
                  <p><strong>Application Rejected</strong></p>
                  <p>{moment(selectedRequest.reviewedAt).format("DD MMM YYYY, hh:mm A")}</p>
                  {selectedRequest.rejectionReason && (
                    <p>Reason: {selectedRequest.rejectionReason}</p>
                  )}
                </Timeline.Item>
              )}
            </Timeline>
          </TabPane>
        </Tabs>
      )}
    </Modal>
  );

  const ApproveConfirmationModal = () => (
    <Modal
      title="Approve NGO Registration"
      open={approveModalVisible}
      onCancel={handleCancelApprove}
      footer={[
        <Button key="cancel" onClick={handleCancelApprove}>
          Cancel
        </Button>,
        <Button 
          key="approve"
          type="primary"
          loading={updatingStatus === requestToApprove?._id}
          onClick={handleConfirmApprove}
        >
          Yes, Approve
        </Button>
      ]}
    >
      {requestToApprove && (
        <div>
          <p>Are you sure you want to approve <strong>"{requestToApprove.ngoName}"</strong>?</p>
          <p>This will grant them full NGO access to the platform.</p>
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

      if (selectedRequest) {
        handleStatusUpdate(selectedRequest._id, "rejected", localRejectReason.trim());
      }
    };

    const handleCancel = () => {
      setRejectModalVisible(false);
      setLocalRejectReason("");
    };

    return (
      <Modal
        title="Reject NGO Registration"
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
            loading={updatingStatus === selectedRequest?._id}
            onClick={handleOk}
          >
            Reject Application
          </Button>
        ]}
      >
        <div className="reject-reason-header">
          <p><strong>NGO: {selectedRequest?.ngoName}</strong></p>
          <p>Please provide a detailed reason for rejecting this NGO registration:</p>
        </div>
        
        <div>
          <div className="reject-reason-label">Rejection Reason *</div>
          <TextArea
            rows={4}
            placeholder="Enter the reason for rejection (e.g., Incomplete documentation, Invalid registration number, Does not meet criteria, etc.)"
            value={localRejectReason}
            onChange={(e) => setLocalRejectReason(e.target.value)}
            maxLength={500}
            showCount
          />
          
          <div className="reject-reason-help">
            <p><strong>Common reasons:</strong></p>
            <ul className="reject-reason-list">
              <li>Incomplete documentation</li>
              <li>Invalid registration number</li>
              <li>Does not meet NGO criteria</li>
              <li>Duplicate application</li>
              <li>Insufficient information provided</li>
            </ul>
          </div>
        </div>
      </Modal>
    );
  };

  return (
    <Layout>
      <div className="ngo-admin-container">
        <div className="admin-header">
          <h1 className="admin-title">NGO Registration Requests</h1>
          <p className="admin-subtitle">Manage NGO registration requests from users</p>
        </div>

        {/* Statistics */}
  <Row gutter={[16, 16]} className="stats-row">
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
                title="Approved"
                value={stats.approved}
                valueStyle={{ color: '#52c41a' }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title="Rejected"
                value={stats.rejected}
                valueStyle={{ color: '#ff4d4f' }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>

        {/* Filters */}
        <Card className="filters-card">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={8}>
              <div>
                <div className="filter-label">Status</div>
                <Select
                  className="filter-select"
                  placeholder="Filter by status"
                  value={filters.status}
                  onChange={(value) => setFilters({ ...filters, status: value })}
                  allowClear
                >
                  <Option value="pending">Pending</Option>
                  <Option value="approved">Approved</Option>
                  <Option value="rejected">Rejected</Option>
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
                  onClick={() => fetchNGORequests()}
                  loading={loading}
                >
                  Refresh
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>

        {/* NGO Requests Table */}
        <Card>
          {loading ? (
            <div className="loading-container">
              <Spin size="large" />
              <div className="loading-text">Loading NGO requests...</div>
            </div>
          ) : ngoRequests.length > 0 ? (
            <div className="table-wrapper">
              <Table
                columns={columns}
                dataSource={ngoRequests.map(request => ({
                  ...request,
                  key: request._id
                }))}
                pagination={{
                  current: pagination.current,
                  pageSize: pagination.pageSize,
                  total: pagination.total,
                  onChange: handlePaginationChange,
                  onShowSizeChange: handlePaginationChange,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total, range) =>
                    `${range[0]}-${range[1]} of ${total} requests`,
                  pageSizeOptions: ['10', '20', '30', '50']
                }}
                scroll={{ 
                  x: 1000,
                  y: 300, 
                }}
                className="admin-ngo-table"
                size="middle"
                bordered={true}
              />
            </div>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div>
                  <div className="empty-title" style={{ marginBottom: 16 }}>
                    No NGO registration requests found
                  </div>
                  <div className="empty-description">
                    {Object.values(filters).some(val => val) 
                      ? "No NGO requests match your current filters." 
                      : "There are no pending NGO registration requests at the moment."
                    }
                  </div>
                </div>
              }
            />
          )}
        </Card>

        {/* Request Details Modal */}
        <RequestDetailModal />
        
        {/* Approve Confirmation Modal */}
        <ApproveConfirmationModal />
        
        {/* Reject Reason Modal */}
        <RejectReasonModal />
      </div>
    </Layout>
  );
};

export default NGORequests;