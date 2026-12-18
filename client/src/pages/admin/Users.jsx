import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Layout from "../../components/Layout";
import axios from "axios";
import "../../styles/AdminUsers.css";
import {
  Table,
  Input,
  Row,
  Col,
  Card,
  Tag,
  Space,
  Typography,
  Alert,
  Button,
  Spin,
  Empty,
  Modal,
  Form,
  Input as AntInput,
  Select,
  Pagination
} from "antd";
import {
  SearchOutlined,
  UserOutlined,
  MailOutlined,
  CrownOutlined,
  TeamOutlined,
  ReloadOutlined,
  BlockOutlined,
  CheckCircleOutlined,
  PlusOutlined,
  GiftOutlined,
  SafetyCertificateOutlined,
  CloseOutlined,
  DeleteOutlined
} from "@ant-design/icons";

const { Title, Text } = Typography;
const { Search, TextArea } = AntInput;
const GENERATED_OTPS_STORAGE_KEY = "mealBridge.admin.generatedRegistrationOtps";

const getDisplayName = (user) => {
  const rawName = (user?.name || "").trim();
  if (!rawName || rawName.toLowerCase() === "temp") {
    const emailPrefix = (user?.email || "").split("@")[0] || "User";
    return `Pending (${emailPrefix})`;
  }
  return rawName;
};

const isOtpExpired = (expiresAt) => {
  if (!expiresAt) return true;
  return new Date(expiresAt).getTime() <= Date.now();
};

const toOtpEntryFromUser = (user) => {
  if (!user) return null;
  if (user.registrationOtpSource !== "admin") return null;
  if (!user.adminVisibleRegistrationOtp) return null;
  if (isOtpExpired(user.emailVerificationOtpExpires)) return null;

  return {
    id: `db-${user._id}-${user.emailVerificationOtpLastSentAt || user.updatedAt || Date.now()}`,
    otp: user.adminVisibleRegistrationOtp,
    expiresAt: user.emailVerificationOtpExpires,
    email: user.email,
    generatedAt: user.registrationOtpGeneratedAt || user.emailVerificationOtpLastSentAt || user.createdAt,
  };
};

const mergeOtpEntries = (currentEntries, incomingEntries) => {
  const mergedMap = new Map();
  [...currentEntries, ...incomingEntries].forEach((entry) => {
    if (!entry || isOtpExpired(entry.expiresAt)) return;

    // De-duplicate same OTP record coming from localStorage + DB hydration.
    const dedupeKey = [
      String(entry.email || "").toLowerCase(),
      String(entry.otp || ""),
      new Date(entry.expiresAt).toISOString(),
    ].join("|");

    const safeEntry = {
      ...entry,
      id: entry.id || dedupeKey,
    };

    mergedMap.set(dedupeKey, safeEntry);
  });

  return Array.from(mergedMap.values())
    .sort((a, b) => new Date(b.generatedAt || 0).getTime() - new Date(a.generatedAt || 0).getTime())
    .slice(0, 20);
};

const loadStoredGeneratedOtps = () => {
  try {
    const raw = window.localStorage.getItem(GENERATED_OTPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => entry && !isOtpExpired(entry.expiresAt));
  } catch (error) {
    return [];
  }
};

const Users = () => {
  const [users, setUsers] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [usernameSearch, setUsernameSearch] = useState("");
  const [emailSearch, setEmailSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [blockingId, setBlockingId] = useState(null);
  const [blockModalVisible, setBlockModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [blockReason, setBlockReason] = useState("");
  const [rewardModalVisible, setRewardModalVisible] = useState(false);
  const [rewardPoints, setRewardPoints] = useState("");
  const [rewardReason, setRewardReason] = useState("");
  const [addingPoints, setAddingPoints] = useState(false);
  const [registrationOtpModalVisible, setRegistrationOtpModalVisible] = useState(false);
  const [registrationOtpEmail, setRegistrationOtpEmail] = useState("");
  const [registrationOtpName, setRegistrationOtpName] = useState("");
  const [generatedRegistrationOtps, setGeneratedRegistrationOtps] = useState(loadStoredGeneratedOtps);
  const [generatingRegistrationOtp, setGeneratingRegistrationOtp] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  const [roleFilter, setRoleFilter] = useState("admin");

  const getUsers = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/v1/admin/getAllUsers", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (res.data.success) {
        setUsers(res.data.data);
        setFilteredData(res.data.data);
        const dbBackedOtpEntries = (res.data.data || [])
          .map(toOtpEntryFromUser)
          .filter(Boolean);
        setGeneratedRegistrationOtps((prev) => mergeOtpEntries(prev, dbBackedOtpEntries));
        setPagination(prev => ({
          ...prev,
          total: res.data.data.length
        }));
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getUsers();
  }, []);

  useEffect(() => {
    const pruneExpiredOtps = () => {
      setGeneratedRegistrationOtps((prev) => prev.filter((entry) => !isOtpExpired(entry.expiresAt)));
    };

    pruneExpiredOtps();
    const intervalId = setInterval(pruneExpiredOtps, 10000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        GENERATED_OTPS_STORAGE_KEY,
        JSON.stringify(generatedRegistrationOtps)
      );
    } catch (error) {
      // Ignore storage failures so OTP actions still work.
    }
  }, [generatedRegistrationOtps]);

  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  // Redirect non-admin users away from users admin page
  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSearch = (username = usernameSearch, email = emailSearch) => {
    const filtered = users.filter((user) => {
      const matchesUsername = getDisplayName(user).toLowerCase().includes(username.toLowerCase());
      const matchesEmail = user.email.toLowerCase().includes(email.toLowerCase());
      return matchesUsername && matchesEmail;
    });
    setFilteredData(filtered);
    // Update pagination based on current role filter
    const visibleAfterSearch = filtered.filter(u => {
      if (roleFilter === 'admin') return u.isAdmin;
      if (roleFilter === 'ngo') return u.isNGO;
      return !u.isAdmin && !u.isNGO;
    });
    setPagination(prev => ({
      ...prev,
      current: 1,
      total: visibleAfterSearch.length
    }));
  };

  const handleUsernameSearch = (value) => {
    setUsernameSearch(value);
    handleSearch(value, emailSearch);
  };

  const handleEmailSearch = (value) => {
    setEmailSearch(value);
    handleSearch(usernameSearch, value);
  };

  const handleClearFilters = () => {
    setUsernameSearch("");
    setEmailSearch("");
    setFilteredData(users);
    setRoleFilter("admin");
    // pagination total will update via effect that depends on filteredData and roleFilter
  };

  // Update pagination total whenever the filteredData or roleFilter changes
  useEffect(() => {
    const visible = filteredData.filter(user => {
      if (roleFilter === 'admin') return user.isAdmin;
      if (roleFilter === 'ngo') return user.isNGO;
      // 'user' => regular users (not admin and not NGO)
      return !user.isAdmin && !user.isNGO;
    });

    setPagination(prev => ({
      ...prev,
      current: 1,
      total: visible.length
    }));
  }, [filteredData, roleFilter]);

  const handlePaginationChange = (page, pageSize) => {
    setPagination({
      current: page,
      pageSize: pageSize,
      total: visibleData.length,
    });
  };

  const showBlockModal = (user) => {
    setSelectedUser(user);
    setBlockReason("");
    setBlockModalVisible(true);
  };

  const handleBlockUser = async () => {
    if (!selectedUser) return;

    setBlockingId(selectedUser._id);
    try {
      const res = await axios.put(
        `/api/v1/admin/block-user/${selectedUser._id}`,
        { reason: blockReason || "Violation of terms of service" },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (res.data.success) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user._id === selectedUser._id ? { ...user, isBlocked: true, blockReason: blockReason } : user
          )
        );
        setFilteredData(prevData =>
          prevData.map(user =>
            user._id === selectedUser._id ? { ...user, isBlocked: true, blockReason: blockReason } : user
          )
        );
        setBlockModalVisible(false);
        setSelectedUser(null);
        setBlockReason("");
      }
    } catch (error) {
      console.log("Error blocking user:", error);
    } finally {
      setBlockingId(null);
    }
  };

  const handleUnblockUser = async (userId) => {
    setBlockingId(userId);
    try {
      const res = await axios.put(
        `/api/v1/admin/unblock-user/${userId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (res.data.success) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user._id === userId ? { ...user, isBlocked: false, blockReason: "" } : user
          )
        );
        setFilteredData(prevData =>
          prevData.map(user =>
            user._id === userId ? { ...user, isBlocked: false, blockReason: "" } : user
          )
        );
      }
    } catch (error) {
      console.log("Error unblocking user:", error);
    } finally {
      setBlockingId(null);
    }
  };

  const showRewardModal = (user) => {
    setSelectedUser(user);
    setRewardPoints("");
    setRewardReason("");
    setRewardModalVisible(true);
  };

  const handleAddRewardPoints = async () => {
    if (!selectedUser) return;

    setAddingPoints(true);
    try {
      const res = await axios.put(
        `/api/v1/admin/add-reward-points/${selectedUser._id}`,
        {
          points: parseInt(rewardPoints),
          reason: rewardReason || "Admin reward"
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (res.data.success) {
        // Update local state
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user._id === selectedUser._id
              ? { ...user, rewardPoints: res.data.data.newBalance }
              : user
          )
        );
        setFilteredData(prevData =>
          prevData.map(user =>
            user._id === selectedUser._id
              ? { ...user, rewardPoints: res.data.data.newBalance }
              : user
          )
        );

        setRewardModalVisible(false);
        setSelectedUser(null);
        setRewardPoints("");
        setRewardReason("");

        // Show success message
        Modal.success({
          title: 'Points Added Successfully',
          content: `${res.data.data.pointsAdded} points added to ${res.data.data.name}. New balance: ${res.data.data.newBalance} points.`,
        });
      }
    } catch (error) {
      console.log("Error adding reward points:", error);
      Modal.error({
        title: 'Error Adding Points',
        content: error.response?.data?.message || 'Failed to add reward points',
      });
    } finally {
      setAddingPoints(false);
    }
  };

  const handleGenerateRegistrationOtp = async () => {
    if (!registrationOtpEmail.trim()) {
      Modal.error({ title: 'Email required', content: 'Enter an email address first.' });
      return;
    }

    setGeneratingRegistrationOtp(true);
    try {
      const res = await axios.post(
        "/api/v1/admin/registration-otp/generate",
        {
          email: registrationOtpEmail.trim(),
          name: registrationOtpName.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (res.data.success) {
        setGeneratedRegistrationOtps((prev) => [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            otp: res.data.otp,
            expiresAt: res.data.expiresAt,
            email: res.data.email,
            generatedAt: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 12));

        setUsers(prevUsers => prevUsers.map(user => (
          user.email === res.data.email
            ? {
              ...user,
              registrationOtpSource: 'admin',
              registrationOtpGeneratedAt: new Date(),
            }
            : user
        )));
        setFilteredData(prevData => prevData.map(user => (
          user.email === res.data.email
            ? {
              ...user,
              registrationOtpSource: 'admin',
              registrationOtpGeneratedAt: new Date(),
            }
            : user
        )));
      } else {
        Modal.error({
          title: 'OTP generation failed',
          content: res.data.message || 'Failed to generate OTP',
        });
      }
    } catch (error) {
      Modal.error({
        title: 'OTP generation failed',
        content: error.response?.data?.message || 'Failed to generate OTP',
      });
    } finally {
      setGeneratingRegistrationOtp(false);
    }
  };

  const handleDeleteGeneratedOtp = (entryId) => {
    setGeneratedRegistrationOtps((prev) => prev.filter((entry) => entry.id !== entryId));
  };

  const columns = [
    {
      title: (
        <Space>
          <UserOutlined />
          Name
        </Space>
      ),
      dataIndex: "name",
      key: "name",
      width: 200,
      sorter: (a, b) => getDisplayName(a).localeCompare(getDisplayName(b)),
      render: (name, record) => (
        <Space>
          <Text strong>{getDisplayName(record)}</Text>
          {record.isAdmin && (
            <Tag icon={<CrownOutlined />} color="gold">
              Admin
            </Tag>
          )}
          {record.isBlocked && (
            <Tag color="red">Blocked</Tag>
          )}
        </Space>
      ),
    },
    {
      title: (
        <Space>
          <MailOutlined />
          Email
        </Space>
      ),
      dataIndex: "email",
      key: "email",
      width: 250,
      sorter: (a, b) => a.email.localeCompare(b.email),
      render: (email) => <Text type="secondary">{email}</Text>,
    },
    {
      title: (
        <Space>
          <GiftOutlined />
          Reward Points
        </Space>
      ),
      dataIndex: "rewardPoints",
      key: "rewardPoints",
      width: 120,
      sorter: (a, b) => (a.rewardPoints || 0) - (b.rewardPoints || 0),
      render: (points) => (
        <Tag color="purple" style={{ fontWeight: 'bold' }}>
          {points || 0}
        </Tag>
      ),
    },
    {
      title: (
        <Space>
          <TeamOutlined />
          NGO Status
        </Space>
      ),
      dataIndex: "isNGO",
      key: "isNGO",
      width: 120,
      sorter: (a, b) => a.isNGO - b.isNGO,
      render: (isNGO) => (
        <Tag color={isNGO ? "green" : "default"}>
          {isNGO ? "Yes" : "No"}
        </Tag>
      ),
    },
    {
      title: "Admin Role",
      dataIndex: "isAdmin",
      key: "isAdmin",
      width: 120,
      sorter: (a, b) => a.isAdmin - b.isAdmin,
      render: (isAdmin) => (
        <Tag color={isAdmin ? "red" : "blue"}>
          {isAdmin ? "Admin" : "User"}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "isBlocked",
      key: "status",
      width: 100,
      filters: [
        { text: "Active", value: false },
        { text: "Blocked", value: true },
      ],
      onFilter: (value, record) => record.isBlocked === value,
      render: (isBlocked) => (
        <Tag color={isBlocked ? "red" : "green"}>
          {isBlocked ? "Blocked" : "Active"}
        </Tag>
      ),
    },
    {
      title: "Block Reason",
      dataIndex: "blockReason",
      key: "blockReason",
      width: 200,
      render: (reason) => (
        reason ? <Text type="secondary" style={{ fontSize: '12px' }}>{reason}</Text> : <Text type="secondary">-</Text>
      ),
    },
    {
      title: "Actions",
      dataIndex: "actions",
      key: "actions",
      width: 220,
      fixed: 'right',
      render: (text, record) => (
        <Space>
          {/* Add Reward Points Button (hidden for admins) */}
          {!record.isAdmin && (
            <Button
              type="primary"
              size="small"
              icon={<PlusOutlined />}
              onClick={() => showRewardModal(record)}
              style={{ backgroundColor: '#722ed1', borderColor: '#722ed1' }}
            >
              Add Points
            </Button>
          )}

          {/* Existing block/unblock buttons */}
          {!record.isAdmin ? (
            record.isBlocked ? (
              <Button
                type="primary"
                size="small"
                icon={<CheckCircleOutlined />}
                loading={blockingId === record._id}
                onClick={() => handleUnblockUser(record._id)}
              >
                Unblock
              </Button>
            ) : (
              <Button
                type="primary"
                danger
                size="small"
                icon={<BlockOutlined />}
                loading={blockingId === record._id}
                onClick={() => showBlockModal(record)}
              >
                Block
              </Button>
            )
          ) : (
            <Tag color="gold" style={{ border: 'none', padding: '4px 8px' }}>
              Protected
            </Tag>
          )}
        </Space>
      ),
    },
  ];

  const totalUsers = users.length;
  // Data shown in the table after applying role filter
  const visibleData = filteredData.filter(user => {
    if (roleFilter === 'admin') return user.isAdmin;
    if (roleFilter === 'ngo') return user.isNGO;
    return !user.isAdmin && !user.isNGO;
  });
  const adminUsers = users.filter(user => user.isAdmin).length;
  const ngoUsers = users.filter(user => user.isNGO).length;
  const blockedUsers = users.filter(user => user.isBlocked).length;
  const activeUsers = totalUsers - blockedUsers;
  // const totalRewardPoints = users.reduce((total, user) => total + (user.rewardPoints || 0), 0);

  return (
    <Layout>
      <div className="users-admin-container">
        {/* Header Section */}
        <div className="users-admin-header">
          <Title level={2} className="users-admin-title">
            Users Management
          </Title>
          <Text type="secondary">
            Manage and monitor all system users ({totalUsers} total users)
          </Text>
        </div>

        {/* Statistics Cards */}
        <Row gutter={16} className="users-admin-stats-row">
          <Col xs={24} sm={6}>
            <Card size="small" className="users-admin-stats-card">
              <div className="users-admin-stats-value users-admin-stats-value-total">
                {totalUsers}
              </div>
              <Text type="secondary">Total Users</Text>
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card size="small" className="users-admin-stats-card">
              <div className="users-admin-stats-value users-admin-stats-value-active">
                {activeUsers}
              </div>
              <Text type="secondary">Active Users</Text>
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card size="small" className="users-admin-stats-card">
              <div className="users-admin-stats-value users-admin-stats-value-admin">
                {adminUsers}
              </div>
              <Text type="secondary">Admins</Text>
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card size="small" className="users-admin-stats-card">
              <div className="users-admin-stats-value users-admin-stats-value-ngo">
                {ngoUsers}
              </div>
              <Text type="secondary">Total NGOs</Text>
            </Card>
          </Col>
        </Row>

        {/* Search Section */}
        <Card
          title={
            <Space>
              <SearchOutlined />
              Search & Filter Users
            </Space>
          }
          className="users-admin-search-card"
          extra={
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={getUsers}
                loading={loading}
                size="small"
              >
                Refresh
              </Button>
              <Text
                onClick={handleClearFilters}
                className="users-admin-clear-filters"
              >
                Clear Filters
              </Text>
            </Space>
          }
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Search
                placeholder="Search by username..."
                prefix={<UserOutlined />}
                value={usernameSearch}
                onChange={(e) => handleUsernameSearch(e.target.value)}
                onSearch={handleUsernameSearch}
                style={{ width: "100%" }}
                allowClear
              />
            </Col>
            <Col xs={24} md={12}>
              <Search
                placeholder="Search by email..."
                prefix={<MailOutlined />}
                value={emailSearch}
                onChange={(e) => handleEmailSearch(e.target.value)}
                onSearch={handleEmailSearch}
                style={{ width: "100%" }}
                allowClear
              />
            </Col>
          </Row>
        </Card>

        {/* Users Table Card */}
        <Card>
          <Alert
            message="Administrator Note"
            description="Admin users are protected and cannot be blocked. The block action is only available for regular users."
            type="info"
            showIcon
            className="mb-3"
          />
          {/* Role filter - default is admin */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <Space>
              <Text strong>Show:</Text>
              <Select
                value={roleFilter}
                onChange={(value) => setRoleFilter(value)}
                style={{ width: 160 }}
                options={[
                  { label: 'Admin', value: 'admin' },
                  { label: 'NGO', value: 'ngo' },
                  { label: 'User', value: 'user' },
                ]}
              />
            </Space>
          </div>

          {loading ? (
            <div className="users-admin-loading">
              <Spin size="large" />
              <div style={{ marginTop: "16px" }}>Loading users...</div>
            </div>
          ) : filteredData.length > 0 ? (
            <div className="users-admin-table-wrapper">
              <Table
                columns={columns}
                dataSource={
                  // apply role filter to filteredData for display
                  visibleData
                    .slice(
                      (pagination.current - 1) * pagination.pageSize,
                      pagination.current * pagination.pageSize
                    )
                    .map(user => ({
                      ...user,
                      key: user._id
                    }))
                }
                pagination={false}
                scroll={{
                  x: 1200,
                  y: 300,
                }}
                className="users-admin-table"
                size="middle"
                bordered={true}
              />

              <div className="users-admin-pagination-wrapper">
                <Pagination
                  current={pagination.current}
                  pageSize={pagination.pageSize}
                  total={pagination.total}
                  onChange={handlePaginationChange}
                  showSizeChanger={true}
                  showQuickJumper={false}
                  showTotal={(total, range) =>
                    `${range[0]}-${range[1]} of ${total} users`
                  }
                />
              </div>
            </div>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div>
                  <div className="users-admin-empty-title">
                    No users found
                  </div>
                  <div className="users-admin-empty-desc">
                    {usernameSearch || emailSearch
                      ? "No users match your search criteria."
                      : "No users available."
                    }
                  </div>
                  <Button
                    type="primary"
                    onClick={handleClearFilters}
                  >
                    {usernameSearch || emailSearch ? "Clear Search" : "Refresh"}
                  </Button>
                </div>
              }
            />
          )}
        </Card>

        {/* Block User Modal */}
        <Modal
          title={
            <Space>
              <BlockOutlined />
              Block User
            </Space>
          }
          open={blockModalVisible}
          onOk={handleBlockUser}
          onCancel={() => {
            setBlockModalVisible(false);
            setSelectedUser(null);
            setBlockReason("");
          }}
          okText="Block User"
          okType="danger"
          confirmLoading={blockingId === selectedUser?._id}
        >
          {selectedUser && (
            <div>
              <p>Are you sure you want to block the following user?</p>
              <p><strong>Name:</strong> {getDisplayName(selectedUser)}</p>
              <p><strong>Email:</strong> {selectedUser.email}</p>

              <Form layout="vertical" style={{ marginTop: '16px' }}>
                <Form.Item label="Block Reason (Optional)">
                  <TextArea
                    rows={3}
                    placeholder="Enter reason for blocking this user..."
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    maxLength={500}
                    showCount
                  />
                </Form.Item>
              </Form>

              <Alert
                message="Blocking Consequences"
                description="Blocked users will be redirected to a blocked page and cannot access any features except logout and about page."
                type="warning"
                showIcon
              />
            </div>
          )}
        </Modal>

        {/* Add Reward Points Modal */}
        <Modal
          title={
            <Space>
              <GiftOutlined />
              Add Reward Points
            </Space>
          }
          open={rewardModalVisible}
          onOk={handleAddRewardPoints}
          onCancel={() => {
            setRewardModalVisible(false);
            setSelectedUser(null);
            setRewardPoints("");
            setRewardReason("");
          }}
          okText="Add Points"
          okType="primary"
          confirmLoading={addingPoints}
          okButtonProps={{
            disabled: !rewardPoints || parseInt(rewardPoints) <= 0 || parseInt(rewardPoints) > 100
          }}
        >
          {selectedUser && (
            <div>
              <p>Add reward points to the following user:</p>
              <p><strong>Name:</strong> {getDisplayName(selectedUser)}</p>
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Current Points:</strong> {selectedUser.rewardPoints || 0}</p>

              <Form layout="vertical" style={{ marginTop: '16px' }}>
                <Form.Item
                  label="Points to Add (Max 100 per month)"
                  required
                  help="Maximum 100 points can be added per user per month"
                >
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    placeholder="Enter points to add..."
                    value={rewardPoints}
                    onChange={(e) => setRewardPoints(e.target.value)}
                    prefix={<GiftOutlined />}
                  />
                </Form.Item>

                <Form.Item label="Reason (Optional)">
                  <TextArea
                    rows={3}
                    placeholder="Enter reason for adding points..."
                    value={rewardReason}
                    onChange={(e) => setRewardReason(e.target.value)}
                    maxLength={500}
                    showCount
                  />
                </Form.Item>
              </Form>

              <Alert
                message="Monthly Limit"
                description="Each user can receive maximum 100 reward points per month from admin. This limit resets at the beginning of each month."
                type="info"
                showIcon
              />
            </div>
          )}
        </Modal>

        <button
          type="button"
          className="users-admin-otp-fab"
          onClick={() => setRegistrationOtpModalVisible(prev => !prev)}
          aria-label="Generate Registration OTP"
          title="Generate Registration OTP"
        >
          <SafetyCertificateOutlined />
        </button>

        {registrationOtpModalVisible && (
          <div className="users-admin-otp-mini-card">
            <div className="users-admin-otp-mini-header">
              <Space>
                <SafetyCertificateOutlined />
                <strong>Generate Registration OTP</strong>
              </Space>
              <button
                type="button"
                className="users-admin-otp-mini-close"
                onClick={() => setRegistrationOtpModalVisible(false)}
                aria-label="Close OTP panel"
              >
                <CloseOutlined />
              </button>
            </div>

            <p className="users-admin-otp-mini-text">Generate OTP for a user who cannot receive email.</p>

            <Form layout="vertical" size="small">
              <Form.Item label="Email Address" required>
                <Input
                  type="email"
                  placeholder="Enter user email..."
                  value={registrationOtpEmail}
                  onChange={(e) => setRegistrationOtpEmail(e.target.value)}
                  prefix={<MailOutlined />}
                />
              </Form.Item>

              <Form.Item label="Name (Optional)">
                <Input
                  placeholder="Enter user name..."
                  value={registrationOtpName}
                  onChange={(e) => setRegistrationOtpName(e.target.value)}
                  prefix={<UserOutlined />}
                />
              </Form.Item>

              <Button
                type="primary"
                block
                onClick={handleGenerateRegistrationOtp}
                loading={generatingRegistrationOtp}
                disabled={!registrationOtpEmail.trim()}
              >
                Generate OTP
              </Button>
            </Form>

            {generatedRegistrationOtps.length > 0 && (
              <div className="users-admin-otp-history">
                <div className="users-admin-otp-history-header">
                  <Text strong>Recent OTPs</Text>
                  <Button
                    type="link"
                    size="small"
                    className="users-admin-otp-history-clear"
                    onClick={() => setGeneratedRegistrationOtps([])}
                  >
                    Clear
                  </Button>
                </div>

                {generatedRegistrationOtps.map((entry) => (
                  <Alert
                    key={entry.id}
                    message={entry.email}
                    description={
                      <div>
                        <div className="users-admin-otp-entry-header">
                          <div className="users-admin-otp-mini-code">{entry.otp}</div>
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            className="users-admin-otp-entry-delete"
                            onClick={() => handleDeleteGeneratedOtp(entry.id)}
                          />
                        </div>
                        <div><strong>Generated:</strong> {new Date(entry.generatedAt).toLocaleString()}</div>
                        <div><strong>Expires:</strong> {new Date(entry.expiresAt).toLocaleString()}</div>
                      </div>
                    }
                    type="success"
                    showIcon
                    style={{ marginTop: 10 }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Users;