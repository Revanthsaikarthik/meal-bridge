import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Form, Input, message, Spin } from 'antd';
import axios from 'axios';
import { showLoading, hideLoading } from '../redux/features/alertSlice';
import { clearPendingRegistration, setPendingRegistration } from '../redux/features/userSlice';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { getRegistrationDraft, clearRegistrationDraft } from '../utils/registrationDraft';
import '../styles/Register.css';

const RegisterOtpVerify = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const pending = useSelector(state => state.user.pendingRegistration);
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const manualOtpFlow = pending?.registrationOtpSource === 'admin';

  useEffect(() => {
    if (!pending || !pending.email) {
      const draft = getRegistrationDraft();
      if (draft && draft.email) {
        dispatch(setPendingRegistration(draft));
        return;
      }

      message.info('Please start registration first');
      navigate('/register');
    }
  }, [dispatch, pending, navigate]);

  if (!pending || !pending.email) {
    return null; // short-circuit render while redirecting
  }

  const verifyAndCreate = async () => {
    if (!otp || otp.length !== 6) {
      message.error('Enter the 6-digit OTP');
      return;
    }
    // Basic validation of stored data
    const { name, password, email } = pending;
    if (!name || !password) {
      message.error('Missing registration details. Please restart.');
      navigate('/register');
      return;
    }
    setSubmitting(true);
    dispatch(showLoading());
    try {
      const res = await axios.post('/api/v1/user/register/otp/verify', {
        name,
        email,
        password,
        otp: otp.trim(),
      });
      dispatch(hideLoading());
      setSubmitting(false);
      if (res.data.success) {
        message.success('Account created successfully. Redirecting to login...');
        dispatch(clearPendingRegistration());
        clearRegistrationDraft();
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
    setResending(true);
    dispatch(showLoading());
    try {
      const res = await axios.post('/api/v1/user/register/otp/resend', { email: pending.email });
      dispatch(hideLoading());
      setResending(false);
      if (res.data.success) {
        message.success('OTP resent');
      } else {
        message.error(res.data.message || 'Could not resend OTP yet');
      }
    } catch (err) {
      dispatch(hideLoading());
      setResending(false);
      message.error(err.response?.data?.message || 'Failed to resend OTP');
    }
  };

  const changeEmail = () => {
    dispatch(clearPendingRegistration());
    navigate('/register');
  };

  return (
    <div className="home-main-bg">
      <button className="back-button" onClick={changeEmail}>
        <ArrowLeftOutlined />
      </button>
      <div className="login-container">
        <div className="login-right" style={{ width: '100%' }}>
          <div className="form-container">
            <h2 className="text-center welcome-title">Verify Your Email</h2>
            <p className="text-center welcome-subtitle">
              {manualOtpFlow ? (
                <>Enter the OTP provided by the admin for <strong>{pending.email}</strong></>
              ) : (
                <>OTP sent to <strong>{pending.email}</strong></>
              )}
            </p>
            <Form layout="vertical" onSubmitCapture={e => e.preventDefault()} size="large">
              <Form.Item label="Enter 6-digit OTP">
                <Input
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="------"
                  maxLength={6}
                  className="custom-input"
                />
              </Form.Item>
              <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                {!manualOtpFlow && (
                  <button
                    type="button"
                    className="btn-secondary-outline"
                    onClick={resendOtp}
                    disabled={resending || submitting}
                  >
                    {resending ? <Spin size="small" /> : 'Resend OTP'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary-outline"
                  onClick={changeEmail}
                  disabled={submitting}
                >Change Email</button>
              </div>
              <button
                type="button"
                className="btn btn-primary login-button"
                onClick={verifyAndCreate}
                disabled={submitting}
              >
                {submitting ? <Spin size="small" /> : 'Verify & Create Account'}
              </button>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterOtpVerify;
