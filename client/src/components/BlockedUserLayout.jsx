import React from "react";
import { Result, Button, Card, Typography, Space } from "antd";
import { 
  StopOutlined, 
  LogoutOutlined, 
  InfoCircleOutlined,
  ExclamationCircleOutlined 
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../redux/features/userSlice";
import "../styles/BlockedUserLayout.css";

const { Title, Text, Paragraph } = Typography;

const BlockedUserLayout = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);

  const handleLogout = () => {
    localStorage.clear();
    dispatch(clearUser());
    navigate("/login");
  };

  const handleAboutPage = () => {
    navigate("/about-not-log");
  };

  return (
    <div className="blocked-user-container">
      <div className="blocked-user-content">
        <Card className="blocked-card">
          <Result
            icon={<StopOutlined className="blocked-icon" />}
            title={
              <Title level={2} className="blocked-title">
                Account Temporarily Blocked
              </Title>
            }
            subTitle={
              <div className="blocked-details">
                <Space direction="vertical" size="large" className="blocked-details-space">
                  <div className="block-reason-section">
                    <div className="section-header">
                      <ExclamationCircleOutlined className="section-icon section-icon--warn" />
                      <Text strong>Reason for Blocking:</Text>
                    </div>
                    <Paragraph className="block-reason">
                      {user?.blockReason || "Your account has been temporarily suspended due to violation of our terms of service."}
                    </Paragraph>
                  </div>

                  <div className="block-info-section">
                    <div className="section-header">
                      <InfoCircleOutlined className="section-icon section-icon--info" />
                      <Text strong>What This Means:</Text>
                    </div>
                    <ul className="info-list">
                      <li>You cannot access any features of the application</li>
                      <li>Your account data is preserved but inaccessible</li>
                      <li>You can contact support if you believe this is an error</li>
                      <li>The block may be temporary or permanent based on the severity</li>
                    </ul>
                  </div>

                  {user?.blockedAt && (
                    <div className="block-date">
                      <Text type="secondary">
                        Blocked on: {new Date(user.blockedAt).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </div>
                  )}
                </Space>
              </div>
            }
            extra={[
              <Button
                key="about"
                icon={<InfoCircleOutlined />}
                onClick={handleAboutPage}
                size="large"
              >
                About Meal Bridge
              </Button>,
              <Button
                key="logout"
                type="primary"
                danger
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                size="large"
              >
                Logout
              </Button>,
            ]}
          />

          <div className="support-section">
            <Card size="small" title="Need Help?" className="support-card">
              <Paragraph>
                If you believe this block was made in error or would like to appeal, 
                please contact our support team with your registered email address.
              </Paragraph>
              <Text strong>Contact Support:</Text>
              <br />
              <Text type="secondary">Email: support@mealbridge.com</Text>
              <br />
              <Text type="secondary">Phone: +91-XXX-XXX-XXXX</Text>
            </Card>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default BlockedUserLayout;