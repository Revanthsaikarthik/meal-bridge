import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Form, Input, message, Spin } from 'antd';
import axios from 'axios';
import { showLoading, hideLoading } from '../redux/features/alertSlice';
import { setPendingPasswordReset, clearPendingPasswordReset } from '../redux/features/userSlice';
import { ArrowLeftOutlined, EyeOutlined, EyeInvisibleOutlined, LockOutlined } from '@ant-design/icons';
import '../styles/ForgotPassword.css';

const ForgotPasswordOtpVerify = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const pending = useSelector(state => state.user.pendingPasswordReset);
  const [otp, setOtp] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  

  useEffect(() => {
    if (!pending || !pending.email || !pending.newPassword) {
      message.info('Start password reset first');
      navigate('/forgot-password');
    }
  }, [pending, navigate]);

  if (!pending || !pending.email || !pending.newPassword) return null;

  const verifyOtp = async () => {
  if (!otp || otp.length !== 6) return message.error('Enter 6-digit OTP');
    setSubmitting(true);
    dispatch(showLoading());
    try {
      // Directly verify OTP and reset password using combined endpoint
      const res = await axios.post('/api/v1/user/forgot-password/otp/verify', {
        email: pending.email,
        otp: otp.trim(),
        newPassword: pending.newPassword,
      });
      dispatch(hideLoading());
      setSubmitting(false);
      if (res.data.success) {
        message.success('Password reset successful. Redirecting to login...');
        dispatch(clearPendingPasswordReset());
        setTimeout(() => navigate('/login'), 1000);
      } else {
        message.error(res.data.message || 'OTP verification failed');
      }
    } catch (err) {
      dispatch(hideLoading());
      setSubmitting(false);
      message.error(err.response?.data?.message || 'Failed to verify OTP');
    }
  };

  const resendOtp = async () => {
    dispatch(showLoading());
    try {
      const res = await axios.post('/api/v1/user/forgot-password/otp/request', { email: pending.email });
      dispatch(hideLoading());
      if (res.data.success) {
        message.success('OTP resent');
        setOtp('');
      } else {
        message.error(res.data.message || 'Could not resend OTP yet');
      }
    } catch (err) {
      dispatch(hideLoading());
      message.error(err.response?.data?.message || 'Failed to resend OTP');
    }
  };

  const changeEmail = () => {
    dispatch(clearPendingPasswordReset());
    navigate('/forgot-password');
  };

  return (
    <div className="home-main-bg">
      <button className="back-button" onClick={changeEmail} type="button">
        <ArrowLeftOutlined />
      </button>
      <div className="login-container">
        <div className="login-right" style={{ width: '100%' }}>
          <div className="form-container">
            <h2 className="text-center welcome-title">Verify OTP</h2>
            <p className="text-center welcome-subtitle">OTP sent to <strong>{pending.email}</strong></p>
            <Form layout="vertical" onSubmitCapture={e => e.preventDefault()} size="large">
              <Form.Item label="Enter 6-digit OTP">
                <Input
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g,'').slice(0,6))}
                  placeholder="------"
                  maxLength={6}
                  className="custom-input"
                />
              </Form.Item>
              <div style={{ display:'flex', gap: '10px', marginBottom: '12px' }}>
                <button type="button" className="btn-secondary-outline" onClick={resendOtp} disabled={submitting}>Resend OTP</button>
                <button type="button" className="btn-secondary-outline" onClick={changeEmail} disabled={submitting}>Change Email</button>
              </div>
              <button type="button" className="btn btn-primary login-button" onClick={verifyOtp} disabled={submitting}>
                {submitting ? <Spin size="small" /> : 'Verify & Reset Password'}
              </button>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordOtpVerify;
