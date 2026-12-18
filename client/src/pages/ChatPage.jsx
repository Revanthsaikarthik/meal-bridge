import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { 
  Input, 
  Button, 
  Avatar, 
  Typography, 
  Space, 
  Spin,
  message,
  Row,
  Col,
  Badge,
  Tooltip
} from "antd";
import { 
  SendOutlined, 
  ArrowLeftOutlined, 
  UserOutlined,
  MessageOutlined,
  TeamOutlined,
  CheckOutlined,
  CheckCircleOutlined,
  CheckCircleFilled,
  SyncOutlined
} from "@ant-design/icons";
import axios from "axios";
import moment from "moment";
import Layout from "../components/Layout";
import "../styles/ChatPage.css";

const { TextArea } = Input;
const { Title, Text } = Typography;

const ChatPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [ngoDetails, setNgoDetails] = useState(null);
  const [chatId, setChatId] = useState(null);
  const [lastSeen, setLastSeen] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const lastFetchRef = useRef(0);

  const ngoId = location.state?.ngoId;
  const ngoName = location.state?.ngoName || "NGO";

  useEffect(() => {
    if (!ngoId) {
      message.error("No NGO selected for chat");
      navigate(-1);
      return;
    }
    initializeChat();
  }, [ngoId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const initializeChat = async () => {
    try {
      setInitializing(true);
      console.log('🚀 Initializing chat...');
      
      if (!ngoId) {
        message.error("No NGO selected for chat");
        navigate(-1);
        return;
      }

      await getOrCreateChat();
      
    } catch (error) {
      console.error('❌ Error initializing chat:', error);
      message.error("Failed to initialize chat. Please try again.");
    } finally {
      setInitializing(false);
    }
  };

  const getOrCreateChat = async () => {
    try {
      console.log('🔄 Getting or creating chat...');
      
      const res = await axios.post("/api/v1/chat/get-or-create", 
        { ngoId }, 
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      
      console.log('📨 Chat API response:', res.data);
      
      if (res.data.success) {
        console.log('✅ Chat created/found:', res.data.data._id);
        const returnedChatId = res.data.data._id;
        setChatId(returnedChatId);
        await fetchMessages(true, returnedChatId);
        await fetchNGODetails();
      } else {
        console.log('❌ API returned success: false');
        message.error("Failed to initialize chat: " + (res.data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error("❌ Error getting or creating chat:", error);
      
      if (error.response) {
        console.error('Server response:', error.response.data);
        message.error(`Server error: ${error.response.data.message || 'Unknown server error'}`);
      } else if (error.request) {
        console.error('No response received:', error.request);
        message.error("No response from server. Please check your connection.");
      } else {
        console.error('Error setting up request:', error.message);
        message.error("Failed to initialize chat");
      }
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
        setNgoDetails(res.data.data);
      }
    } catch (error) {
      console.error("Error fetching NGO details:", error);
    }
  };

  const fetchMessages = async (force = false, id = null) => {
    const idToUse = id || chatId;
    if (!idToUse) return;

    const now = Date.now();
    if (!force && now - lastFetchRef.current < 2000) {
      return;
    }

    lastFetchRef.current = now;

    try {
      setLoading(true);
      console.log('🔄 Fetching messages for chat:', idToUse);

      const res = await axios.get(`/api/v1/chat/user/messages/${idToUse}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      console.log('📨 Messages API response:', res.data);

      if (res.data.success) {
        console.log('✅ Messages fetched:', res.data.data.messages?.length || 0);
        setMessages(res.data.data.messages || []);
        setLastSeen(res.data.data.lastSeen);
        setIsOnline(res.data.data.isOnline);
      } else {
        console.log('❌ API returned success: false');
        message.error(res.data.message || "Failed to load messages");
      }
    } catch (error) {
      console.error("❌ Error fetching messages:", error);

      if (error.response?.status === 403) {
        message.error("Access denied to this chat");
      } else if (error.response?.status === 404) {
        message.error("Chat not found");
      } else {
        message.error("Failed to load messages");
      }
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !chatId) {
      message.warning("Please enter a message");
      return;
    }

    try {
      setSending(true);
      
      const tempMessage = {
        _id: `temp-${Date.now()}`,
        sender: "user",
        message: newMessage,
        timestamp: new Date().toISOString(),
        isSending: true,
        read: false,
        delivered: false
      };

      setMessages(prev => [...prev, tempMessage]);
      setNewMessage("");

      const res = await axios.post("/api/v1/chat/send", {
        chatId,
        message: newMessage
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (res.data.success) {
        setMessages(prev => 
          prev.map(msg => 
            msg._id === tempMessage._id 
              ? { ...res.data.data.message, isSending: false }
              : msg
          )
        );
      } else {
        setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id));
        message.error("Failed to send message");
      }

    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => prev.filter(msg => !msg._id.startsWith('temp-')));
      message.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (timestamp) => {
    return moment(timestamp).format('h:mm A');
  };

  const formatDate = (timestamp) => {
    return moment(timestamp).format('MMM D, YYYY');
  };

  const formatLastSeen = (timestamp) => {
    if (!timestamp) return "Never";
    
    const now = moment();
    const lastSeenMoment = moment(timestamp);
    
    if (now.diff(lastSeenMoment, 'minutes') < 2) {
      return "Online";
    } else if (now.diff(lastSeenMoment, 'hours') < 1) {
      return `Last seen ${lastSeenMoment.fromNow()}`;
    } else if (now.isSame(lastSeenMoment, 'day')) {
      return `Last seen today at ${lastSeenMoment.format('h:mm A')}`;
    } else {
      return `Last seen ${lastSeenMoment.format('MMM D [at] h:mm A')}`;
    }
  };

  const shouldShowDate = (currentMessage, previousMessage) => {
    if (!previousMessage) return true;
    
    const currentDate = moment(currentMessage.timestamp).format('YYYY-MM-DD');
    const previousDate = moment(previousMessage.timestamp).format('YYYY-MM-DD');
    
    return currentDate !== previousDate;
  };

  const renderMessageStatus = (message) => {
    if (message.isSending) {
      return <Text type="secondary" className="chat-message-status-sending">Sending...</Text>;
    }

    if (message.read) {
      return <CheckCircleFilled className="chat-message-status-icon chat-message-status-read" />;
    } else if (message.delivered) {
      return <CheckCircleOutlined className="chat-message-status-icon chat-message-status-delivered" />;
    } else {
      return <CheckOutlined className="chat-message-status-icon chat-message-status-pending" />;
    }
  };

  if (initializing) {
    return (
      <Layout>
        <div className="chat-page-initializing">
          <Spin size="large" />
          <Text className="chat-page-initializing-text">Initializing chat...</Text>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="chat-page-container">
        {/* Header */}
        <div className="chat-page-header">
          <div className="chat-page-header-content">
            <Space size="middle" className="chat-page-ngo-info">
              <Button 
                icon={<ArrowLeftOutlined />} 
                onClick={() => navigate(-1)}
                className="chat-page-back-btn"
              />
              <Avatar 
                size="large" 
                icon={<TeamOutlined />}
                className="chat-page-ngo-avatar"
              />
              <div className="chat-page-ngo-details">
                <Title level={5} className="chat-page-ngo-name">
                  {ngoDetails?.ngoName || ngoName}
                </Title>
                <Text className="chat-page-ngo-status">
                  {isOnline ? (
                    <Space size="small">
                      <Badge status="success" />
                      <span>Online</span>
                    </Space>
                  ) : (
                    formatLastSeen(lastSeen)
                  )}
                </Text>
              </div>
            </Space>
            <Space className="chat-page-header-actions">
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {messages.length > 0 ? `${messages.length} conversations` : 'No messages yet'}
              </Text>
              <Tooltip title="Refresh messages">
                <Button
                  type="text"
                  icon={<SyncOutlined />}
                  onClick={() => fetchMessages(true)}
                  className="chat-page-refresh-btn"
                  loading={loading}
                />
              </Tooltip>
            </Space>
          </div>
        </div>

        {/* Messages Container */}
        <div className="chat-page-messages-container" ref={messagesContainerRef}>
          {loading ? (
            <div className="chat-page-messages-loading">
              <Spin size="large" tip="Loading...">
                <div style={{ height: 24 }} />
              </Spin>
            </div>
          ) : messages.length === 0 ? (
            <div className="chat-page-empty-chat">
              <div className="chat-page-empty-chat-icon">
                <MessageOutlined />
              </div>
              <Title level={4} className="chat-page-empty-chat-title">
                No messages yet
              </Title>
              <Text className="chat-page-empty-chat-subtitle">
                Start a conversation with {ngoDetails?.ngoName || ngoName} about your food donation
              </Text>
            </div>
          ) : (
            <div className="chat-page-messages-list">
              {messages.map((message, index) => {
                const isUser = message.sender === 'user';
                const showDate = shouldShowDate(message, messages[index - 1]);
                
                return (
                  <div key={message._id || `temp-${index}`}>
                    {/* Date Separator */}
                    {showDate && (
                      <div className="chat-page-date-separator">
                        <Text className="chat-page-date-text">
                          {formatDate(message.timestamp)}
                        </Text>
                      </div>
                    )}
                    
                    {/* Message */}
                    <div className={`chat-page-message-wrapper ${isUser ? 'chat-page-message-wrapper--outgoing' : 'chat-page-message-wrapper--incoming'}`}>
                      <div className="chat-page-message-content">
                        {!isUser && (
                          <Avatar
                            size="small"
                            icon={<TeamOutlined />}
                          />
                        )}
                        <div className={`chat-page-message-bubble ${isUser ? 'chat-page-message-bubble--outgoing' : 'chat-page-message-bubble--incoming'}`}>
                          <Text className="chat-page-message-text">
                            {message.message}
                          </Text>
                          <div className="chat-page-message-meta">
                            <Text className="chat-page-message-time">
                              {formatTime(message.timestamp)}
                            </Text>
                            {isUser && (
                              <div className="chat-page-message-status">
                                {renderMessageStatus(message)}
                              </div>
                            )}
                          </div>
                        </div>
                        {isUser && (
                          <Avatar
                            size="small"
                            icon={<UserOutlined />}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} className="chat-page-messages-end" />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="chat-page-input-area">
          <div className="chat-page-input-container">
            <TextArea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={`Type your message to ${ngoDetails?.ngoName || ngoName}...`}
              autoSize={{ minRows: 1, maxRows: 4 }}
              className="chat-page-message-input"
              disabled={sending}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={sendMessage}
              loading={sending}
              className="chat-page-send-button"
              disabled={!newMessage.trim()}
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="chat-page-quick-actions">
          <Title level={5} className="chat-page-quick-actions-title">
            Quick Questions
          </Title>
          <Row gutter={[8, 8]}>
            <Col>
              <Button 
                size="small"
                onClick={() => setNewMessage("What are your operating hours?")}
                className="chat-page-quick-action-btn"
              >
                Operating Hours
              </Button>
            </Col>
            <Col>
              <Button 
                size="small"
                onClick={() => setNewMessage("What type of food do you accept?")}
                className="chat-page-quick-action-btn"
              >
                Food Types
              </Button>
            </Col>
            <Col>
              <Button 
                size="small"
                onClick={() => setNewMessage("How should I package the food?")}
                className="chat-page-quick-action-btn"
              >
                Packaging
              </Button>
            </Col>
            <Col>
              <Button 
                size="small"
                onClick={() => setNewMessage("Where is your location?")}
                className="chat-page-quick-action-btn"
              >
                Location
              </Button>
            </Col>
          </Row>
        </div>
      </div>
    </Layout>
  );
};

export default ChatPage;