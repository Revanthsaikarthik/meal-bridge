import React, { useState } from "react";
import "../styles/Login.css";
import { Form, Input, message, Spin } from "antd";
import { useDispatch } from "react-redux";
import { showLoading, hideLoading } from "../redux/features/alertSlice";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { 
  EyeOutlined, 
  EyeInvisibleOutlined, 
  MailOutlined, 
  LockOutlined,
  UserOutlined,
  ArrowLeftOutlined,
  InfoCircleOutlined,
  TeamOutlined,
  RocketOutlined,
  HeartOutlined
} from "@ant-design/icons";
import loginImage from "../assets/logo.jpeg";//https://c8.alamy.com/comp/W09MY1/poor-children-at-a-food-distribution-camp-in-new-delhi-india-W09MY1.jpg

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form] = Form.useForm();

  const onfinishHandler = async (values) => {
  try {
    setIsLoading(true);
    dispatch(showLoading());
    const res = await axios.post("/api/v1/user/login", values);
    
    dispatch(hideLoading());
    
    if (res.data?.success) {
      const isBlocked = (res.data.user || res.data.data)?.isBlocked || false;
      
      if (isBlocked) {
        message.error({
          content: "Your account has been blocked. Please contact administrator.",
          duration: 5,
          style: {
            marginTop: '20vh',
          }
        });
        setIsLoading(false);
        return;
      }
      
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
      }
      
      const loggedInUser = res.data.user || res.data.data;
      if (loggedInUser) {
        localStorage.setItem("user", JSON.stringify(loggedInUser));
      }
      
      message.success({
        content: "Login Successful! Welcome back!",
        duration: 2,
        style: {
          marginTop: '20vh',
        }
      });
      
      setTimeout(() => {
        navigate(loggedInUser?.isAdmin ? "/admin/dashboard" : "/", { replace: true });
      }, 1000);
    } else {
      message.error({
        content: res.data?.message || "Login failed",
        duration: 3,
      });
      setIsLoading(false);
    }
  } catch (error) {
    dispatch(hideLoading());
    setIsLoading(false);
    console.log("Login error details:", error);
    
    if (error.response?.status === 403) {
      if (error.response?.data?.isBlocked || error.response?.data?.message?.includes('blocked')) {
        const blockReason = error.response?.data?.blockReason || "Violation of terms of service";
        message.error({
          content: `Your account has been blocked. Reason: ${blockReason}`,
          duration: 6,
          style: {
            marginTop: '20vh',
          }
        });
      } else {
        message.error("Access forbidden. Please contact administrator.");
      }
    } else if (error.response?.status === 401) {
      message.error("Invalid email or password");
    } else if (error.response?.status === 404) {
      message.error("Account not found");
    } else if (error.response?.status >= 500) {
      message.error("Server error. Please try again later.");
    } else if (error.code === 'ERR_NETWORK') {
      message.error("Network error. Please check your connection.");
    } else {
      message.error("Something went wrong. Please try again.");
    }
  }
};

  const goToForgotPassword = () => {
    navigate("/forgot-password");
  };

  const goToRegister = () => {
    navigate("/register");
  };

  const goBack = () => {
    navigate(-1);
  };

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  return (
    <div className="home-main-bg">
      {/* Back Button */}
      <button 
        className="back-button"
        onClick={goBack}
      >
        <ArrowLeftOutlined />
      </button>

      <div className="login-container">
        {/* Left side with image */}
        <div className="login-left">
          <div className="image-container">
            <img 
              src={loginImage} 
              alt="Login visual" 
              className="login-image"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'block';
              }}
            />
            {/* Fallback content if image fails to load */}
            <div className="image-fallback">
              <div className="fallback-icon">
                <UserOutlined className="fallback-anticon" />
              </div>
              <h2>Welcome Back!</h2>
              <p>Sign in to continue your journey with Meal Bridge</p>
              <div className="feature-list">
                <div className="feature-item">
                  <span className="feature-dot"></span>
                  Access your personalized dashboard
                </div>
                <div className="feature-item">
                  <span className="feature-dot"></span>
                  Manage your meal preferences
                </div>
                <div className="feature-item">
                  <span className="feature-dot"></span>
                  Track your nutrition goals
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right side with form */}
        <div className="login-right">
          <div className="form-container">
            <Form
              form={form}
              layout="vertical"
              onFinish={onfinishHandler}
              className="login-form"
              size="large"
            >
              <div className="form-header">
                <h2 className="text-center welcome-title">Welcome Back</h2>
                <p className="text-center welcome-subtitle">
                  Sign in to your Meal Bridge account
                </p>
              </div>
              
              {/* Email Input */}
              <Form.Item
                label="Email Address"
                name="email"
                rules={[
                  { 
                    required: true, 
                    message: "Please enter your email address!" 
                  },
                  {
                    type: 'email',
                    message: 'Please enter a valid email address!',
                  }
                ]}
              >
                <Input 
                  prefix={<MailOutlined className="input-icon" />}
                  type="email" 
                  required 
                  placeholder="Enter your email address"
                  className="custom-input"
                  disabled={isLoading}
                />
              </Form.Item>

              {/* Password Input with Eye Toggle */}
              <Form.Item
                label="Password"
                name="password"
                rules={[
                  { 
                    required: true, 
                    message: "Please enter your password!" 
                  },
                  {
                    min: 6,
                    message: 'Password must be at least 6 characters!',
                  }
                ]}
              >
                <Input
                  prefix={<LockOutlined className="input-icon" />}
                  type={passwordVisible ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  className="custom-input"
                  disabled={isLoading}
                  suffix={
                      <button
                        type="button"
                        onClick={togglePasswordVisibility}
                        className="password-toggle"
                        disabled={isLoading}
                      >
                      {passwordVisible ? (
                        <EyeInvisibleOutlined />
                      ) : (
                        <EyeOutlined />
                      )}
                    </button>
                  }
                />
              </Form.Item>

              {/* Remember Me & Forgot Password */}
              <div className="form-options">
                <button
                  className="btn-link forgot-password"
                  type="button"
                  onClick={goToForgotPassword}
                  disabled={isLoading}
                >
                  Forgot Password?
                </button>
              </div>

              {/* Login Button */}
              <button 
                className="btn btn-primary login-button" 
                type="submit"
                disabled={isLoading}
                style={{
                  opacity: isLoading ? 0.6 : 1,
                  cursor: isLoading ? 'not-allowed' : 'pointer'
                }}
              >
                {isLoading ? (
                  <Spin size="small" />
                ) : (
                  "Sign In"
                )}
              </button>

              {/* Divider */}
              <div className="divider">
                <span>New to Meal Bridge?</span>
              </div>

              {/* Register Button */}
              <button
                className="btn-register"
                type="button"
                onClick={goToRegister}
                disabled={isLoading}
              >
                Create New Account
              </button>

              
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;