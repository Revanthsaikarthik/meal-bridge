import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Layout from "./Layout";
import FloatingDonate from './FloatingDonate';
import { 
  Form, Input, Button, Card, Row, Col, Select, DatePicker, TimePicker, 
  message, Divider, Spin, Typography, Alert, Tag, Steps, Space, Badge, Descriptions
} from "antd";
import { 
  EnvironmentOutlined, PhoneOutlined, MailOutlined, TeamOutlined,
  InfoCircleOutlined, ClockCircleOutlined, HomeOutlined,
  CheckCircleOutlined, UserOutlined, CalendarOutlined,
  ArrowLeftOutlined, ArrowRightOutlined, EyeOutlined,
  MessageOutlined
} from "@ant-design/icons";
import moment from "moment";
import "../styles/DonateNow.css";

const { Option } = Select;
const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;
const { Step } = Steps;

const DonateNow = () => {
  const [form] = Form.useForm();
  const location = useLocation();
  const navigate = useNavigate();
  // quick check for current user; admins are not allowed to donate
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch (e) {
      return null;
    }
  })();
  const [loading, setLoading] = useState(false);
  const [checkingDonation, setCheckingDonation] = useState(false);
  const [existingDonation, setExistingDonation] = useState(null);
  const [ngo, setNGO] = useState(null);
  const [foodType, setFoodType] = useState("veg");
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({});

  const ngoId = location.state?.ngoId;

  useEffect(() => {
    if (ngoId) {
      fetchNGODetails();
    }
    checkExistingDonation();
  }, [ngoId]);

  const checkExistingDonation = async () => {
    try {
      setCheckingDonation(true);
      const token = localStorage.getItem("token");
      if (!token) {
        setCheckingDonation(false);
        return;
      }

      const res = await axios.get("/api/v1/food-donation/my-donations", {
        headers: { 
          Authorization: "Bearer " + token,
        }
      });
      
      if (res.data.success && res.data.data) {
        const activeDonation = res.data.data.find(donation => 
          donation.ngoId === ngoId && 
          ['pending', 'accepted', 'scheduled'].includes(donation.status)
        );
        
        if (activeDonation) {
          setExistingDonation(activeDonation);
          navigate('/my-donations');
        }
      }
    } catch (error) {
      console.log("No existing donation or error checking:", error);
    } finally {
      setCheckingDonation(false);
    }
  };

  const fetchNGODetails = async () => {
    try {
      const res = await axios.post("/api/v1/ngo/getNGOById", { ngoId }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (res.data.success) {
        setNGO(res.data.data);
      }
    } catch (error) {
      console.error("Error fetching NGO details:", error);
      message.error("Failed to load NGO details");
    }
  };

  const handleChatWithNGO = () => {
    if (!ngoId) {
      message.error("NGO ID not found");
      return;
    }
    
    navigate('/chat', { 
      state: { 
        ngoId: ngoId,
        ngoName: ngo?.ngoName || 'NGO'
      }
    });
  };

  const onFinish = async () => {
    setLoading(true);
    try {
      const donationData = {
        ngoId: ngoId,
        foodType: formData.foodType,
        vegMemberCount: formData.vegMemberCount || 0,
        nonvegMemberCount: formData.nonvegMemberCount || 0,
        pickupAddress: formData.pickupAddress,
        pickupLandmark: formData.pickupLandmark || "",
        pickupCity: formData.pickupCity,
        pickupPincode: formData.pickupPincode,
        pickupDate: formData.pickupDate.format('YYYY-MM-DD'),
        pickupTime: formData.pickupTime.format('HH:mm'),
        specialInstructions: formData.specialInstructions || "",
        contactPhone: formData.contactPhone,
        contactEmail: formData.contactEmail
      };

      const res = await axios.post("/api/v1/food-donation/create", donationData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (res.data.success) {
        message.success({
          content: "Food donation request submitted successfully!",
          duration: 4
        });
        setTimeout(() => navigate('/my-donations'), 1500);
      }
      
    } catch (error) {
      console.error("Donation error:", error);
      const errorMessage = error.response?.data?.message || "Failed to submit food donation request";
      message.error({
        content: errorMessage,
        duration: 5,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFoodTypeChange = (value) => {
    setFoodType(value);
    form.setFieldsValue({
      vegMemberCount: undefined,
      nonvegMemberCount: undefined
    });
  };

  const disabledDate = (current) => {
    return current && current < moment().startOf('day');
  };

  const disabledTime = () => {
    const now = moment();
    return {
      disabledHours: () => now.hour() === 23 ? [] : Array.from({ length: now.hour() }, (_, i) => i),
      disabledMinutes: (selectedHour) => {
        if (selectedHour === now.hour()) {
          return Array.from({ length: now.minute() }, (_, i) => i);
        }
        return [];
      },
    };
  };

  const steps = [
    {
      title: 'Food Details',
      icon: <TeamOutlined />,
      content: 'food',
    },
    {
      title: 'Pickup Schedule',
      icon: <CalendarOutlined />,
      content: 'schedule',
    },
    {
      title: 'Location & Contact',
      icon: <EnvironmentOutlined />,
      content: 'location',
    },
    {
      title: 'Review & Submit',
      icon: <CheckCircleOutlined />,
      content: 'review',
    },
  ];

  const nextStep = () => {
    form.validateFields()
      .then(values => {
        setFormData(prev => ({ ...prev, ...values }));
        setCurrentStep(currentStep + 1);
      })
      .catch(errorInfo => {
        console.log('Validation Failed:', errorInfo);
      });
  };

  const prevStep = () => {
    form.validateFields()
      .then(values => {
        setFormData(prev => ({ ...prev, ...values }));
        setCurrentStep(currentStep - 1);
      })
      .catch(errorInfo => {
        console.log('Validation Failed:', errorInfo);
      });
  };

  const renderFoodDetailsStep = () => (
    <div className="step-container">
      <Divider orientation="left" className="step-divider">
        <TeamOutlined className="step-icon" />
        Food Details
      </Divider>
      
      <Alert
        message="What type of food are you donating?"
        description="Please specify the type and quantity of meals you're donating. This helps us ensure proper distribution."
        type="info"
        showIcon
        className="info-alert"
      />
      
      <Row gutter={[24, 16]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="foodType"
            label={<Text strong>Type of Food Being Donated</Text>}
            rules={[{ required: true, message: 'Please select food type' }]}
          >
            <Select 
              onChange={handleFoodTypeChange}
              size="large"
              placeholder="Choose the type of food"
            >
              <Option value="veg">🥗 Vegetarian Only</Option>
              <Option value="nonveg">🍗 Non-Vegetarian Only</Option>
              <Option value="both">🍽️ Both Vegetarian & Non-Vegetarian</Option>
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[24, 16]}>
        {(foodType === "veg" || foodType === "both") && (
          <Col xs={24} md={12}>
            <Form.Item
              name="vegMemberCount"
              label={<Text strong>Number of Vegetarian Meals</Text>}
              rules={[
                { 
                  required: foodType === "veg" || foodType === "both", 
                  message: 'Please enter number of vegetarian meals' 
                },
                { min: 1, message: 'Must be at least 1 meal' }
              ]}
            >
              <Input 
                type="number" 
                min="1" 
                size="large"
                placeholder="How many vegetarian meals?"
                prefix={<UserOutlined className="veg-icon" />}
                className="form-input"
              />
            </Form.Item>
          </Col>
        )}
        
        {(foodType === "nonveg" || foodType === "both") && (
          <Col xs={24} md={12}>
            <Form.Item
              name="nonvegMemberCount"
              label={<Text strong>Number of Non-Vegetarian Meals</Text>}
              rules={[
                { 
                  required: foodType === "nonveg" || foodType === "both", 
                  message: 'Please enter number of non-vegetarian meals' 
                },
                { min: 1, message: 'Must be at least 1 meal' }
              ]}
            >
              <Input 
                type="number" 
                min="1" 
                size="large"
                placeholder="How many non-vegetarian meals?"
                prefix={<UserOutlined className="nonveg-icon" />}
                className="form-input"
              />
            </Form.Item>
          </Col>
        )}
      </Row>
    </div>
  );

  const renderScheduleStep = () => (
    <div className="step-container">
      <Divider orientation="left" className="step-divider">
        <CalendarOutlined className="step-icon" />
        Pickup Schedule
      </Divider>
      
      <Alert
        message="When should we pick up the food?"
        description="Please schedule the pickup at least 2 hours in advance. Ensure the food is ready 30 minutes before the scheduled time."
        type="info"
        showIcon
        className="info-alert"
      />
      
      <Row gutter={[24, 16]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="pickupDate"
            label={<Text strong>Preferred Pickup Date</Text>}
            rules={[{ required: true, message: 'Please select pickup date' }]}
          >
            <DatePicker 
              className="date-picker"
              size="large"
              disabledDate={disabledDate}
              placeholder="Select pickup date"
              format="YYYY-MM-DD"
              suffixIcon={<CalendarOutlined />}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            name="pickupTime"
            label={<Text strong>Preferred Pickup Time</Text>}
            rules={[{ required: true, message: 'Please select pickup time' }]}
          >
            <TimePicker 
              className="time-picker"
              size="large"
              format="HH:mm"
              placeholder="Select pickup time"
              disabledTime={disabledTime}
              suffixIcon={<ClockCircleOutlined />}
            />
          </Form.Item>
        </Col>
      </Row>
    </div>
  );

  const renderLocationStep = () => (
    <div className="step-container">
      <Divider orientation="left" className="step-divider">
        <EnvironmentOutlined className="step-icon" />
        Location & Contact Information
      </Divider>

      <Alert
        message="Where should we pick up the food?"
        description="Please provide accurate address details and contact information for smooth coordination."
        type="info"
        showIcon
        className="info-alert"
      />

      <Form.Item
        name="pickupAddress"
        label={<Text strong>Complete Pickup Address</Text>}
        rules={[{ required: true, message: 'Please enter pickup address' }]}
      >
        <TextArea 
          rows={3} 
          size="large"
          placeholder="Full street address, building name, apartment/floor number where food should be picked up"
          className="form-textarea"
        />
      </Form.Item>

      <Row gutter={[24, 16]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="pickupLandmark"
            label={<Text strong>Nearby Landmark (Optional)</Text>}
          >
            <Input 
              size="large"
              placeholder="e.g., Near Metro Station, Opposite Mall, etc."
              prefix={<HomeOutlined />}
              className="form-input"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item
            name="pickupCity"
            label={<Text strong>City</Text>}
            rules={[{ required: true, message: 'Please enter city' }]}
          >
            <Input 
              size="large"
              placeholder="City name"
              className="form-input"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item
            name="pickupPincode"
            label={<Text strong>Pincode</Text>}
            rules={[
              { required: true, message: 'Please enter pincode' },
              { pattern: /^\d{6}$/, message: 'Please enter valid 6-digit pincode' }
            ]}
          >
            <Input 
              size="large"
              placeholder="6-digit pincode" 
              maxLength={6}
              className="form-input"
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[24, 16]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="contactPhone"
            label={<Text strong>Contact Phone Number</Text>}
            rules={[
              { required: true, message: 'Please enter contact phone' },
              { pattern: /^\d{10}$/, message: 'Please enter valid 10-digit phone number' }
            ]}
          >
            <Input 
              size="large"
              placeholder="10-digit mobile number" 
              prefix={<PhoneOutlined className="phone-icon" />}
              maxLength={10}
              className="form-input"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            name="contactEmail"
            label={<Text strong>Contact Email Address</Text>}
            rules={[
              { required: true, message: 'Please enter contact email' },
              { type: 'email', message: 'Please enter valid email' }
            ]}
          >
            <Input 
              size="large"
              placeholder="your.email@example.com" 
              prefix={<MailOutlined className="email-icon" />}
              className="form-input"
            />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="specialInstructions"
        label={<Text strong>Special Instructions & Notes (Optional)</Text>}
      >
        <TextArea 
          rows={4} 
          size="large"
          placeholder="Any special instructions for pickup, food allergies, packaging preferences, gate codes, security instructions, etc."
          maxLength={500}
          showCount
          className="form-textarea"
        />
      </Form.Item>
    </div>
  );

  const renderReviewStep = () => (
    <div className="step-container">
      <Divider orientation="left" className="step-divider">
        <EyeOutlined className="step-icon" />
        Review Your Donation
      </Divider>
      
      <Alert
        message="Please review all details before submitting"
        description="Ensure all information is accurate. You can go back to previous steps to make changes."
        type="warning"
        showIcon
        className="warning-alert"
      />

      <Card 
        title="Food Donation Summary" 
        className="review-card"
        extra={<Tag color="blue">Ready to Submit</Tag>}
      >
        <Descriptions bordered column={1} size="middle">
          <Descriptions.Item label="Food Type">
            <Tag color={formData.foodType === 'veg' ? 'green' : formData.foodType === 'nonveg' ? 'red' : 'orange'}>
              {formData.foodType === 'veg' ? 'Vegetarian' : formData.foodType === 'nonveg' ? 'Non-Vegetarian' : 'Both'}
            </Tag>
          </Descriptions.Item>
          {(formData.foodType === 'veg' || formData.foodType === 'both') && (
            <Descriptions.Item label="Vegetarian Meals">
              <Text strong>{formData.vegMemberCount} people</Text>
            </Descriptions.Item>
          )}
          {(formData.foodType === 'nonveg' || formData.foodType === 'both') && (
            <Descriptions.Item label="Non-Vegetarian Meals">
              <Text strong>{formData.nonvegMemberCount} people</Text>
            </Descriptions.Item>
          )}
          <Descriptions.Item label="Total Meals">
            <Text strong type="success">
              {(parseInt(formData.vegMemberCount) || 0) + (parseInt(formData.nonvegMemberCount) || 0)} people
            </Text>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card 
        title="Pickup Schedule" 
        className="review-card"
      >
        <Descriptions bordered column={1} size="middle">
          <Descriptions.Item label="Pickup Date">
            <Text strong>{formData.pickupDate?.format('dddd, MMMM Do YYYY')}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Pickup Time">
            <Text strong>{formData.pickupTime?.format('h:mm A')}</Text>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card 
        title="Location & Contact" 
        className="review-card"
      >
        <Descriptions bordered column={1} size="middle">
          <Descriptions.Item label="Pickup Address">
            <Text strong>{formData.pickupAddress}</Text>
          </Descriptions.Item>
          {formData.pickupLandmark && (
            <Descriptions.Item label="Landmark">
              <Text>{formData.pickupLandmark}</Text>
            </Descriptions.Item>
          )}
          <Descriptions.Item label="City & Pincode">
            <Text strong>{formData.pickupCity}, {formData.pickupPincode}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Contact Phone">
            <Text strong>{formData.contactPhone}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Contact Email">
            <Text strong>{formData.contactEmail}</Text>
          </Descriptions.Item>
          {formData.specialInstructions && (
            <Descriptions.Item label="Special Instructions">
              <Text type="secondary">{formData.specialInstructions}</Text>
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      <Card 
        title="NGO Details" 
        className="review-card"
        type="inner"
      >
        <Descriptions bordered column={1} size="middle">
          <Descriptions.Item label="NGO Name">
            <Text strong>{ngo?.ngoName}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Address">
            <Text>{ngo?.address}, {ngo?.city}, {ngo?.state}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Contact">
            <Text>{ngo?.phone} | {ngo?.email}</Text>
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return renderFoodDetailsStep();
      case 1:
        return renderScheduleStep();
      case 2:
        return renderLocationStep();
      case 3:
        return renderReviewStep();
      default:
        return renderFoodDetailsStep();
    }
  };

  if (checkingDonation) {
    return (
      <Layout>
        <div className="loading-container">
          <Spin size="large" className="loading-spin" />
          <Title level={4} className="loading-title">
            Checking Your Donation Status
          </Title>
          <Text className="loading-text">
            Please wait while we verify your existing donations...
          </Text>
        </div>
      </Layout>
    );
  }

  if (existingDonation) {
    return (
      <Layout>
        <div className="redirect-container">
          <Spin size="large" />
          <Title level={4} className="redirect-title">
            Redirecting to Your Donations...
          </Title>
        </div>
      </Layout>
    );
  }

  return (
    // Prevent admin users from using donate form
    currentUser?.isAdmin ? (
      <Layout>
        <div className="donate-now-container">
          <Card>
            <Title level={3}>You are an Admin</Title>
            <Paragraph>You do not have permission to make donations from this account.</Paragraph>
          </Card>
        </div>
        <FloatingDonate onlyOnPath="/donate-now" />
      </Layout>
    ) : (
    <Layout>
      <div className="donate-now-container">
        {/* Header Section */}
        <div className="header-section">
          <Title level={1} className="main-title">
            Schedule Your Food Donation
          </Title>
          <Paragraph className="subtitle">
            Complete the following steps to schedule your food donation pickup
          </Paragraph>
        </div>

        {/* Progress Steps */}
        <Card className="steps-card">
          <Steps current={currentStep} size="small">
            {steps.map((step, index) => (
              <Step 
                key={index} 
                title={step.title} 
                icon={step.icon}
              />
            ))}
          </Steps>
        </Card>

        {/* NGO Info Card */}
        {ngo && (
          <Card className="ngo-card">
            <Space direction="vertical" className="ngo-space" size="middle">
              <div className="ngo-header">
                <div className="ngo-title-section">
                  <div>
                    <Title level={3} className="ngo-name">
                      {ngo.ngoName}
                    </Title>
                    <Badge 
                      count="Verified NGO" 
                      className="verified-badge"
                    />
                  </div>
                  <Button 
                    type="primary" 
                    icon={<MessageOutlined />}
                    onClick={handleChatWithNGO}
                    className="chat-button"
                  >
                    Chat
                  </Button>
                </div>
                <div className="step-indicator">
                  <Text strong className="step-text">
                    Step {currentStep + 1} of {steps.length}
                  </Text>
                </div>
              </div>
              
              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Space>
                    <EnvironmentOutlined className="address-icon" />
                    <Text>{ngo.address}, {ngo.city}, {ngo.state}</Text>
                  </Space>
                </Col>
                <Col xs={24} md={12}>
                  <Space>
                    <PhoneOutlined className="phone-icon" />
                    <Text>{ngo.phone}</Text>
                  </Space>
                </Col>
              </Row>
            </Space>
          </Card>
        )}

        {/* Donation Form */}
        <Card className="form-card">
          <div className="form-header">
            <Title level={2} className="form-title">
              {steps[currentStep].title}
            </Title>
            <Text className="form-subtitle">
              {currentStep === 3 ? 'Review all details before submission' : `Step ${currentStep + 1} - ${steps[currentStep].title}`}
            </Text>
          </div>

          <div className="form-content">
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                foodType: "veg",
                contactEmail: localStorage.getItem("userEmail") || "",
                ...formData
              }}
            >
              {renderStepContent()}

              {/* Navigation Buttons */}
              <Row gutter={16} className="navigation-buttons">
                <Col xs={12}>
                  {currentStep > 0 && (
                    <Button 
                      size="large"
                      onClick={prevStep}
                      className="prev-button"
                      icon={<ArrowLeftOutlined />}
                    >
                      Previous
                    </Button>
                  )}
                </Col>
                <Col xs={12}>
                  {currentStep < steps.length - 1 ? (
                    <Button 
                      type="primary"
                      size="large"
                      onClick={nextStep}
                      className="next-button"
                      icon={<ArrowRightOutlined />}
                    >
                      Next
                    </Button>
                  ) : (
                    <Button 
                      type="primary"
                      size="large"
                      loading={loading}
                      onClick={onFinish}
                      className="submit-button"
                      icon={<CheckCircleOutlined />}
                    >
                      {loading ? 'Submitting...' : 'Submit Donation'}
                    </Button>
                  )}
                </Col>
              </Row>
            </Form>
          </div>
        </Card>
      </div>
      <FloatingDonate onlyOnPath="/donate-now" />
    </Layout>
    )
  );
};

export default DonateNow;