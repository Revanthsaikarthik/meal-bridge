import React, { useState } from "react";
import "../styles/Register.css";
import { Form, Input, message, Spin } from "antd";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { showLoading, hideLoading } from "../redux/features/alertSlice";
import {
  EyeOutlined,
  EyeInvisibleOutlined,
  MailOutlined,
  LockOutlined,
  UserOutlined,
  ArrowLeftOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import loginImage from "../assets/logo.jpeg";

const Register = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [isLoading, setIsLoading] = useState(false);

  // Simple registration: name, email and password only; no OTP step.
  const handleRegister = async (values) => {
    if (isLoading) return;
    setIsLoading(true);
    dispatch(showLoading());
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      };
      const res = await axios.post("/api/v1/user/register", payload);
      if (res.data?.success) {
        message.success("Account created successfully. Please sign in.");
        navigate("/login", { replace: true });
      } else {
        message.error(res.data?.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      message.error(
        error.response?.data?.message ||
          "Could not create account. Check that the server and database are running."
      );
    } finally {
      dispatch(hideLoading());
      setIsLoading(false);
    }
  };

  const goBack = () => navigate(-1);
  const goToLogin = () => navigate("/login");

  return (
    <div className="home-main-bg">
      <button className="back-button" onClick={goBack} type="button">
        <ArrowLeftOutlined />
      </button>

      <div className="login-container">
        <div className="login-left">
          <div className="image-container">
            <img
              src={loginImage}
              alt="Register visual"
              className="login-image"
              onError={(e) => {
                e.target.style.display = "none";
                if (e.target.nextSibling) e.target.nextSibling.style.display = "block";
              }}
            />
            <div className="image-fallback">
              <div className="fallback-icon"><UserOutlined className="fallback-anticon" /></div>
              <h2>Join Meal Bridge!</h2>
              <p>Create your account and help connect food with people who need it.</p>
              <div className="feature-list">
                <div className="feature-item"><CheckCircleOutlined /> Easy account access</div>
                <div className="feature-item"><CheckCircleOutlined /> Manage food donations</div>
                <div className="feature-item"><CheckCircleOutlined /> Support your community</div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-right">
          <div className="form-container">
            <Form form={form} layout="vertical" onFinish={handleRegister} className="login-form" size="large">
              <div className="form-header">
                <h2 className="text-center welcome-title">Create Account</h2>
                <p className="text-center welcome-subtitle">Join Meal Bridge</p>
              </div>

              <Form.Item
                label="Full Name"
                name="name"
                rules={[
                  { required: true, message: "Please enter your full name!" },
                  { min: 2, message: "Name must be at least 2 characters!" },
                ]}
              >
                <Input prefix={<UserOutlined className="input-icon" />} placeholder="Enter your full name" className="custom-input" disabled={isLoading} />
              </Form.Item>

              <Form.Item
                label="Email Address"
                name="email"
                rules={[
                  { required: true, message: "Please enter your email!" },
                  { type: "email", message: "Please enter a valid email address!" },
                ]}
              >
                <Input prefix={<MailOutlined className="input-icon" />} type="email" placeholder="your.email@example.com" className="custom-input" disabled={isLoading} />
              </Form.Item>

              <Form.Item
                label="Password"
                name="password"
                rules={[
                  { required: true, message: "Please enter your password!" },
                  { min: 8, message: "Password must be at least 8 characters!" },
                  { max: 25, message: "Password cannot exceed 25 characters!" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || value.trim() === value) return Promise.resolve();
                      return Promise.reject(new Error("Password must not start or end with a space"));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined className="input-icon" />}
                  placeholder="Create a password (8-25 characters)"
                  className="custom-input"
                  disabled={isLoading}
                  iconRender={(visible) => visible ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                  onChange={() => form.validateFields(["confirmPassword"]).catch(() => {})}
                />
              </Form.Item>

              <Form.Item
                label="Confirm Password"
                name="confirmPassword"
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Please confirm your password!" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value) return Promise.resolve();
                      return Promise.reject(new Error("Passwords do not match!"));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined className="input-icon" />}
                  placeholder="Re-enter your password"
                  className="custom-input"
                  disabled={isLoading}
                  iconRender={(visible) => visible ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                />
              </Form.Item>

              <button type="submit" className="btn btn-primary login-button" disabled={isLoading}>
                {isLoading ? <Spin size="small" /> : "Create Account"}
              </button>

              <div className="divider"><span>Already have an account?</span></div>
              <button className="btn-secondary-outline" type="button" onClick={goToLogin} disabled={isLoading}>
                Sign In to Your Account
              </button>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
