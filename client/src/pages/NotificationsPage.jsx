import React, { useState, useEffect, useMemo } from 'react';
import { 
  Card, Table, Button, Space, Typography, Tag, Badge, Empty, Spin, 
  Modal, Dropdown, message, Popconfirm, Divider, Tooltip, Alert,
  Pagination, Row, Col, Input
} from 'antd';
import { 
  BellOutlined, CheckCircleOutlined, CloseCircleOutlined, InfoCircleOutlined,
  CheckOutlined, DeleteOutlined, MoreOutlined, ExclamationCircleOutlined,
  EyeOutlined, EyeInvisibleOutlined, FilterOutlined,
  SearchOutlined, ClockCircleOutlined, UserOutlined
} from '@ant-design/icons';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { updateNotifications } from '../redux/features/userSlice';
import Layout from '../components/Layout';
import '../styles/NotificationsPage.css';

const { Title, Text } = Typography;
const { Search } = Input;
const { confirm } = Modal;

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({
    markAllRead: false,
    markAsRead: null,
    markAsUnread: null,
    deleteSingle: null,
    deleteAll: false,
    deleteRead: false
  });

  const [filter, setFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/v1/user/notifications", {
        headers: { Authorization: "Bearer " + token }
      });
      if (res.data.success) {
        const notificationData = res.data.data || [];
        setNotifications(notificationData);
        // Update Redux store to refresh Layout unread count
        dispatch(updateNotifications(notificationData));
      } else {
        message.error(res.data.message || 'Failed to fetch notifications');
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
      message.error(error.response?.data?.message || 'Error loading notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId, shouldNavigate = false) => {
    setActionLoading(prev => ({ ...prev, markAsRead: notificationId }));
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(`/api/v1/user/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: "Bearer " + token }
      });
      
      if (res.data.success) {
        const updatedNotifications = notifications.map(n =>
          n._id === notificationId ? { ...n, read: true } : n
        );
        setNotifications(updatedNotifications);
        // Update Redux store to refresh Layout unread count
        dispatch(updateNotifications(updatedNotifications));
        message.success('Notification marked as read');
        
        if (shouldNavigate) {
          const notification = notifications.find(n => n._id === notificationId);
          if (notification?.onClickPath) {
            navigate(notification.onClickPath);
          }
        }
      } else {
        message.error(res.data.message || 'Failed to mark as read');
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      message.error(error.response?.data?.message || 'Failed to mark as read');
    } finally {
      setActionLoading(prev => ({ ...prev, markAsRead: null }));
    }
  };

  const markAsUnread = async (notificationId) => {
    setActionLoading(prev => ({ ...prev, markAsUnread: notificationId }));
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(`/api/v1/user/notifications/${notificationId}/unread`, {}, {
        headers: { Authorization: "Bearer " + token }
      });
      
      if (res.data.success) {
        const updatedNotifications = notifications.map(n =>
          n._id === notificationId ? { ...n, read: false } : n
        );
        setNotifications(updatedNotifications);
        // Update Redux store to refresh Layout unread count
        dispatch(updateNotifications(updatedNotifications));
        message.success('Notification marked as unread');
      } else {
        message.error(res.data.message || 'Failed to mark as unread');
      }
    } catch (error) {
      console.error("Error marking notification as unread:", error);
      message.error(error.response?.data?.message || 'Failed to mark as unread');
    } finally {
      setActionLoading(prev => ({ ...prev, markAsUnread: null }));
    }
  };

  const markAllAsRead = async () => {
    setActionLoading(prev => ({ ...prev, markAllRead: true }));
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put('/api/v1/user/notifications/mark-all-read', {}, {
        headers: { Authorization: "Bearer " + token }
      });
      
      if (res.data.success) {
        const updatedNotifications = notifications.map(n => ({ ...n, read: true }));
        setNotifications(updatedNotifications);
        // Update Redux store to refresh Layout unread count
        dispatch(updateNotifications(updatedNotifications));
        message.success('All notifications marked as read');
      } else {
        message.error(res.data.message || 'Failed to mark all as read');
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
      message.error(error.response?.data?.message || 'Failed to mark all as read');
    } finally {
      setActionLoading(prev => ({ ...prev, markAllRead: false }));
    }
  };

  const deleteNotification = async (notificationId) => {
    setActionLoading(prev => ({ ...prev, deleteSingle: notificationId }));
    try {
      const token = localStorage.getItem("token");
      const res = await axios.delete(`/api/v1/user/notifications/${notificationId}`, {
        headers: { Authorization: "Bearer " + token }
      });
      
      if (res.data.success) {
        const updatedNotifications = notifications.filter(n => n._id !== notificationId);
        setNotifications(updatedNotifications);
        // Update Redux store to refresh Layout unread count
        dispatch(updateNotifications(updatedNotifications));
        message.success('Notification deleted');
      } else {
        message.error(res.data.message || 'Failed to delete notification');
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
      message.error(error.response?.data?.message || 'Failed to delete notification');
    } finally {
      setActionLoading(prev => ({ ...prev, deleteSingle: null }));
    }
  };

  const deleteAllNotifications = async () => {
    confirm({
      title: 'Delete all notifications?',
      icon: <ExclamationCircleOutlined />,
      content: 'This will permanently delete all your notifications. This action cannot be undone.',
      okText: 'Delete All',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        setActionLoading(prev => ({ ...prev, deleteAll: true }));
        try {
          const token = localStorage.getItem('token');
          
          if (notifications.length === 0) {
            message.info('No notifications to delete');
            return;
          }

          const res = await axios.delete('/api/v1/user/notifications/delete-all', {
            headers: { Authorization: 'Bearer ' + token }
          });

          if (res.data.success) {
            setNotifications([]);
            // Update Redux store to refresh Layout unread count
            dispatch(updateNotifications([]));
            message.success(res.data.message || 'All notifications deleted successfully');
          } else {
            message.error(res.data.message || 'Failed to delete all notifications');
          }
        } catch (error) {
          console.error('Error deleting all notifications:', error);
          message.error(error.response?.data?.message || 'Failed to delete all notifications');
        } finally {
          setActionLoading(prev => ({ ...prev, deleteAll: false }));
        }
      }
    });
  };

  const deleteReadNotifications = async () => {
    confirm({
      title: 'Delete read notifications?',
      icon: <ExclamationCircleOutlined />,
      content: 'This will permanently delete all notifications that are already marked as read.',
      okText: 'Delete Read',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        setActionLoading(prev => ({ ...prev, deleteRead: true }));
        try {
          const token = localStorage.getItem('token');
          const readIds = notifications.filter(n => n.read).map(n => n._id);
          if (readIds.length === 0) {
            message.info('No read notifications to delete');
            return;
          }

          const promises = readIds.map(id => axios.delete(`/api/v1/user/notifications/${id}`, {
            headers: { Authorization: 'Bearer ' + token }
          }).then(r => ({ id, success: r.data?.success }))
            .catch(err => ({ id, success: false })));

          const results = await Promise.all(promises);
          const succeeded = results.filter(r => r.success).map(r => r.id);

          const updatedNotifications = notifications.filter(n => !succeeded.includes(n._id));
          setNotifications(updatedNotifications);
          // Update Redux store to refresh Layout unread count
          dispatch(updateNotifications(updatedNotifications));
          message.success(`${succeeded.length} read notification(s) deleted`);
        } catch (error) {
          console.error('Error deleting read notifications:', error);
          message.error('Failed to delete read notifications');
        } finally {
          setActionLoading(prev => ({ ...prev, deleteRead: false }));
        }
      }
    });
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      if (filter === 'unread' && notification.read) return false;
      if (filter === 'read' && !notification.read) return false;
      
      if (searchText) {
        const searchLower = searchText.toLowerCase();
        return (
          notification.message?.toLowerCase().includes(searchLower) ||
          notification.type?.toLowerCase().includes(searchLower) ||
          notification.data?.rejectionReason?.toLowerCase().includes(searchLower)
        );
      }
      
      return true;
    });
  }, [notifications, filter, searchText]);

  const paginatedNotifications = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return {
      data: filteredNotifications.slice(startIndex, endIndex),
      startIndex: startIndex + 1,
      endIndex: Math.min(endIndex, filteredNotifications.length),
      total: filteredNotifications.length
    };
  }, [filteredNotifications, currentPage, pageSize]);

  const getNotificationIcon = (type) => {
    const iconProps = { style: { fontSize: '16px' } };
    switch (type) {
      case 'success': return <CheckCircleOutlined {...iconProps} style={{ color: '#52c41a' }} />;
      case 'error': return <CloseCircleOutlined {...iconProps} style={{ color: '#ff4d4f' }} />;
      case 'warning': return <ExclamationCircleOutlined {...iconProps} style={{ color: '#faad14' }} />;
      case 'new-ngo-application': return <UserOutlined {...iconProps} style={{ color: '#722ed1' }} />;
      default: return <InfoCircleOutlined {...iconProps} style={{ color: '#1890ff' }} />;
    }
  };

  const getNotificationTypeTag = (type) => {
    switch (type) {
      case 'success': return <Tag color="green">Success</Tag>;
      case 'error': return <Tag color="red">Error</Tag>;
      case 'warning': return <Tag color="orange">Warning</Tag>;
      case 'new-ngo-application': return <Tag color="purple">NGO Application</Tag>;
      default: return <Tag color="blue">Info</Tag>;
    }
  };

  const getStatusTag = (read) => {
    return read ? 
      <Tag color="default" icon={<EyeOutlined />}>Read</Tag> : 
      <Tag color="blue" icon={<EyeInvisibleOutlined />}>Unread</Tag>;
  };

  const columns = [
    {
      title: 'Status',
      dataIndex: 'read',
      key: 'status',
      width: 100,
      render: (read, record) => (
        <Space>
          {getStatusTag(read)}
          {!read && <Badge dot size="small" style={{ backgroundColor: '#1890ff' }} />}
        </Space>
      ),
      sorter: (a, b) => a.read - b.read,
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type) => getNotificationTypeTag(type),
      sorter: (a, b) => a.type?.localeCompare(b.type),
    },
    {
      title: 'Message',
      dataIndex: 'message',
      key: 'message',
      render: (message, record) => (
        <div>
          <div 
            style={{ 
              fontWeight: record.read ? 'normal' : '600',
              color: record.read ? '#666' : '#000',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px'
            }}
          >
            {getNotificationIcon(record.type)}
            <span>{message}</span>
          </div>
          {record.data?.rejectionReason && (
            <div style={{ marginTop: 4, marginLeft: '24px' }}>
              <Text type="secondary" style={{ fontSize: '12px' }}>
                <ExclamationCircleOutlined style={{ marginRight: 4 }} />
                Reason: {record.data.rejectionReason}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: 180,
      render: (date) => (
        <Space>
          <ClockCircleOutlined />
          <Text type="secondary">
            {new Date(date).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Text>
        </Space>
      ),
      sorter: (a, b) => new Date(a.date) - new Date(b.date),
      defaultSortOrder: 'descend',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Space>
          <Tooltip title={record.read ? "Mark as unread" : "Mark as read"}>
            <Button
              type="text"
              icon={record.read ? <EyeInvisibleOutlined /> : <EyeOutlined />}
              onClick={() => record.read ? markAsUnread(record._id) : markAsRead(record._id, false)}
              loading={actionLoading.markAsRead === record._id || actionLoading.markAsUnread === record._id}
              size="small"
            />
          </Tooltip>
          
          {record.onClickPath && (
            <Tooltip title="View Details">
              <Button
                type="text"
                icon={<UserOutlined />}
                onClick={() => {
                  if (!record.read) {
                    markAsRead(record._id, true);
                  } else {
                    navigate(record.onClickPath);
                  }
                }}
                size="small"
              />
            </Tooltip>
          )}
          
          <Tooltip title="Delete">
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => deleteNotification(record._id)}
              loading={actionLoading.deleteSingle === record._id}
              size="small"
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const unreadCount = notifications.filter(n => !n.read).length;
  const readCount = notifications.filter(n => n.read).length;

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchText]);

  useEffect(() => { 
    fetchNotifications(); 
  }, []);

  return (
    <Layout>
      <div className="notifications-container">
        <Row justify="center">
          <Col xs={24} sm={22} md={20} lg={18} xl={16}>
            <Card 
              className="notifications-card"
            >
              {/* Header Section */}
              <div className="notifications-header">
                <div className="header-left">
                  <BellOutlined className="bell-icon" />
                  <Title level={2} className="notifications-title">Notifications</Title>
                  <Badge className="badge-danger" count={unreadCount} showZero={false} />
                </div>
                  
                <div className="header-actions">
                  <Space wrap>
                      {/* Filter Buttons */}
                      <Button.Group>
                        <Tooltip title="All Notifications">
                          <Button 
                            type={filter === 'all' ? 'primary' : 'default'}
                            onClick={() => setFilter('all')}
                            icon={<FilterOutlined />}
                          >
                            All ({notifications.length})
                          </Button>
                        </Tooltip>
                        <Tooltip title="Unread Only">
                          <Button 
                            type={filter === 'unread' ? 'primary' : 'default'}
                            onClick={() => setFilter('unread')}
                          >
                            Unread ({unreadCount})
                          </Button>
                        </Tooltip>
                        <Tooltip title="Read Only">
                          <Button 
                            type={filter === 'read' ? 'primary' : 'default'}
                            onClick={() => setFilter('read')}
                          >
                            Read ({readCount})
                          </Button>
                        </Tooltip>
                      </Button.Group>

                      {/* Bulk Actions */}
                      {unreadCount > 0 && (
                        <Tooltip title="Mark all as read">
                          <Button 
                            type="primary"
                            ghost
                            icon={<CheckCircleOutlined />}
                            onClick={markAllAsRead}
                            loading={actionLoading.markAllRead}
                          >
                            Mark All Read
                          </Button>
                        </Tooltip>
                      )}

                      {/* New bulk delete actions */}
                      {notifications.length > 0 && (
                        <Tooltip title="Delete all notifications">
                          <Button
                            type="default"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={deleteAllNotifications}
                            loading={actionLoading.deleteAll}
                          >
                            Clear All
                          </Button>
                        </Tooltip>
                      )}

                      {readCount > 0 && (
                        <Tooltip title="Delete read notifications only">
                          <Button
                            type="default"
                            danger
                            ghost
                            icon={<DeleteOutlined />}
                            onClick={deleteReadNotifications}
                            loading={actionLoading.deleteRead}
                          >
                            Delete Read
                          </Button>
                        </Tooltip>
                      )}

                      {/* debug buttons removed */}
                  </Space>
                </div>

                <div className="search-bar">
                  <Search
                    placeholder="Search notifications..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className="search-input"
                    allowClear
                  />
                </div>

                {notifications.length > 0 && (
                  <div className="stats-container">
                    <Row justify="space-between" align="middle">
                      <Col>
                        <Text type="secondary">
                          Showing {paginatedNotifications.startIndex}-{paginatedNotifications.endIndex} of {paginatedNotifications.total} notifications
                          {filter === 'all' && ` (${unreadCount} unread)`}
                          {filter === 'unread' && ' (unread only)'}
                          {filter === 'read' && ' (read only)'}
                        </Text>
                      </Col>
                      <Col>
                        <Text type="secondary">
                          Page {currentPage} of {Math.ceil(paginatedNotifications.total / pageSize)}
                        </Text>
                      </Col>
                    </Row>
                  </div>
                )}
              </div>

              <Divider className="card-divider" />

              <div className="card-body">
                {loading ? (
                  <div className="loading-container-large">
                    <Spin size="large" />
                    <div style={{ marginTop: 16 }}>Loading your notifications...</div>
                  </div>
                ) : paginatedNotifications.data.length > 0 ? (
                  <div className="table-wrapper">
                    <Table
                      className="notifications-table"
                      columns={columns}
                      dataSource={paginatedNotifications.data.map(notification => ({
                        ...notification,
                        key: notification._id
                      }))}
                      pagination={false}
                      scroll={{ x: 800, y: 400 }}
                      size="middle"
                      bordered={true}
                    />

                    <div className="pagination-wrapper">
                      <Pagination
                        current={currentPage}
                        pageSize={pageSize}
                        total={paginatedNotifications.total}
                        onChange={(page, size) => {
                          setCurrentPage(page);
                          setPageSize(size);
                        }}
                        showSizeChanger
                        showQuickJumper
                        showTotal={(total, range) =>
                          `${range[0]}-${range[1]} of ${total} notifications`
                        }
                        pageSizeOptions={['5', '10', '20', '50']}
                      />
                    </div>
                  </div>
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={
                      <div>
                        <div className="empty-title">
                          {searchText || filter !== 'all' 
                            ? "No notifications match your criteria" 
                            : "You don't have any notifications yet"
                          }
                        </div>
                        <div className="empty-desc">
                          {searchText && "Try adjusting your search terms."}
                          {filter !== 'all' && "Try switching to a different filter."}
                          {!searchText && filter === 'all' && "Your notifications will appear here."}
                        </div>
                        <Space>
                          <Button type="primary" onClick={fetchNotifications}>
                            Refresh
                          </Button>
                          {(searchText || filter !== 'all') && (
                            <Button onClick={() => {
                              setSearchText('');
                              setFilter('all');
                            }}>
                              Clear Filters
                            </Button>
                          )}
                        </Space>
                      </div>
                    }
                  />
                )}
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    </Layout>
  );
};

export default NotificationsPage;