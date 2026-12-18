import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  message, Spin, Card, Timeline, Tag, Button, Result, Modal, Checkbox, 
  Steps, Alert, Progress, Tooltip, Collapse, Divider, Space, Statistic, Row, Col 
} from "antd";
import { 
  CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined, 
  FileTextOutlined, InfoCircleOutlined, SafetyCertificateOutlined,
  TeamOutlined, GlobalOutlined, PhoneOutlined, MailOutlined,
  EnvironmentOutlined, CalendarOutlined, IdcardOutlined,
  BarChartOutlined, RocketOutlined, SyncOutlined
} from "@ant-design/icons";
import Layout from "../components/Layout.jsx";
import APMap from "../components/APMap.jsx";
import "../styles/ApplyNGO.css";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "../redux/features/userSlice.jsx";
import { useNavigate } from "react-router-dom";
// City is auto-detected from coordinates; manual list not needed
// import { cities } from '../Data/data.jsx';
import cityLocations from '../Data/cityLocations.jsx';

const { Step } = Steps;
const { Panel } = Collapse;

const ApplyNGO = () => {
  const [formData, setFormData] = useState({
    ngoName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    registrationNumber: "",
    description: "",
    website: "",
    establishedYear: "",
    areasOfFocus: [],
    latitude: "",
    longitude: "",
  });

  const [cityManuallySelected, setCityManuallySelected] = useState(false);

  const [loading, setLoading] = useState(false);
  const [checkingApplication, setCheckingApplication] = useState(true);
  const [existingApplication, setExistingApplication] = useState(null);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [formProgress, setFormProgress] = useState(0);
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const navigate = useNavigate();
  
  const focusAreas = [
    "Hunger Relief", "Food Distribution", "Community Kitchens",
    "Food Rescue", "Nutrition Programs", "School Meal Programs",
    "Emergency Food Supply", "Food Waste Management", "Agricultural Support",
    "Food Education", "Sustainable Farming", "Child Nutrition"
  ];

  const termsAndConditions = [
    {
      title: "Partnership Commitment",
      content: "By joining as an NGO partner, you commit to actively participate in hunger relief efforts and maintain regular food distribution activities.",
      icon: <TeamOutlined />
    },
    {
      title: "Food Safety Standards",
      content: "All partner NGOs must adhere to food safety and hygiene standards as prescribed by FSSAI and local health authorities.",
      icon: <SafetyCertificateOutlined />
    },
    {
      title: "Regular Reporting",
      content: "NGOs are required to submit monthly reports detailing food distribution activities, beneficiaries served, and impact metrics.",
      icon: <BarChartOutlined />
    },
    {
      title: "Transparent Operations",
      content: "Partners must maintain transparency in operations and provide accurate information about food distribution and utilization.",
      icon: <GlobalOutlined />
    },
    {
      title: "No Discrimination",
      content: "Food distribution must be conducted without discrimination based on religion, caste, gender, or socioeconomic status.",
      icon: <TeamOutlined />
    },
    {
      title: "Data Sharing",
      content: "NGOs agree to share necessary data for monitoring, evaluation, and impact assessment purposes.",
      icon: <BarChartOutlined />
    },
    {
      title: "Compliance with Laws",
      content: "Partners must comply with all applicable laws and regulations related to food distribution and NGO operations.",
      icon: <SafetyCertificateOutlined />
    },
    {
      title: "Quality Maintenance",
      content: "NGOs must ensure that distributed food maintains nutritional quality and is fit for consumption.",
      icon: <SafetyCertificateOutlined />
    },
    {
      title: "Termination Clause",
      content: "The partnership may be terminated if the NGO fails to meet commitment standards or violates terms of agreement.",
      icon: <CloseCircleOutlined />
    },
    {
      title: "Verification Process",
      content: "All provided information will be verified, and any false information may lead to immediate rejection or termination.",
      icon: <InfoCircleOutlined />
    }
  ];

  useEffect(() => {
    calculateProgress();
  }, [formData, acceptedTerms]);

  const calculateProgress = () => {
    let filledFields = 0;
    // include latitude & longitude in progress (now 11 fields)
    const totalFields = 11; 
    
    if (formData.ngoName.trim()) filledFields++;
    if (formData.email.trim()) filledFields++;
    if (formData.phone.trim()) filledFields++;
    if (formData.address.trim()) filledFields++;
    if (formData.city) filledFields++;
    if (formData.registrationNumber.trim()) filledFields++;
    if (formData.description.trim() && formData.description.length >= 300) filledFields++;
    if (formData.areasOfFocus.length > 0) filledFields++;
    if (acceptedTerms) filledFields++;
  if (formData.latitude !== "" && formData.longitude !== "") filledFields += 2;
    
    const progress = Math.round((filledFields / totalFields) * 100);
    setFormProgress(progress);
  };

  useEffect(() => {
    checkExistingApplication();
  }, []);

  // Prefill official email from logged-in user and lock it from editing
  useEffect(() => {
    if (user && user.email) {
      setFormData((prev) => ({ ...prev, email: user.email }));
      if (errors.email) {
        setErrors((prev) => ({ ...prev, email: "" }));
      }
    }
  }, [user]);

  // Redirect admin users to admin NGO requests page
  useEffect(() => {
    if (user && user.isAdmin) {
      navigate('/admin/NGORequests', { replace: true });
    }
  }, [user, navigate]);

  const validateStep = (step) => {
    const newErrors = {};

    switch (step) {
      case 0: 
        if (!formData.ngoName.trim()) {
          newErrors.ngoName = "NGO name is required";
        } else if (formData.ngoName.trim().length < 2) {
          newErrors.ngoName = "NGO name must be at least 2 characters";
        }
        
        if (!formData.registrationNumber.trim()) {
          newErrors.registrationNumber = "Registration number is required";
        }
        
        if (!formData.city.trim()) {
          newErrors.city = "City is auto-detected from location. Set latitude/longitude (use My Location) to populate it.";
        }

        if (formData.establishedYear) {
          const year = parseInt(formData.establishedYear);
          const currentYear = new Date().getFullYear();
          if (year < 1900 || year > currentYear) {
            newErrors.establishedYear = `Please enter a valid year between 1900 and ${currentYear}`;
          }
        }

        // Latitude & Longitude validation
        if (formData.latitude === "" || formData.latitude === null || formData.latitude === undefined) {
          newErrors.latitude = "Please provide latitude (use My Location or pick on map)";
        } else {
          const lat = parseFloat(formData.latitude);
          if (Number.isNaN(lat) || lat < -90 || lat > 90) {
            newErrors.latitude = "Latitude must be a number between -90 and 90";
          }
        }

        if (formData.longitude === "" || formData.longitude === null || formData.longitude === undefined) {
          newErrors.longitude = "Please provide longitude (use My Location or pick on map)";
        } else {
          const lon = parseFloat(formData.longitude);
          if (Number.isNaN(lon) || lon < -180 || lon > 180) {
            newErrors.longitude = "Longitude must be a number between -180 and 180";
          }
        }
        break;

      case 1: 
        if (!formData.email.trim()) {
          newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
          newErrors.email = "Email is invalid";
        }
        
        if (!formData.phone.trim()) {
          newErrors.phone = "Phone number is required";
        } else if (!/^\d{10}$/.test(formData.phone)) {
          newErrors.phone = "Phone number must be exactly 10 digits";
        }
        
        if (!formData.address.trim()) {
          newErrors.address = "Address is required";
        }

        if (formData.website && !/^https?:\/\/.+\.+.+/.test(formData.website)) {
          newErrors.website = "Please enter a valid website URL (http:// or https://)";
        }
        break;

      case 2:
        if (formData.areasOfFocus.length === 0) {
          newErrors.areasOfFocus = "Please select at least one focus area";
        }
        
        if (!formData.description.trim()) {
          newErrors.description = "Description is required";
        } else if (formData.description.length < 300) {
          newErrors.description = "Description must be at least 300 characters";
        }
        break;

      default:
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkExistingApplication = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setCheckingApplication(false);
        message.error("Please login to apply as NGO");
        navigate("/login");
        return;
      }

      const res = await axios.get("/api/v1/user/my-ngo-application", {
        headers: { 
          Authorization: "Bearer " + token,
        }
      });
      
      if (res.data.success && res.data.data) {
        setExistingApplication(res.data.data);
        setApplicationSubmitted(true);
      } else {
        setExistingApplication(null);
        setApplicationSubmitted(false);
      }
    } catch (error) {
      if (error.response?.status === 404) {
        setExistingApplication(null);
        setApplicationSubmitted(false);
      } else if (error.response?.status === 401) {
        message.error("Please login again");
        localStorage.removeItem("token");
        navigate("/login");
      } else {
        if (error.response?.status !== 404) {
          message.error("Error checking application status");
        }
        setExistingApplication(null);
        setApplicationSubmitted(false);
      }
    } finally {
      setCheckingApplication(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Email is sourced from logged-in user and is non-editable
    if (name === "email") return;
    setFormData({ 
      ...formData, 
      [name]: value 
    });
    
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 10) {
      setFormData({ 
        ...formData, 
        phone: value 
      });
      
      if (errors.phone) {
        setErrors({ ...errors, phone: "" });
      }
    }
  };

  const handleFocusAreaChange = (area) => {
    const updatedAreas = formData.areasOfFocus.includes(area)
      ? formData.areasOfFocus.filter(a => a !== area)
      : [...formData.areasOfFocus, area];
    
    setFormData({ ...formData, areasOfFocus: updatedAreas });
    
    if (errors.areasOfFocus && updatedAreas.length > 0) {
      setErrors({ ...errors, areasOfFocus: "" });
    }
  };

  // Map is read-only; selection changes come from My Location or on-map nudge controls
  const handleLocationSelect = (loc) => {
    if (!loc) return;
    const lat = loc.lat;
    const lng = loc.lng ?? loc.lon ?? loc.longitude;
    if (typeof lat === 'number' && typeof lng === 'number') {
      setFormData(prev => ({ ...prev, latitude: lat, longitude: lng }));
      setCityManuallySelected(false);
      if (errors.latitude || errors.longitude) {
        setErrors(prev => ({ ...prev, latitude: "", longitude: "" }));
      }
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      message.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
  setFormData(prev => ({ ...prev, latitude: latitude, longitude: longitude }));
  // reset manual city selection so auto-detect can run for new coords
  setCityManuallySelected(false);
        message.success('Using detected location');
      },
      (err) => {
        message.error('Unable to access your location');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };


  // Haversine distance in kilometers between two lat/lon points
  const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371; // Earth radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Find nearest city from cityLocations and auto-fill if user hasn't manually chosen a city
  useEffect(() => {
    const lat = parseFloat(formData.latitude);
    const lon = parseFloat(formData.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return;
    if (cityManuallySelected) return; // don't overwrite user's choice

    let nearest = null;
    let minDist = Infinity;
    for (const c of cityLocations) {
      if (c && typeof c.lat === 'number' && typeof c.lon === 'number') {
        const d = haversineDistanceKm(lat, lon, c.lat, c.lon);
        if (d < minDist) {
          minDist = d;
          nearest = c;
        }
      }
    }

    if (nearest && nearest.name && nearest.name !== formData.city) {
      setFormData(prev => ({ ...prev, city: nearest.name }));
      // leave cityManuallySelected as false because this was auto-set
    }
  }, [formData.latitude, formData.longitude, cityManuallySelected]);

const validateForm = () => {
  const newErrors = {};

  if (!formData.ngoName?.trim()) newErrors.ngoName = "NGO name is required";
  else if (formData.ngoName.trim().length < 2) newErrors.ngoName = "NGO name must be at least 2 characters";
  
  if (!formData.email?.trim()) newErrors.email = "Email is required";
  else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Email is invalid";
  
  if (!formData.phone?.trim()) newErrors.phone = "Phone number is required";
  else if (!/^\d{10}$/.test(formData.phone)) newErrors.phone = "Phone number must be 10 digits";
  
  if (!formData.address?.trim()) newErrors.address = "Address is required";
  if (!formData.city) newErrors.city = "City is auto-detected from location. Set latitude/longitude (use My Location) to populate it.";
  if (!formData.registrationNumber?.trim()) newErrors.registrationNumber = "Registration number is required";
  
  if (!formData.description?.trim()) newErrors.description = "Description is required";
  else if (formData.description.length < 300) newErrors.description = "Description must be at least 300 characters";
  
  if (formData.website && formData.website.trim() && !/^https?:\/\/.+\.+.+/.test(formData.website)) {
    newErrors.website = "Please enter a valid website URL starting with http:// or https://";
  }

  if (formData.establishedYear && formData.establishedYear.trim()) {
    const year = parseInt(formData.establishedYear);
    const currentYear = new Date().getFullYear();
    if (isNaN(year) || year < 1900 || year > currentYear) {
      newErrors.establishedYear = `Please enter a valid year between 1900 and ${currentYear}`;
    }
  }

  // Latitude & Longitude validation
  if (formData.latitude === "" || formData.latitude === null || formData.latitude === undefined) {
    newErrors.latitude = "Latitude is required";
  } else if (Number.isNaN(parseFloat(formData.latitude)) || parseFloat(formData.latitude) < -90 || parseFloat(formData.latitude) > 90) {
    newErrors.latitude = "Latitude must be a number between -90 and 90";
  }

  if (formData.longitude === "" || formData.longitude === null || formData.longitude === undefined) {
    newErrors.longitude = "Longitude is required";
  } else if (Number.isNaN(parseFloat(formData.longitude)) || parseFloat(formData.longitude) < -180 || parseFloat(formData.longitude) > 180) {
    newErrors.longitude = "Longitude must be a number between -180 and 180";
  }

  if (!formData.areasOfFocus || formData.areasOfFocus.length === 0) {
    newErrors.areasOfFocus = "Please select at least one focus area";
  }

  if (!acceptedTerms) {
    newErrors.terms = "You must accept the terms and conditions to submit the application";
  }

  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  
  if (!validateForm()) {
    message.error("Please fix the errors before submitting");
    return;
  }

  setLoading(true);
  try {
    const submitData = {
      ngoName: formData.ngoName.trim(),
      email: formData.email.toLowerCase().trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      city: formData.city,
      registrationNumber: formData.registrationNumber.trim(),
      description: formData.description.trim(),
      website: formData.website.trim() || "", // Keep as empty string instead of undefined
      areasOfFocus: formData.areasOfFocus,
      latitude: formData.latitude !== "" && formData.latitude !== null ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude !== "" && formData.longitude !== null ? parseFloat(formData.longitude) : null,
    };

    if (formData.establishedYear && formData.establishedYear.trim()) {
      submitData.establishedYear = parseInt(formData.establishedYear);
    }

    const token = localStorage.getItem("token");
    if (!token) {
      message.error("Please login again");
      navigate("/login");
      return;
    }

    const res = await axios.post("/api/v1/user/apply-ngo", submitData, {
      headers: { 
        Authorization: "Bearer " + token,
        "Content-Type": "application/json"
      },
      timeout: 10000 
    });
    
    if (res.data.success) {
      setExistingApplication(res.data.data);
      setApplicationSubmitted(true);
      setShowSuccessAnimation(true);
      message.success('Application submitted successfully!');
      
      if (user) {
        dispatch(setUser({
          ...user,
          hasAppliedForNGO: true,
          ngoStatus: 'pending'
        }));
      }
      
      await refreshUserData();
      
      setTimeout(() => setShowSuccessAnimation(false), 3000);
    }
  } catch (error) {
    console.error("❌ Error submitting application:", error);
    if (error.response) {
      console.error("Response data:", error.response.data);
      console.error("Response status:", error.response.status);
      
      if (error.response.data?.message) {
        message.error(`Server Error: ${error.response.data.message}`);
      } else if (error.response.data?.errors) {
        const backendErrors = error.response.data.errors;
        message.error("Validation Errors: " + backendErrors.join(", "));
      } else if (error.response.data?.missingFields) {
        message.error(`Missing fields: ${error.response.data.missingFields.join(', ')}`);
      } else {
        message.error(`Server responded with error: ${error.response.status}`);
      }
    } else if (error.request) {
      console.error("No response received:", error.request);
      message.error("No response from server. Please check your connection.");
    } else {
      console.error("Request setup error:", error.message);
      message.error("Request failed: " + error.message);
    }
  } finally {
    setLoading(false);
  }
};

  const refreshUserData = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const userRes = await axios.get("/api/v1/user/getUserData", {
        headers: { 
          Authorization: "Bearer " + token
        }
      });
      
      if (userRes.data.success) {
        dispatch(setUser(userRes.data.data));
        localStorage.setItem("user", JSON.stringify(userRes.data.data));
      }
    } catch (error) {
      console.error("Error refreshing user data:", error);
    }
  };

  const handleNewApplication = () => {
    setApplicationSubmitted(false);
    setExistingApplication(null);
    setAcceptedTerms(false);
    setCurrentStep(0);
    setFormData({
      ngoName: "",
      email: user?.email || "",
      phone: "",
      address: "",
      city: "",
      registrationNumber: "",
      description: "",
      website: "",
      establishedYear: "",
      areasOfFocus: [],
    });
  };

  const showTermsModal = () => {
    setTermsModalVisible(true);
  };

  const handleTermsAccept = () => {
    setAcceptedTerms(true);
    setTermsModalVisible(false);
    message.success('Terms and conditions accepted');
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
    } else {
      message.error('Please fix the errors before proceeding');
      const firstErrorElement = document.querySelector('.error');
      if (firstErrorElement) {
        firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
  };

  const TermsAndConditionsModal = () => (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px' }}>
          <FileTextOutlined style={{ color: '#1890ff' }} />
          Terms and Conditions for NGO Partnership
        </div>
      }
      open={termsModalVisible}
      onCancel={() => setTermsModalVisible(false)}
      footer={[
        <Button key="cancel" onClick={() => setTermsModalVisible(false)}>
          Cancel
        </Button>,
        <Button key="accept" type="primary" onClick={handleTermsAccept} icon={<CheckCircleOutlined />}>
          Accept Terms & Conditions
        </Button>,
      ]}
      width={900}
      style={{ top: 20 }}
      styles={{
        body: { 
          maxHeight: '70vh', 
          overflowY: 'auto' 
        }
      }}
    >
      <div className="terms-modal-content">
        <Alert
          message="Important Notice"
          description="Please read all terms carefully before accepting. These terms govern your partnership with our platform."
          type="info"
          showIcon
          style={{ marginBottom: 20 }}
        />
        
        <div className="terms-list">
          {termsAndConditions.map((term, index) => (
            <div key={index} className="term-item">
              <div className="term-header">
                <span className="term-icon">{term.icon}</span>
                <h4>{term.title}</h4>
              </div>
              <p>{term.content}</p>
            </div>
          ))}
        </div>

        <Divider />

        <div className="terms-acknowledgement">
          <div className="acknowledgement-box">
            <h4>📝 Declaration</h4>
            <p>
              By accepting these terms, I declare that all information provided in this application is true and accurate to the best of my knowledge. 
              I understand that any false information may lead to rejection of the application or termination of partnership.
            </p>
            <p>
              I agree to abide by all the terms and conditions mentioned above and understand my responsibilities as an NGO partner in the fight against hunger.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );

  const steps = [
    {
      title: 'Basic Info',
      icon: <IdcardOutlined />
    },
    {
      title: 'Contact Details',
      icon: <MailOutlined />
    },
    {
      title: 'Focus Areas',
      icon: <BarChartOutlined />
    },
    {
      title: 'Review & Submit',
      icon: <RocketOutlined />
    }
  ];

const ApplicationStatusSection = () => {
  const applicationData = existingApplication;
  
  if (!applicationData) return null;

  const getStatusConfig = (status) => {
    const configs = {
      pending: {
        title: "Application Under Review",
        subtitle: "Your NGO application is being reviewed by our team. We'll notify you once a decision is made.",
        icon: <ClockCircleOutlined />,
        color: "orange",
        status: "info",
        description: "Typically takes 3-5 business days"
      },
      approved: {
        title: "Application Approved!",
        subtitle: "Congratulations! Your NGO has been approved. You can now access NGO features.",
        icon: <CheckCircleOutlined />,
        color: "green",
        status: "success",
        description: "Welcome to our partner network"
      },
      rejected: {
        title: "Application Rejected",
        subtitle: "Your NGO application was not approved. You can submit a new application with corrections.",
        icon: <CloseCircleOutlined />,
        color: "red",
        status: "error",
        description: "Please review the feedback below"
      }
    };
    return configs[status] || configs.pending;
  };

  const statusConfig = getStatusConfig(applicationData.status);

  const timelineItems = [
    {
      color: 'green',
      dot: <CheckCircleOutlined />,
      children: (
        <div>
          <p><strong>Application Submitted</strong></p>
          <p>{new Date(applicationData.createdAt).toLocaleDateString('en-IN', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}</p>
        </div>
      ),
    }
  ];

  if (applicationData.reviewedAt) {
    timelineItems.push({
      color: applicationData.status === 'approved' ? 'green' : 'red',
      dot: applicationData.status === 'approved' ? <CheckCircleOutlined /> : <CloseCircleOutlined />,
      children: (
        <div>
          <p><strong>Application {applicationData.status === 'approved' ? 'Approved' : 'Rejected'}</strong></p>
          <p>{new Date(applicationData.reviewedAt).toLocaleDateString('en-IN', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</p>
        </div>
      ),
    });
  }

  return (
    <div className="application-status-section">
      <Card>
        <Result
          icon={React.cloneElement(statusConfig.icon, { 
            style: { fontSize: '72px', color: statusConfig.color } 
          })}
          status={statusConfig.status}
          title={statusConfig.title}
          subTitle={
            <div>
              <p>{statusConfig.subtitle}</p>
              <p style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
                {statusConfig.description}
              </p>
            </div>
          }
            extra={[
            applicationData.status === 'pending' && (
              // Refresh the application status in-place instead of navigating to home
              <Button type="primary" key="refresh" onClick={checkExistingApplication} icon={<SyncOutlined />}>
                Refresh Status
              </Button>
            ),
            applicationData.status === 'approved' && (
              <Button type="primary" key="dashboard" onClick={() => navigate('/ngo/dashboard')}>
                Go to NGO Dashboard
              </Button>
            ),
            applicationData.status === 'rejected' && (
              <Button type="primary" key="reapply" onClick={handleNewApplication}>
                Apply Again
              </Button>
            ),
            <Button key="back-home" onClick={() => navigate('/')}> {/* ✅ FIXED: Changed key to "back-home" */}
              Back to Home
            </Button>
          ]}
        />

        <Divider />

        <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
          <Col xs={24} sm={8}>
            <Statistic 
              title="Application ID" 
              value={applicationData._id?.slice(-8) || 'N/A'} 
              prefix={<IdcardOutlined />}
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic 
              title="NGO Name" 
              value={applicationData.ngoName} 
              prefix={<TeamOutlined />}
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic 
              title="Status" 
              value={applicationData.status} 
              valueStyle={{ color: statusConfig.color }}
              prefix={statusConfig.icon}
            />
          </Col>
        </Row>

        <Timeline items={timelineItems} />

        {applicationData.status === 'rejected' && applicationData.rejectionReason && (
          <Alert
            message="Rejection Reason"
            description={applicationData.rejectionReason}
            type="error"
            showIcon
            style={{ marginTop: '20px' }}
          />
        )}

        {applicationData.status === 'pending' && (
          <div className="review-process-info">
            <h4>🕒 Application Review Process</h4>
            <p>Our team typically reviews applications within 3-5 business days. You'll receive a notification once your application is reviewed.</p>
            <p><strong>Application ID:</strong> {applicationData._id}</p>
          </div>
        )}
      </Card>
    </div>
  );
};

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="form-section">
            <h3>🏢 Basic Information</h3>
            <Alert
              message="Organization Details"
              description="Please provide your NGO's official registration details"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="ngoName">
                  NGO Name *
                  <Tooltip title="Official registered name of your organization">
                    <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                  </Tooltip>
                </label>
                <input
                  type="text"
                  id="ngoName"
                  name="ngoName"
                  value={formData.ngoName}
                  onChange={handleChange}
                  className={errors.ngoName ? "error" : ""}
                  placeholder="Enter your NGO's official name"
                  disabled={loading}
                />
                {errors.ngoName && <span className="error-text">{errors.ngoName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="registrationNumber">
                  Registration Number *
                  <Tooltip title="Government issued registration number">
                    <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                  </Tooltip>
                </label>
                <input
                  type="text"
                  id="registrationNumber"
                  name="registrationNumber"
                  value={formData.registrationNumber}
                  onChange={handleChange}
                  className={errors.registrationNumber ? "error" : ""}
                  placeholder="e.g., 123456789"
                  disabled={loading}
                />
                {errors.registrationNumber && <span className="error-text">{errors.registrationNumber}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="establishedYear">
                  Year Established
                  <Tooltip title="Year when your NGO was officially registered">
                    <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                  </Tooltip>
                </label>
                <input
                  type="number"
                  id="establishedYear"
                  name="establishedYear"
                  value={formData.establishedYear}
                  onChange={handleChange}
                  className={errors.establishedYear ? "error" : ""}
                  placeholder="e.g., 2010"
                  min="1900"
                  max={new Date().getFullYear()}
                  disabled={loading}
                />
                {errors.establishedYear && <span className="error-text">{errors.establishedYear}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="city">
                  City 
                  <Tooltip title="City is detected from latitude/longitude. Use 'My Location' or adjust coordinates on the map.">
                    <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                  </Tooltip>
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  readOnly
                  disabled
                  className={errors.city ? "error" : ""}
                  placeholder="Auto-detected"
                />
                {errors.city && <span className="error-text">{errors.city}</span>}
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>NGO Location (Latitude / Longitude)</label>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '8px' }}>
                  <input
                    type="number"
                    step="any"
                    name="latitude"
                    value={formData.latitude}
                    onChange={handleChange}
                    placeholder="Latitude"
                    className={errors.latitude ? 'error' : ''}
                    disabled={loading}
                    style={{ flex: 1 }}
                  />
                  <input
                    type="number"
                    step="any"
                    name="longitude"
                    value={formData.longitude}
                    onChange={handleChange}
                    placeholder="Longitude"
                    className={errors.longitude ? 'error' : ''}
                    disabled={loading}
                    style={{ flex: 1 }}
                  />
                  <Button onClick={useMyLocation} disabled={loading} size="middle">
                    My Location
                  </Button>
                </div>
                {errors.latitude && <span className="error-text">{errors.latitude}</span>}
                {errors.longitude && <span className="error-text">{errors.longitude}</span>}

                <div style={{ height: '260px', marginTop: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                  <APMap
                    selectedPosition={formData.latitude && formData.longitude ? { lat: parseFloat(formData.latitude), lng: parseFloat(formData.longitude) } : null}
                    onSelect={handleLocationSelect}
                    cityLocations={cityLocations}
                    mapFilteredCities={[]}
                    readOnly={true}
                  />
                </div>
                <div style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
                  Tip: The map is read-only. Set latitude/longitude manually, use My Location, or nudge with arrows to adjust.
                </div>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="form-section">
            <h3>📞 Contact Information</h3>
            <Alert
              message="Communication Channels"
              description="Provide official contact details for coordination"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="email">
                  Official Email *
                  <Tooltip title="Primary email for official communication">
                    <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                  </Tooltip>
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={errors.email ? "error" : ""}
                  placeholder="contact@yourngo.org"
                  readOnly
                  disabled
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
                {!errors.email && (
                  <span style={{color: '#666', fontSize: '12px', display: 'block', marginTop: '4px'}}>
                    The user's email is sourced from your account and cannot be changed here. For any queries, contact admin.
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="phone">
                  Phone Number *
                  <Tooltip title="10-digit mobile number for urgent communications">
                    <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                  </Tooltip>
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handlePhoneChange}
                  className={errors.phone ? "error" : ""}
                  placeholder="10-digit phone number"
                  maxLength="10"
                  disabled={loading}
                />
                {errors.phone && <span className="error-text">{errors.phone}</span>}
                {formData.phone && formData.phone.length === 10 && (
                  <span style={{color: 'green', fontSize: '12px', display: 'block', marginTop: '4px'}}>
                    ✓ Valid phone number
                  </span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="website">
                Website
                <Tooltip title="Your NGO's official website (if available)">
                  <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                </Tooltip>
              </label>
              <input
                type="url"
                id="website"
                name="website"
                value={formData.website}
                onChange={handleChange}
                className={errors.website ? "error" : ""}
                placeholder="https://yourngo.org"
                disabled={loading}
              />
              {errors.website && <span className="error-text">{errors.website}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="address">
                Full Address *
                <Tooltip title="Complete postal address of your organization">
                  <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                </Tooltip>
              </label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className={errors.address ? "error" : ""}
                placeholder="Enter your complete address with landmark"
                rows="3"
                disabled={loading}
              />
              {errors.address && <span className="error-text">{errors.address}</span>}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="form-section">
            <h3>🎯 Food & Hunger Management Focus</h3>
            <Alert
              message="Areas of Expertise"
              description="Select the focus areas that match your NGO's activities"
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            
            <div className="form-group">
              <label>
                Areas of Focus *
                <Tooltip title="Select all areas where your NGO actively works">
                  <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                </Tooltip>
              </label>
              <div className="focus-areas-grid">
                {focusAreas.map(area => (
                  <label key={area} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.areasOfFocus.includes(area)}
                      onChange={() => handleFocusAreaChange(area)}
                      disabled={loading}
                    />
                    <span className="checkmark"></span>
                    {area}
                  </label>
                ))}
              </div>
              {errors.areasOfFocus && <span className="error-text">{errors.areasOfFocus}</span>}
              <div className="selected-count">
                Selected: {formData.areasOfFocus.length} of {focusAreas.length}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">
                NGO Description & Mission *
                <Tooltip title="Detailed description of your NGO's work in hunger relief">
                  <InfoCircleOutlined style={{ marginLeft: '4px', color: '#1890ff' }} />
                </Tooltip>
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                className={errors.description ? "error" : ""}
                placeholder="Describe your NGO's mission, food distribution activities, impact stories, and future plans in hunger relief (minimum 300 characters)"
                rows="6"
                disabled={loading}
              />
              <div className="character-count">
                {formData.description.length}/300 characters minimum
                {formData.description.length >= 300 ? (
                  <span style={{color: 'green', marginLeft: '10px'}}>✓ Minimum reached</span>
                ) : (
                  <span style={{color: 'orange', marginLeft: '10px'}}>✗ Minimum not reached</span>
                )}
              </div>
              {errors.description && <span className="error-text">{errors.description}</span>}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="form-section">
            <h3>📋 Review & Submit</h3>
            <Alert
              message="Final Review"
              description="Please review all information before submitting your application"
              type="warning"
              showIcon
              style={{ marginBottom: '16px' }}
            />

            <Card title="Application Summary" style={{ marginBottom: '20px' }}>
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <p><strong>NGO Name:</strong> {formData.ngoName}</p>
                  <p><strong>Registration No:</strong> {formData.registrationNumber}</p>
                  <p><strong>City:</strong> {formData.city}</p>
                  <p><strong>Latitude:</strong> {formData.latitude || 'N/A'}</p>
                  <p><strong>Longitude:</strong> {formData.longitude || 'N/A'}</p>
                </Col>
                <Col span={12}>
                  <p><strong>Email:</strong> {formData.email}</p>
                  <p><strong>Phone:</strong> {formData.phone}</p>
                  <p><strong>Focus Areas:</strong> {formData.areasOfFocus.join(', ')}</p>
                </Col>
              </Row>
              <p><strong>Description Preview:</strong></p>
              <div style={{ 
                background: '#f5f5f5', 
                padding: '12px', 
                borderRadius: '6px',
                maxHeight: '100px',
                overflowY: 'auto'
              }}>
                {formData.description || 'No description provided'}
              </div>
            </Card>

            <div className="form-section">
              <h3>✅ Terms and Conditions</h3>
              
              <div className="terms-acceptance">
                <Checkbox
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  disabled={loading}
                >
                  I have read and accept the Terms and Conditions for NGO Partnership
                </Checkbox>
                
                <Button 
                  type="link" 
                  onClick={showTermsModal}
                  icon={<FileTextOutlined />}
                  style={{ marginLeft: '10px' }}
                >
                  Read Terms and Conditions
                </Button>
                
                {errors.terms && <span className="error-text" style={{display: 'block', marginTop: '8px'}}>{errors.terms}</span>}
              </div>

              <Collapse ghost style={{ marginTop: '16px' }}>
                <Panel header="Key Terms Summary" key="1">
                  <ul>
                    <li>✅ Commitment to regular food distribution activities</li>
                    <li>✅ Adherence to food safety standards (FSSAI)</li>
                    <li>✅ Monthly reporting requirements</li>
                    <li>✅ Transparent operations and no discrimination</li>
                    <li>✅ Data sharing for impact assessment</li>
                    <li>✅ Compliance with all applicable laws</li>
                  </ul>
                </Panel>
              </Collapse>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (checkingApplication) {
    return (
      <Layout>
        <div className="loading-container">
          <Spin size="large" />
          <p style={{ marginTop: 16, fontSize: '16px', color: '#666' }}>
            Checking your application status...
          </p>
        </div>
      </Layout>
    );
  }

  if (existingApplication || applicationSubmitted) {
    return (
      <Layout>
        <div className="apply-ngo-container">
          <div className="apply-ngo-header">
            <h1>NGO Application Status</h1>
            <p>Track your partnership application progress</p>
          </div>
          <ApplicationStatusSection />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="apply-ngo-container">
        {showSuccessAnimation && (
          <div className="success-animation-overlay">
            <div className="success-animation">
              <CheckCircleOutlined style={{ fontSize: '64px', color: '#52c41a' }} />
              <h2>Application Submitted Successfully!</h2>
              <p>Your NGO application has been received and is under review</p>
            </div>
          </div>
        )}
        
        <div className="apply-ngo-header">
          <h1>Apply to Become a Food Partner NGO</h1>
          <p>Join our network and help fight hunger in Andhra Pradesh</p>
        </div>

        <div className="apply-ngo-form-container">
          {/* Progress Bar */}
          <div className="progress-section">
            <div className="progress-header">
              <h3>Application Progress</h3>
              <span>{formProgress}% Complete</span>
            </div>
            <Progress 
              percent={formProgress} 
              strokeColor={{
                '0%': '#108ee9',
                '100%': '#87d068',
              }}
              showInfo={false}
            />
            <Steps current={currentStep} className="form-steps">
              {steps.map((step, index) => (
                <Step key={index} title={step.title} icon={step.icon} />
              ))}
            </Steps>
          </div>

          <form onSubmit={handleSubmit} className="apply-ngo-form">
            {renderStepContent()}

            <div className="form-actions">
              {currentStep > 0 && (
                <Button 
                  onClick={prevStep}
                  disabled={loading}
                  size="large"
                >
                  Previous
                </Button>
              )}
              
              {currentStep < steps.length - 1 ? (
                <Button 
                  type="primary" 
                  onClick={nextStep}
                  disabled={loading}
                  size="large"
                >
                  Next
                </Button>
              ) : (
                <Button 
                  type="primary" 
                  htmlType="submit"
                  disabled={loading || !acceptedTerms}
                  size="large"
                  icon={<RocketOutlined />}
                  loading={loading}
                >
                  {loading ? "Submitting..." : "Submit Application"}
                </Button>
              )}
            </div>

            <div className="form-footer">
              <p>* Required fields</p>
              <p>⏰ We typically respond to applications within 3-5 business days</p>
              <p>🔍 <strong>Note:</strong> All information provided will be verified during the approval process</p>
            </div>
          </form>
        </div>

        {/* Terms and Conditions Modal */}
        <TermsAndConditionsModal />
      </div>
    </Layout>
  );
};

export default ApplyNGO;