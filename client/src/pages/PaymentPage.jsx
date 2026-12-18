import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, Row, Col, Button, Typography, message } from 'antd';
import Layout from '../components/Layout';

const { Title, Paragraph } = Typography;

// Simple client-side simulated payment page. Backend integration for real payments
// should replace the simulatePayment function.
const PaymentPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state || {};
  const { donation, fund, breakdown, amount, adminPercentage } = state;

  const [processing, setProcessing] = useState(false);
  
  // Redirect safely after mount if required details are missing
  useEffect(() => {
    if (!donation || !fund) {
      const id = setTimeout(() => navigate('/fund-donate'), 50);
      return () => clearTimeout(id);
    }
  }, [donation, fund, navigate]);

  // If no donation info present, redirect back to donation page
  if (!donation || !fund) {
    return (
      <Layout>
        <div style={{ padding: 40 }}>
          <Card>
            <Title level={4}>Missing payment information</Title>
            <Paragraph>Redirecting to donation page...</Paragraph>
          </Card>
        </div>
      </Layout>
    );
  }

  const simulatePayment = async () => {
    try {
      setProcessing(true);
      // Simulate contacting payment gateway
      await new Promise((res) => setTimeout(res, 1000));

      // For demo: randomly decide success or failure (you can force success in production)
      const success = true; // set to `true` to always succeed; otherwise use Math.random() < 0.95

      if (success) {
        message.success('Payment successful. Thank you!');
        // In a real app, confirm payment server-side and then navigate to receipts/my donations
        navigate('/my-donations');
      } else {
        message.error('Payment failed. Redirecting back to donation page.');
        navigate('/fund-donate');
      }
    } catch (err) {
      console.error('simulatePayment error', err);
      message.error('Payment error. Redirecting back to donation page.');
      navigate('/fund-donate');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Layout>
      <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
        <Card style={{ maxWidth: 900, width: '100%' }}>
          <Row>
            <Col span={24}>
              <Title level={3}>Complete Payment</Title>
              <Paragraph>Please complete the payment for your donation below.</Paragraph>
            </Col>

            <Col xs={24} sm={12} style={{ marginTop: 12 }}>
              <div style={{ fontSize: 14 }}>Fund</div>
              <div style={{ fontWeight: 600, marginTop: 6 }}>{fund.name || fund.title || 'Selected Fund'}</div>
            </Col>

            <Col xs={24} sm={12} style={{ marginTop: 12 }}>
              <div style={{ fontSize: 14 }}>Donation Amount</div>
              <div style={{ fontWeight: 600, marginTop: 6 }}>₹ {amount ?? donation.amount}</div>
            </Col>

            <Col span={24} style={{ marginTop: 18 }}>
              <div style={{ fontSize: 13 }}>
                Platform share: <strong>₹ {breakdown?.adminShare ?? ((amount * (adminPercentage || 0)) / 100).toFixed(2)}</strong> ({adminPercentage ?? donation.adminPercentage}%)
              </div>
              <div style={{ fontSize: 13, marginTop: 6 }}>
                To Fund: <strong>₹ {breakdown?.ngoShare ?? (Number(amount) - Number(breakdown?.adminShare || 0)).toFixed(2)}</strong>
              </div>
            </Col>

            <Col span={24} style={{ marginTop: 20, textAlign: 'right' }}>
              <Button onClick={() => navigate('/fund-donate')} style={{ marginRight: 8 }}>Cancel</Button>
              <Button type="primary" onClick={simulatePayment} loading={processing}>
                Pay ₹{amount ?? donation.amount}
              </Button>
            </Col>
          </Row>
        </Card>
      </div>
    </Layout>
  );
};

export default PaymentPage;
