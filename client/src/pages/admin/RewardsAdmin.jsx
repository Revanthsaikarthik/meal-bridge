import { useEffect, useState } from 'react';
import '../../styles/RewardsAdmin.css';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  Card, 
  Input, 
  InputNumber, 
  Button, 
  Upload, 
  message, 
  List, 
  Popconfirm, 
  Modal, 
  Form,
  Select,
  Statistic,
  Row,
  Col,
  Table,
  Tag,
  Space,
  Tooltip,
  Divider,
  Switch,
  Steps,
  Descriptions,
  Alert
} from 'antd';
import { 
  UploadOutlined, 
  DeleteOutlined, 
  EditOutlined,
  PlusOutlined,
  GiftOutlined,
  FireOutlined,
  CrownOutlined,
  SearchOutlined,
  FilterOutlined,
  CheckCircleOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import axios from 'axios';
import Layout from '../../components/Layout';

const { Search } = Input;
const { Option } = Select;
const { TextArea } = Input;
const { Step } = Steps;

const RewardsAdmin = () => {
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [coin, setCoin] = useState(100);
  const [quantity, setQuantity] = useState(null);
  const [category, setCategory] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  
  const [fileList, setFileList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editFileList, setEditFileList] = useState([]);
  const [editLoading, setEditLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const [statsModalVisible, setStatsModalVisible] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [createModalVisible, setCreateModalVisible] = useState(false);

  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  const rewardCategories = [
    'Food & Dining',
    'Shopping',
    'Electronics',
    'Fashion',
    'Entertainment',
    'Travel',
    'Health & Beauty',
    'Grocery',
    'Other'
  ];

  useEffect(() => {
    fetchItems();
  }, []);

  // Redirect non-admin users away from rewards admin
  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB');
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const fetchItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.get('/api/v1/rewards/admin/list', { 
        headers: { Authorization: 'Bearer ' + token } 
      });
      if (data.success) setItems(data.data || []);
    } catch (err) {
      console.error(err);
      message.error('Failed to load catalog items');
    }
  };



  const fetchRedeemedRewards = async (filters = {}) => {
    // Admin redeemed endpoint not implemented on server — no-op
    return;
  };

  const handleUploadChange = ({ fileList: fl }) => setFileList(fl.slice(-1));
  const handleEditUploadChange = ({ fileList: fl }) => setEditFileList(fl.slice(-1));

  const validateForm = () => {
    if (!company.trim()) {
      message.warning('Company name is required');
      return false;
    }
    if (!description.trim()) {
      message.warning('Short description is required');
      return false;
    }
    if (!coin || coin < 1) {
      message.warning('Points must be at least 1');
      return false;
    }
    if (quantity !== null && quantity < 0) {
      message.warning('Quantity cannot be negative');
      return false;
    }
    if (!category) {
      message.warning('Please select a category');
      return false;
    }
    return true;
  };

  const handleCreate = async () => {
    if (!validateForm()) return;
    
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const form = new FormData();
      form.append('company', company.trim());
      form.append('description', description.trim());
      form.append('coin', coin);
      form.append('category', category);
      form.append('isActive', isActive);
      form.append('isFeatured', isFeatured);
      
      if (quantity !== null && quantity !== undefined && quantity !== '') {
        form.append('quantity', quantity);
      }
      if (fileList[0]?.originFileObj) {
        form.append('image', fileList[0].originFileObj);
      }

      const { data } = await axios.post('/api/v1/rewards/admin/create', form, {
        headers: { 
          Authorization: 'Bearer ' + token, 
          'Content-Type': 'multipart/form-data' 
        }
      });
      
      if (data.success) {
        message.success('🎉 Reward item created successfully!');
        resetForm();
        fetchItems();
        setCurrentStep(0);
        setCreateModalVisible(false);
      } else {
        message.error(data.message || 'Create failed');
      }
    } catch (err) {
      console.error(err);
      message.error('Create request failed');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCompany('');
    setDescription('');
    setCoin(100);
    setQuantity(null);
    setCategory('');
    setIsActive(true);
    setIsFeatured(false);
    setFileList([]);
    setCurrentStep(0);
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    editForm.setFieldsValue({
      company: item.company,
      description: item.description,
      category: item.category || '',
      coin: item.coin,
      quantity: item.quantity
    });
    setEditFileList(item.url ? [{
      uid: '-1',
      name: 'current-image',
      status: 'done',
      url: item.url
    }] : []);
    setEditModalVisible(true);
  };

  const handleEditSubmit = async (values) => {
    try {
      setEditLoading(true);
      const token = localStorage.getItem('token');
      const form = new FormData();
      form.append('company', values.company);
      form.append('description', values.description);
  if (values.category) form.append('category', values.category);
      form.append('coin', values.coin);
      if (values.quantity !== undefined && values.quantity !== null && values.quantity !== '') {
        form.append('quantity', values.quantity);
      }
      if (editFileList[0]?.originFileObj) {
        form.append('image', editFileList[0].originFileObj);
      }

      const { data } = await axios.put(`/api/v1/rewards/admin/update/${editingItem.id}`, form, {
        headers: { 
          Authorization: 'Bearer ' + token, 
          'Content-Type': 'multipart/form-data' 
        }
      });
      
      if (data.success) {
        message.success('Reward item updated successfully!');
        setEditModalVisible(false);
        setEditingItem(null);
        setEditFileList([]);
        editForm.resetFields();
        fetchItems();
      } else {
        message.error(data.message || 'Update failed');
      }
    } catch (err) {
      console.error(err);
      message.error('Update request failed');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const { data } = await axios.delete(`/api/v1/rewards/admin/delete/${id}`, { 
        headers: { Authorization: 'Bearer ' + token } 
      });
      if (data.success) {
        message.success('Reward item deleted successfully');
        fetchItems();
      } else {
        message.error(data.message || 'Delete failed');
      }
    } catch (err) {
      console.error(err);
      message.error('Delete request failed');
    }
  };

  const getRarityTag = (points) => {
    if (points >= 500) return { color: 'gold', text: 'Premium' };
    return null;
  };

  const getStockStatus = (quantity) => {
    if (quantity === null || quantity === undefined) return { status: 'unlimited', text: 'Unlimited', color: 'green' };
    if (quantity === 0) return { status: 'out-of-stock', text: 'Out of Stock', color: 'red' };
    if (quantity <= 5) return { status: 'low-stock', text: 'Low Stock', color: 'orange' };
    return { status: 'in-stock', text: 'In Stock', color: 'green' };
  };

  const getRarityLevel = (points) => {
    if (points >= 500) return { level: 3, label: 'Premium', color: 'gold' };
    return null;
  };

  const PreviewReward = () => (
    <Card 
      title="🎁 Reward Preview" 
      className="rewards-admin-preview-card"
      extra={
        <Button 
          icon={<EyeInvisibleOutlined />}
          onClick={() => setPreviewVisible(false)}
        >
          Close Preview
        </Button>
      }
    >
      <div className="rewards-admin-preview-wrapper">
        <div className="rewards-admin-preview-image-wrapper">
          {fileList[0]?.originFileObj ? (
            <img 
              src={URL.createObjectURL(fileList[0].originFileObj)} 
              alt="Preview" 
              className="rewards-admin-preview-image"
            />
          ) : (
            <div className="rewards-admin-preview-image rewards-admin-preview-image-empty">
              <GiftOutlined className="rewards-admin-preview-icon" />
            </div>
          )}
        </div>

        <Descriptions column={1} bordered size="small">
          {(() => {
            const rarityLevel = getRarityLevel(coin);
            const stock = getStockStatus(quantity);
            return (
              <>
                <Descriptions.Item label="Company">
                  <strong>{company || 'N/A'}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Description">
                  {description || 'N/A'}
                </Descriptions.Item>
                <Descriptions.Item label="Category">
                  <Tag color="blue">{category || 'N/A'}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Points Required">
                  <Tag color="green">
                    <GiftOutlined /> {coin || 0} points
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Rarity">
                  {rarityLevel ? (
                    <Tag color={rarityLevel.color}>{rarityLevel.label}</Tag>
                  ) : (
                    <Tag>Standard</Tag>
                  )}
                </Descriptions.Item>
                <Descriptions.Item label="Stock">
                  <Tag color={stock.color}>{stock.text}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Status">
                  <Tag color={isActive ? 'green' : 'red'}>
                    {isActive ? 'Active' : 'Inactive'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Featured">
                  <Tag color={isFeatured ? 'gold' : 'default'}>
                    {isFeatured ? 'Yes' : 'No'}
                  </Tag>
                </Descriptions.Item>
              </>
            );
          })()}
        </Descriptions>

        {/* Detailed description and redemption instructions removed per requirements */}
      </div>
    </Card>
  );

  const steps = [
    {
      title: 'Basic Info',
      content: (
        <div className="rewards-admin-step-content">
          <Alert
            message="Basic Information"
            description="Fill in the essential details about the reward."
            type="info"
            showIcon
            className="rewards-admin-step-alert"
          />
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Company Name" required>
                <Input
                  placeholder="Enter company name"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  maxLength={50}
                  showCount
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Category" required>
                <Select
                  placeholder="Select category"
                  value={category}
                  onChange={setCategory}
                  className="rewards-admin-step-select"
                >
                  {rewardCategories.map(cat => (
                    <Option key={cat} value={cat}>{cat}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Short Description" required>
            <Input
              placeholder="Brief description (shown in cards)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={100}
              showCount
            />
          </Form.Item>
        </div>
      ),
    },
    {
      title: 'Pricing & Stock',
      content: (
        <div className="rewards-admin-step-content">
          <Alert
            message="Pricing & Availability"
            description="Set the cost and availability of the reward."
            type="info"
            showIcon
            className="rewards-admin-step-alert"
          />
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Points Required" required>
                <InputNumber
                  min={1}
                  max={1000}
                  value={coin}
                  onChange={setCoin}
                  className="rewards-admin-step-input"
                  addonAfter="points"
                />
              </Form.Item>
              <div className="rewards-admin-step-rarity">
                  {getRarityLevel(coin) ? (
                    <Tag color={getRarityLevel(coin).color}>
                      {getRarityLevel(coin).label} Reward
                    </Tag>
                  ) : (
                    <Tag>Standard Reward</Tag>
                  )}
                <span className="rewards-admin-step-rarity-tier">
                  {coin >= 500 ? 'Premium' : ' '} tier
                </span>
              </div>
            </Col>
            <Col span={12}>
              <Form.Item label="Quantity Available">
                <InputNumber
                  min={0}
                  placeholder="Leave empty for unlimited"
                  value={quantity}
                  onChange={setQuantity}
                  className="rewards-admin-step-input"
                />
              </Form.Item>
              <div className="rewards-admin-step-stock">
                <Tag color={getStockStatus(quantity).color}>
                  {getStockStatus(quantity).text}
                </Tag>
              </div>
            </Col>
          </Row>
        </div>
      ),
    },
    {
      title: 'Settings & Media',
      content: (
        <div className="rewards-admin-step-content">
          <Alert
            message="Media & Configuration"
            description="Upload image and configure reward settings."
            type="info"
            showIcon
            className="rewards-admin-step-alert"
          />
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Reward Image">
                <Upload 
                  beforeUpload={() => false} 
                  fileList={fileList} 
                  onChange={handleUploadChange} 
                  accept="image/*"
                  listType="picture-card"
                  maxCount={1}
                  className="rewards-admin-step-upload"
                >
                  {fileList.length >= 1 ? null : (
                    <div className="rewards-admin-step-upload-btn">
                      <UploadOutlined />
                      <div className="rewards-admin-step-upload-label">Upload</div>
                    </div>
                  )}
                </Upload>
                <div className="rewards-admin-step-upload-desc">
                  Recommended: 400x400px, PNG or JPG
                </div>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Status Settings">
                <div className="rewards-admin-step-switch-group">
                  <Switch
                    checked={isActive}
                    onChange={setIsActive}
                    checkedChildren="Active"
                    unCheckedChildren="Inactive"
                  />
                  <span className="rewards-admin-step-switch-label">
                    {isActive ? 'Reward is active and visible to users' : 'Reward is hidden from users'}
                  </span>
                </div>
                <div className="rewards-admin-step-switch-group">
                  <Switch
                    checked={isFeatured}
                    onChange={setIsFeatured}
                    checkedChildren="Featured"
                    unCheckedChildren="Regular"
                  />
                  <span className="rewards-admin-step-switch-label">
                    {isFeatured ? 'Show this reward as featured' : 'Regular listing'}
                  </span>
                </div>
              </Form.Item>
            </Col>
          </Row>
        </div>
      ),
    },
  ];

  const nextStep = () => {
    if (currentStep === 0 && (!company || !description || !category)) {
      message.warning('Please fill in all required fields');
      return;
    }
    if (currentStep === 1 && (!coin || coin < 1)) {
      message.warning('Please set a valid points value');
      return;
    }
    setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchTerm.toLowerCase());
  const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'in-stock' && getStockStatus(item.quantity).status === 'in-stock') ||
                         (statusFilter === 'out-of-stock' && getStockStatus(item.quantity).status === 'out-of-stock') ||
                         (statusFilter === 'low-stock' && getStockStatus(item.quantity).status === 'low-stock') ||
                         (statusFilter === 'unlimited' && getStockStatus(item.quantity).status === 'unlimited');
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const categories = ['all', ...new Set(items.map(item => item.category || 'Other'))];

  const redeemedColumns = [
    {
      title: 'User',
      dataIndex: 'userName',
      key: 'userName',
      render: (text, record) => (
        <div>
          <div><strong>{text}</strong></div>
          <div style={{ fontSize: '12px', color: '#666' }}>{record.userEmail}</div>
        </div>
      ),
    },
    {
      title: 'Reward',
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: 'Points',
      dataIndex: 'coin',
      key: 'coin',
      render: (points) => (
        <Tag color="blue">
          <GiftOutlined /> {points}
        </Tag>
      ),
    },
    {
      title: 'Coupon Code',
      dataIndex: 'couponCode',
      key: 'couponCode',
      render: (code) => (
        <Tag color="green" style={{ fontFamily: 'monospace' }}>
          {code}
        </Tag>
      ),
    },
    {
      title: 'Claimed Date',
      dataIndex: 'claimedAt',
      key: 'claimedAt',
      render: (date) => formatDateTime(date),
    },
    {
      title: 'Expires',
      dataIndex: 'expiresAt',
      key: 'expiresAt',
      render: (date) => formatDate(date),
    },
    {
      title: 'Status',
      dataIndex: 'expired',
      key: 'status',
      render: (expired, record) => (
        <Tag color={expired ? 'red' : 'green'}>
          {expired ? 'Expired' : 'Active'}
        </Tag>
      ),
    },
  ];

  return (
    <Layout>
      <div className="rewards-admin-container">
        <div className="rewards-admin-header">
          <h2 className="rewards-admin-title">🎁 Manage the Rewards</h2>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setCreateModalVisible(true)}
            className="rewards-admin-create-btn"
          >
            Create Reward
          </Button>
        </div>

        {/* Statistics Overview */}
        {stats && (
          <Row gutter={16} className="rewards-admin-stats-row">
            <Col xs={12} sm={6}>
              <Card>
                <Statistic
                  title="Total Rewards"
                  value={stats.totalRewards}
                  prefix={<GiftOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>

                {/* floating button removed — create action moved to top-right */}
            </Col>
            <Col xs={12} sm={6}>
              <Card>
                <Statistic
                  title="Total Redemptions"
                  value={stats.totalRedemptions}
                  prefix={<FireOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card>
                <Statistic
                  title="Points Distributed"
                  value={stats.totalPointsSpent}
                  prefix={<CrownOutlined />}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card>
                <Statistic
                  title="Active Users"
                  value={stats.activeUsers}
                  valueStyle={{ color: '#722ed1' }}
                />
              </Card>
            </Col>
          </Row>
        )}

        {/* Create New Reward modal is opened via the floating + button */}
        <Modal
          title={
            <div className="rewards-admin-modal-title">
              <PlusOutlined />
              Create New Reward
              <Tag color="blue" className="rewards-admin-modal-step">
                Step {currentStep + 1} of {steps.length}
              </Tag>
            </div>
          }
          open={createModalVisible}
          onCancel={() => {
            setCreateModalVisible(false);
            resetForm();
            setPreviewVisible(false);
          }}
          footer={null}
          className="rewards-admin-modal"
        >
          {previewVisible && <PreviewReward />}
          
          <Steps current={currentStep} className="rewards-admin-steps">
            {steps.map(item => (
              <Step key={item.title} title={item.title} />
            ))}
          </Steps>

          <div className="steps-content">
            {steps[currentStep].content}
          </div>

          <div className="steps-action rewards-admin-modal-actions">
            <Space>
              {currentStep > 0 && (
                <Button onClick={prevStep}>
                  Previous
                </Button>
              )}
              {currentStep < steps.length - 1 && (
                <Button type="primary" onClick={nextStep}>
                  Next
                </Button>
              )}
              {currentStep === steps.length - 1 && (
                <Button 
                  type="primary" 
                  loading={loading} 
                  onClick={handleCreate}
                  icon={<CheckCircleOutlined />}
                  size="large"
                >
                  Create Reward
                </Button>
              )}
            </Space>
          </div>

          {/* Quick Stats */}
          <Divider />
          <Row gutter={16} className="rewards-admin-modal-stats-row">
            <Col span={8}>
              <Statistic
                title="Total Rewards"
                value={items.length}
                prefix={<GiftOutlined />}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="Active Rewards"
                value={items.filter(item => item.isActive !== false).length}
                valueStyle={{ color: '#52c41a' }}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="Featured Rewards"
                value={items.filter(item => item.isFeatured).length}
                valueStyle={{ color: '#faad14' }}
              />
            </Col>
          </Row>
        </Modal>

        {/* Filters */}
        <Card className="rewards-admin-card">
          <div className="rewards-admin-filters">
            <div className="rewards-admin-filter-group">
              <div className="rewards-admin-filter-label">Search</div>
              <Search
                placeholder="Search rewards..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rewards-admin-filter-search"
                allowClear
              />
            </div>
            <div className="rewards-admin-filter-group">
              <div className="rewards-admin-filter-label">Category</div>
              <Select
                value={categoryFilter}
                onChange={setCategoryFilter}
                className="rewards-admin-filter-select"
              >
                <Option value="all">All Categories</Option>
                {categories.filter(cat => cat !== 'all').map(cat => (
                  <Option key={cat} value={cat}>{cat}</Option>
                ))}
              </Select>
            </div>
            <div className="rewards-admin-filter-group">
              <div className="rewards-admin-filter-label">Stock Status</div>
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                className="rewards-admin-filter-select"
              >
                <Option value="all">All Status</Option>
                <Option value="in-stock">In Stock</Option>
                <Option value="low-stock">Low Stock</Option>
                <Option value="out-of-stock">Out of Stock</Option>
                <Option value="unlimited">Unlimited</Option>
              </Select>
            </div>
          </div>
        </Card>

        {/* Rewards List */}
        <Card 
          title={`Rewards Catalog (${filteredItems.length} items)`}
          extra={
            <Button 
              icon={<FilterOutlined />}
              onClick={() => {
                setSearchTerm('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="rewards-admin-clear-filters-btn"
            >
              Clear Filters
            </Button>
          }
          className="rewards-admin-card"
        >
          <List
            dataSource={filteredItems}
            renderItem={item => {
              const stock = getStockStatus(item.quantity);
              const rarity = getRarityTag(item.coin);
              return (
                <List.Item 
                  actions={[
                    <Tooltip title="Edit">
                      <Button 
                        icon={<EditOutlined />} 
                        onClick={() => handleEdit(item)}
                      />
                    </Tooltip>,
                    <Popconfirm 
                      title="Delete this reward?" 
                      onConfirm={() => handleDelete(item.id)}
                      okText="Yes" 
                      cancelText="No"
                    >
                      <Tooltip title="Delete">
                        <Button danger icon={<DeleteOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      item.url ? (
                        <img 
                          src={item.url} 
                          alt={item.company} 
                          className="rewards-admin-list-avatar"
                        />
                      ) : (
                        <div className="rewards-admin-list-avatar rewards-admin-list-avatar-empty">
                          <GiftOutlined className="rewards-admin-list-avatar-icon" />
                        </div>
                      )
                    }
                    title={
                      <div className="rewards-admin-list-meta">
                        <span>{item.company}</span>
                        {rarity && <Tag color={rarity.color}>{rarity.text}</Tag>}
                        <Tag color={stock.color}>{stock.text}</Tag>
                        {item.isFeatured && <Tag color="gold">Featured</Tag>}
                        {item.isActive === false && <Tag color="red">Inactive</Tag>}
                      </div>
                    }
                    description={
                      <div>
                        <div>{item.description}</div>
                        <div className="rewards-admin-list-description">
                          <Tag color="blue">
                            <GiftOutlined /> {item.coin} points
                          </Tag>
                          {item.quantity !== null && item.quantity !== undefined && (
                            <Tag>
                              Stock: {item.quantity}
                              {item.totalQuantity && ` / ${item.totalQuantity}`}
                            </Tag>
                          )}
                          <span className="rewards-admin-list-created">
                            Created: {formatDate(item.createdAt)}
                          </span>
                        </div>
                      </div>
                    }
                  />
                </List.Item>
              );
            }}
          />
        </Card>


        {/* Edit Modal */}
        <Modal
          title="Edit Reward"
          open={editModalVisible}
          onCancel={() => {
            setEditModalVisible(false);
            setEditingItem(null);
            setEditFileList([]);
            editForm.resetFields();
          }}
          footer={null}
          width={600}
        >
          <Form
            form={editForm}
            layout="vertical"
            onFinish={handleEditSubmit}
          >
            <Form.Item
              label="Company"
              name="company"
              rules={[{ required: true, message: 'Please enter company name' }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              label="Description"
              name="description"
              rules={[{ required: true, message: 'Please enter description' }]}
            >
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item label="Category" name="category" rules={[{ required: true, message: 'Please select a category' }] }>
              <Select>
                {rewardCategories.map(cat => (
                  <Option key={cat} value={cat}>{cat}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item
              label="Points Required"
              name="coin"
              rules={[{ required: true, message: 'Please enter points' }]}
            >
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="Quantity (leave empty for unlimited)"
              name="quantity"
            >
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Image">
              <Upload 
                beforeUpload={() => false} 
                fileList={editFileList} 
                onChange={handleEditUploadChange} 
                accept="image/*"
                listType="picture"
              >
                <Button icon={<UploadOutlined />}>Change Image</Button>
              </Upload>
            </Form.Item>
            <Form.Item>
              <Space>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={editLoading}
                >
                  Update Reward
                </Button>
                <Button 
                  onClick={() => {
                    setEditModalVisible(false);
                    setEditingItem(null);
                    setEditFileList([]);
                    editForm.resetFields();
                  }}
                >
                  Cancel
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        {/* Statistics Modal */}
        <Modal
          title="Rewards Statistics"
          open={statsModalVisible}
          onCancel={() => setStatsModalVisible(false)}
          footer={null}
          width={800}
        >
          {stats && (
            <div>
              <Row gutter={16}>
                <Col span={12}>
                  <Card>
                    <Statistic
                      title="Most Popular Reward"
                      value={stats.mostPopularReward?.company || 'N/A'}
                      valueStyle={{ fontSize: 16 }}
                    />
                    {stats.mostPopularReward?.redemptionCount && (
                      <div style={{ marginTop: 8, color: '#666' }}>
                        {stats.mostPopularReward.redemptionCount} redemptions
                      </div>
                    )}
                  </Card>
                </Col>
                <Col span={12}>
                  <Card>
                    <Statistic
                      title="Average Points per Redemption"
                      value={stats.avgPointsPerRedemption || 0}
                      valueStyle={{ color: '#cf1322' }}
                    />
                  </Card>
                </Col>
              </Row>
              
            </div>
          )}
        </Modal>
      </div>
    </Layout>
  );
};

export default RewardsAdmin;