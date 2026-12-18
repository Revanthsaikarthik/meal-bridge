import React, { useState } from "react";
import "../styles/ForgotPassword.css";
import { Form, Input, message, Spin } from "antd";
import { useDispatch } from "react-redux";
import { setPendingPasswordReset } from "../redux/features/userSlice";
import { showLoading, hideLoading } from "../redux/features/alertSlice";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  EyeOutlined,
  EyeInvisibleOutlined,
  MailOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  ArrowLeftOutlined,
  KeyOutlined
} from "@ant-design/icons";
import loginImage from "../assets/logo.jpeg";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [isLoading, setIsLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [retypePasswordVisible, setRetypePasswordVisible] = useState(false);

  const onFinishHandler = async (values) => {
    try {
      setIsLoading(true);
      dispatch(showLoading());
      // Step 1: request OTP with email; store new password in Redux for next step
      const res = await axios.post("/api/v1/user/forgot-password/otp/request", { email: values.email });
      dispatch(hideLoading());

      if (res.data.success) {
        // Save email + new password to redux and navigate to OTP verify page
        dispatch(setPendingPasswordReset({
          email: values.email.trim(),
          newPassword: (values.newPassword || '').trim(),
          otpSentAt: Date.now()
        }));
        message.success("OTP sent to your email. Please verify it.");
        navigate('/forgot-password/verify-otp');
      } else {
        message.error(res.data.message || "Reset failed. Please try again.");
        setIsLoading(false);
      }
    } catch (error) {
      dispatch(hideLoading());
      setIsLoading(false);

      if (error.response?.status === 404) {
        message.error("No account found with this email");
      } else {
        message.error(error.response?.data?.message || "Something went wrong");
      }
    }
  };

  const goBack = () => {
    navigate(-1);
  };

  const goToLogin = () => {
    navigate("/login");
  };

  const togglePasswordVisibility = () => { setPasswordVisible(!passwordVisible); };
  const toggleRetypePasswordVisibility = () => { setRetypePasswordVisible(!retypePasswordVisible); };

  const resendOtp = async () => {
    const emailVal = form.getFieldValue('email');
    if (!emailVal) return message.error('Enter email first');
    try {
      dispatch(showLoading());
      const res = await axios.post('/api/v1/user/forgot-password/otp/request', { email: emailVal });
      dispatch(hideLoading());
      if (res.data.success) {
        message.success('OTP resent');
      } else {
        message.error(res.data.message || 'Could not resend OTP yet');
      }
    } catch (err) {
      dispatch(hideLoading());
      message.error(err.response?.data?.message || 'Failed to resend OTP');
    }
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
        <div className="login-left">
          <div className="image-container">
            <img
              src={loginImage}
              alt="Forgot Password visual"
              className="login-image"
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "block";
              }}
            />
            <div className="image-fallback">
              <div className="fallback-icon">
                <KeyOutlined className="fallback-anticon" />
              </div>
              <h2>Reset Your Password</h2>
              <p>Enter your details to regain access to your account</p>
              <div className="feature-list">
                <div className="feature-item">
                  <span className="feature-dot"></span>
                  Secure password reset
                </div>
                <div className="feature-item">
                  <span className="feature-dot"></span>
                  Identity verification
                </div>
                <div className="feature-item">
                  <span className="feature-dot"></span>
                  Instant access recovery
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-right">
          <div className="form-container">
            <Form
              form={form}
              layout="vertical"
              onFinish={onFinishHandler}
              className="login-form"
              size="large"
            >
              <div className="form-header">
                <h2 className="text-center welcome-title">Reset Password</h2>
                <p className="text-center welcome-subtitle">
                  Enter your details to reset your password
                </p>
              </div>

              <Form.Item
                label="Email Address"
                name="email"
                rules={[
                  { required: true, message: "Please enter your email" },
                  { type: 'email', message: 'Please enter a valid email address!' }
                ]}
              >
                <Input
                  prefix={<MailOutlined className="input-icon" />}
                  type="email"
                  placeholder="Enter your registered email"
                  className="custom-input"
                />
              </Form.Item>

              <Form.Item
                label="New Password"
                name="newPassword"
                rules={[
                  { required: true, message: "Please enter your new password" },
                  { min: 8, message: "Password must be at least 8 characters!" }
                ]}
              >
                <Input
                  prefix={<LockOutlined className="input-icon" />}
                  type={passwordVisible ? "text" : "password"}
                  placeholder="Enter your new password"
                  className="custom-input"
                  suffix={
                    <button
                      type="button"
                      onClick={() => setPasswordVisible(!passwordVisible)}
                      className="password-toggle"
                    >
                      {passwordVisible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                    </button>
                  }
                />
              </Form.Item>

              <Form.Item
                label="Confirm New Password"
                name="retypePassword"
                dependencies={["newPassword"]}
                rules={[
                  { required: true, message: "Please confirm your new password" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("newPassword") === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error("Passwords do not match!"));
                    },
                  }),
                ]}
              >
                <Input
                  prefix={<LockOutlined className="input-icon" />}
                  type={retypePasswordVisible ? "text" : "password"}
                  placeholder="Confirm your new password"
                  className="custom-input"
                  suffix={
                    <button
                      type="button"
                      onClick={() => setRetypePasswordVisible(!retypePasswordVisible)}
                      className="password-toggle"
                    >
                      {retypePasswordVisible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                    </button>
                  }
                />
              </Form.Item>

              <button
                className="btn btn-primary login-button"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? <Spin size="small" /> : "Send OTP & Continue"}
              </button>

              <div className="divider">
                <span>Remember your password?</span>
              </div>

              <button
                className="btn-secondary-outline"
                type="button"
                onClick={goToLogin}
              >
                Back to Sign In
              </button>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;