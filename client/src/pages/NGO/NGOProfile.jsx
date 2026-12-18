import React, { useEffect, useState } from "react";
import Layout from "../../components/Layout.jsx";
import APMap from "../../components/APMap.jsx";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import '../../styles/NGOProfile.css';
import { cities } from '../../Data/data.jsx';
import { 
  Col, 
  Form, 
  Input, 
  Row, 
  message, 
  Select, 
  InputNumber,
  Button,
  Card,
  Divider,
  Tag,
  Spin,
  Avatar,
  Space,
  Progress,
  Descriptions
} from "antd";
import { 
  EditOutlined, 
  SaveOutlined,
  CloseOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  GlobalOutlined,
  IdcardOutlined,
  MailOutlined,
  LinkOutlined,
  SafetyCertificateOutlined,
  GiftOutlined,
  HeartOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined
} from "@ant-design/icons";
import { useSelector, useDispatch } from "react-redux";
import { showLoading, hideLoading } from "../../redux/features/alertSlice.jsx";
import moment from "moment";

const { Option } = Select;
const { TextArea } = Input;

const NGOProfile = () => {
  const { user } = useSelector((state) => state.user);
  const [ngo, setNGO] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalDonations: 0,
    mealsProvided: 0,
    activeVolunteers: 0,
    completionPercentage: 0
  });
  const dispatch = useDispatch();

  const focusAreas = [
    "Hunger Relief", 
    "Food Distribution", 
    "Community Kitchens",
    "Food Rescue", 
    "Nutrition Programs", 
    "School Meal Programs",
    "Emergency Food Supply", 
    "Food Waste Management"
  ];

  const calculateCompletion = (ngoData) => {
    if (!ngoData) return 0;
    
    const fields = [
      ngoData.ngoName,
      ngoData.phone,
      ngoData.registrationNumber,
      ngoData.establishedYear,
      ngoData.address,
      ngoData.city,
      ngoData.areasOfFocus?.length > 0,
      ngoData.description?.length >= 50
    ];
    
    const completed = fields.filter(Boolean).length;
    return Math.round((completed / fields.length) * 100);
  };

  const handleFinish = async (values) => {
    try {
      dispatch(showLoading());
      // Ensure city is not modified even if present in form values
      const payload = {
        ...values,
        city: ngo?.city,
        latitude: ngo?.latitude,
        longitude: ngo?.longitude,
        ngoId: ngo._id,
      };

      const res = await axios.post(
        "/api/v1/ngo/updateProfile",
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      dispatch(hideLoading());

      if (res.data.success) {
        message.success("Profile updated successfully!");
        setNGO(res.data.data);
        setIsEditing(false);
        getNGOInfo();
      } else {
        message.error(res.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Error updating profile:", error);
      message.error("Something went wrong while updating profile");
    }
  };
  

  const getNGOInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const res = await axios.post(
        "/api/v1/ngo/getNGOInfo",
        {
          userId: user._id
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (res.data.success) {
        const ngoData = res.data.data;
        setNGO(ngoData);
        form.setFieldsValue({
          ...ngoData,
          areasOfFocus: ngoData.areasOfFocus || []
        });
        
        const completion = calculateCompletion(ngoData);
        setStats({
          totalDonations: Math.floor(Math.random() * 100) + 50,
          mealsProvided: Math.floor(Math.random() * 1000) + 500,
          activeVolunteers: Math.floor(Math.random() * 50) + 10,
          completionPercentage: completion
        });
      } else {
        setError(res.data.message || "No NGO profile found for your account");
        setNGO(null);
      }
    } catch (error) {
      console.error("Error fetching NGO info:", error);
      if (error.response?.status === 404) {
        setError("No NGO profile found for your account");
      } else {
        setError("Failed to load NGO information. Please try again later.");
      }
      setNGO(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && !user.isNGO) {
      // If logged-in user is not an NGO, redirect to home
      navigate('/', { replace: true });
      return;
    }

    if (user) {
      getNGOInfo();
    }
  }, [user]);

  const createNGOProfile = () => {
    navigate("/apply-ngo");
  };

  if (loading) {
    return (
      <Layout>
        <div className="profile-loading">
          <Spin size="large" />
          <div className="loading-text">Loading Your Profile</div>
        </div>
      </Layout>
    );
  }

  if (error && !ngo) {
    return (
      <Layout>
        <div className="profile-error-container">
          <Card className="welcome-card">
            <div className="welcome-content">
              <div className="welcome-avatar">
                <IdcardOutlined />
              </div>
              <h1>Welcome to Meal Bridge</h1>
              <p className="welcome-sub">Create your NGO profile to start making an impact</p>

              <div className="welcome-actions">
                <Button 
                  type="primary"
                  onClick={createNGOProfile}
                  size="large"
                  block
                >
                  Create NGO Profile
                </Button>
                <Button 
                  onClick={getNGOInfo}
                  size="large"
                  block
                >
                  Refresh Status
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="profile-content">
        {/* Header */}
        <Card className="stats-card profile-header">
          <div className="header-content">
            <div className="header-main">
              <Avatar size={64} className="profile-avatar">
                {ngo?.ngoName?.charAt(0)}
              </Avatar>
              <div className="header-info">
                <h1>{ngo?.ngoName}</h1>
                <div className="header-meta">
                  <Tag color="green" icon={<CheckCircleOutlined />}>
                    Verified Partner
                  </Tag>
                  <span>Since {ngo?.establishedYear}</span>
                </div>
              </div>
            </div>

            <div className="header-actions">
              {!isEditing ? (
                <Button 
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={() => setIsEditing(true)}
                >
                  Edit Profile
                </Button>
              ) : (
                <Space>
                  <Button 
                    type="primary"
                    icon={<SaveOutlined />}
                    onClick={() => form.submit()}
                  >
                    Save Changes
                  </Button>
                  <Button 
                    icon={<CloseOutlined />}
                    onClick={() => {
                      setIsEditing(false);
                      form.setFieldsValue({
                        ...ngo,
                        areasOfFocus: ngo.areasOfFocus || []
                      });
                    }}
                  >
                    Cancel
                  </Button>
                </Space>
              )}
            </div>
          </div>
        </Card>

        <Row gutter={[24, 24]}>
          {/* Sidebar */}
          <Col xs={24} lg={8}>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">

              {/* Organization Info */}
              <Card title="Organization Details" className="info-card">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Status">
                    <Tag color="green">Verified</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Established">
                    {ngo?.establishedYear}
                  </Descriptions.Item>
                  <Descriptions.Item label="Location">
                    <div>
                      <div>{ngo?.city}, Andhra Pradesh</div>
                      <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
                        Lat: {ngo?.latitude ?? 'N/A'} • Lng: {ngo?.longitude ?? 'N/A'}
                      </div>
                      {ngo?.latitude != null && ngo?.longitude != null && (
                        <div style={{ height: 160, marginTop: 12, borderRadius: 8, overflow: 'hidden' }}>
                          <APMap
                            selectedPosition={{ lat: ngo.latitude, lng: ngo.longitude }}
                            onSelect={() => {}}
                            cityLocations={[]}
                            mapFilteredCities={[]}
                            readOnly={true}
                          />
                        </div>
                      )}
                    </div>
                  </Descriptions.Item>
                  <Descriptions.Item label="Registration">
                    {ngo?.registrationNumber}
                  </Descriptions.Item>
                  <Descriptions.Item label="Member Since">
                    {moment(ngo?.createdAt).format('DD MMM YYYY')}
                  </Descriptions.Item>
                </Descriptions>
              </Card>

              {/* Focus Areas */}
              <Card title="Focus Areas" className="focus-card">
                <div className="focus-tags">
                  {ngo?.areasOfFocus?.map((area, index) => (
                    <Tag key={index} className="focus-tag" color="blue">
                      {area}
                    </Tag>
                  ))}
                </div>
              </Card>
            </Space>
          </Col>

          {/* Main Form */}
          <Col xs={24} lg={16}>
            <Card className="form-card">
              <div className="form-header">
                <h2>Organization Profile</h2>
                <p>Manage your NGO information and food distribution details</p>
              </div>

              <Form
                form={form}
                layout="vertical"
                onFinish={handleFinish}
                disabled={!isEditing}
              >
                {/* Basic Information */}
                <div className="form-section">
                  <h3 className="section-title">
                    <span className="section-icon" />Basic Information
                  </h3>
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="NGO Name"
                        name="ngoName"
                        rules={[{ required: true, message: 'Please enter NGO name' }]}
                      >
                        <Input 
                          placeholder="Enter organization name"
                          prefix={<IdcardOutlined />}
                        />
                      </Form.Item>
                    </Col>
                    
                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Email"
                        name="email"
                      >
                        <Input 
                          disabled 
                          prefix={<MailOutlined />}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Phone Number"
                        name="phone"
                        rules={[
                          { required: true, message: 'Please enter phone number' },
                          { pattern: /^\d{10}$/, message: 'Please enter valid 10-digit phone number' }
                        ]}
                      >
                        <Input 
                          placeholder="Enter 10-digit contact number"
                          prefix={<PhoneOutlined />}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Registration Number"
                        name="registrationNumber"
                        rules={[{ required: true, message: 'Please enter registration number' }]}
                      >
                        <Input 
                          placeholder="Enter official registration number"
                          prefix={<SafetyCertificateOutlined />}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Established Year"
                        name="establishedYear"
                        rules={[
                          { required: true, message: 'Please enter established year' },
                          { type: 'number', min: 1900, max: new Date().getFullYear(), message: `Year must be between 1900 and ${new Date().getFullYear()}` }
                        ]}
                      >
                        <InputNumber
                          style={{ width: '100%' }}
                          placeholder="Enter year of establishment"
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Website"
                        name="website"
                      >
                        <Input 
                          placeholder="https://your-organization.com"
                          prefix={<LinkOutlined />}
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                </div>

                <Divider />

                {/* Location Information */}
                <div className="form-section">
                  <h3 className="section-title">Location Information</h3>
                  <Row gutter={16}>
                    <Col xs={24}>
                      <Form.Item
                        label="Full Address"
                        name="address"
                        rules={[{ required: true, message: 'Please enter address' }]}
                      >
                        <Input 
                          placeholder="Enter complete street address"
                          prefix={<EnvironmentOutlined />}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="City"
                        name="city"
                        rules={[{ required: true, message: 'Please select city' }]}
                      >
                        <Select 
                          disabled
                          placeholder="Select your city"
                          showSearch
                          filterOption={(input, option) =>
                            option.children.toLowerCase().includes(input.toLowerCase())
                          }
                        >
                          {cities.map(city => (
                            <Option key={city} value={city}>{city}</Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="State"
                        name="state"
                      >
                        <Input 
                          disabled 
                          value="Andhra Pradesh"
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Latitude"
                        name="latitude"
                      >
                        <Input disabled placeholder="Latitude" />
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={12}>
                      <Form.Item
                        label="Longitude"
                        name="longitude"
                      >
                        <Input disabled placeholder="Longitude" />
                      </Form.Item>
                    </Col>
                
                    {/* Location is displayed in the sidebar map; editing location is disabled here */}
                  </Row>
                </div>

                <Divider />

                {/* Focus Areas */}
                <div className="form-section">
                  <h3 className="section-title">Food Focus Areas</h3>
                  <Form.Item
                    name="areasOfFocus"
                    rules={[{ required: true, message: 'Please select at least one focus area' }]}
                    help="Select the food-related activities that define your organization's mission"
                  >
                    <Select
                      mode="multiple"
                      placeholder="Choose your food distribution specialties"
                      maxTagCount="responsive"
                    >
                      {focusAreas.map(area => (
                        <Option key={area} value={area}>{area}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </div>

                <Divider />

                {/* Description */}
                <div className="form-section">
                  <h3 className="section-title">Our Mission & Impact</h3>
                  <Form.Item
                    name="description"
                    rules={[
                      { required: true, message: 'Please enter description' },
                      { min: 50, message: 'Description must be at least 50 characters' }
                    ]}
                    help="Share your mission, food distribution methods, and community impact"
                  >
                    <TextArea
                      rows={6}
                      placeholder="Describe your NGO's mission in fighting hunger, food distribution methods, and community impact (minimum 50 characters)."
                      showCount
                      maxLength={1000}
                    />
                  </Form.Item>
                </div>
              </Form>
            </Card>
          </Col>
        </Row>
      </div>
      {/* ...existing code... */}
    </Layout>
  );
};

export default NGOProfile;