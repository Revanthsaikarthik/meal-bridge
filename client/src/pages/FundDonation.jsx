import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Card, InputNumber, Slider, Button, Row, Col, message, Typography, Divider, Alert } from 'antd';
import Layout from '../components/Layout';
import FloatingDonate from '../components/FloatingDonate';
import '../styles/FundDonation.css';
import { useLocation, useNavigate } from 'react-router-dom';

const { Title, Paragraph } = Typography;

const FundDonation = () => {
  const [amount, setAmount] = useState(100);
  const [adminPct, setAdminPct] = useState(20);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.user);

  // derive error message from navigation state or query param
  const errorMessage = useMemo(() => {
    const stateMsg = location.state && location.state.error ? String(location.state.error) : '';
    const params = new URLSearchParams(location.search);
    const queryMsg = params.get('error') || '';
    return stateMsg || queryMsg;
  }, [location.state, location.search]);

  // If user is admin, redirect away from fund donation page to homepage
  useEffect(() => {
    if (user?.isAdmin) {
      navigate('/admin/dashboard');
    }
  }, [user, navigate]);

  const adminShare = Number(((amount * adminPct) / 100).toFixed(2));
  const platformShare = Number((amount - adminShare).toFixed(2));

  const handleDonate = async () => {
    if (!amount || amount <= 0) {
      message.warning('Enter a valid amount');
      return;
    }
    // enforce percent limits 10-50
    const pct = Math.max(10, Math.min(50, Number(adminPct) || 20));
    setAdminPct(pct);
    setLoading(true);
    // Only redirect to payment page, do not update database
    setTimeout(() => {
      navigate(`/fake-razorpay?amount=${amount}&adminPercentage=${pct}`);
      setLoading(false);
    }, 500);
  };

  return (
    <Layout>
      <div className="fund-donate-page">
        {errorMessage && (
          <div style={{ maxWidth: 880, margin: '0 auto 12px auto' }}>
            <Alert type="error" message={errorMessage} showIcon />
          </div>
        )}
        <Card style={{ maxWidth: 880, margin: '24px auto' }}>
          <Row gutter={[16,16]}>
            <Col span={24}>
              <Title level={3}>Make a Donation</Title>
              <Paragraph>
                Your generous donation helps support our platform and its initiatives. 
                Choose the amount and platform share percentage.
              </Paragraph>
            </Col>

            <Col xs={24} sm={12}>
              <label className="fd-label">Amount (INR)</label>
              <InputNumber
                min={1}
                value={amount}
                onChange={(v) => setAmount(Number(v) || 0)}
                style={{ width: '100%' }}
                size="large"
                formatter={value => `₹ ${value}`}
                parser={value => value.replace(/₹\s?|(,*)/g, '')}
              />
            </Col>

            <Col span={24} style={{ marginTop: 12 }}>
              <label className="fd-label">Platform share (%)</label>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <Slider 
                  min={10} 
                  max={50} 
                  value={adminPct} 
                  onChange={setAdminPct} 
                  style={{ flex: 1 }} 
                />
                <InputNumber 
                  min={10} 
                  max={50} 
                  value={adminPct} 
                  onChange={(v) => setAdminPct(Math.max(10, Math.min(50, Number(v) || 20)))} 
                />
              </div>
              <div style={{ marginTop: 6, fontSize: 12, color: '#666' }}>
                Your contribution makes a difference! Only a small portion goes toward supporting our platform.
              </div>
            </Col>

            <Col span={24} style={{ marginTop: 8 }}>
              <Divider />
              <Row>
                <Col xs={24} sm={12}>
                  <div className="breakdown">Total: <strong>₹ {amount}</strong></div>
                </Col>
                <Col xs={24} sm={12}>
                  <div className="breakdown">Platform: <strong>₹ {adminShare}</strong> ({adminPct}%)</div>
                </Col>
                <Col span={24} style={{ marginTop: 8 }}>
                  <div className="breakdown">To Platform Initiatives: <strong>₹ {platformShare}</strong></div>
                </Col>
              </Row>
            </Col>

            <Col span={24} style={{ marginTop: 12, textAlign: 'right' }}>
              <Button type="primary" size="large" onClick={handleDonate} loading={loading}>
                Donate ₹{amount}
              </Button>
            </Col>
          </Row>
        </Card>
      </div>
      <FloatingDonate />
    </Layout>
  );
};

export default FundDonation;