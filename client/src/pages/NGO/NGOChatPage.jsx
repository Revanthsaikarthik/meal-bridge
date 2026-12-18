import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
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
  UserOutlined,
  MessageOutlined,
  SyncOutlined,
  TeamOutlined,
  CheckOutlined,
  CheckCircleOutlined,
  CheckCircleFilled,
  SearchOutlined
} from "@ant-design/icons";
import axios from "axios";
import '../../styles/NGOChat.css';
import moment from "moment";
import Layout from "../../components/Layout";

const { TextArea } = Input;
const { Title, Text } = Typography;

const NGOChatPage = () => {
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [lastSeen, setLastSeen] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);

  // Calculate total unread messages
  const totalUnreadMessages = conversations.reduce((total, conv) => {
    return total + (conv.unreadCount || 0);
  }, 0);

  // Auto-refresh when component mounts or when selected conversation changes
  useEffect(() => {
    fetchConversations();
  }, []);

  // Redirect non-NGO users away from NGO chat pages
  useEffect(() => {
    if (user && !user.isNGO) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation._id);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Single refresh function for entire component
  const refreshAll = () => {
    fetchConversations();
    if (selectedConversation) {
      fetchMessages(selectedConversation._id);
    }
  };

  const fetchConversations = async () => {
    try {
      setConversationsLoading(true);
      const res = await axios.get("/api/v1/chat/ngo/conversations", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      
      if (res.data.success) {
        setConversations(res.data.data || []);
      } else {
        message.error(res.data.message || "Error loading conversations");
      }
    } catch (error) {
      if (error.response?.status === 401) {
        message.error("Authentication failed. Please login again.");
        setTimeout(() => {
          localStorage.removeItem("token"); 
          window.location.href = "/login";
        }, 2000);
      } else {
        message.error("Error loading conversations");
      }
    } finally {
      setConversationsLoading(false);
    }
  };

  const fetchMessages = async (chatId) => {
    if (!chatId) return;
    try {
      setLoading(true);
      const res = await axios.get(`/api/v1/chat/ngo/messages/${chatId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      
      if (res.data.success) {
        setMessages(res.data.data.messages || []);
        setLastSeen(res.data.data.lastSeen);
        setIsOnline(res.data.data.isOnline);
        
        // Update the conversation in the list with latest message and unread count
        if (res.data.data.latestConversation) {
          setConversations(prev => 
            prev.map(conv => 
              conv._id === chatId 
                ? { ...conv, ...res.data.data.latestConversation }
                : conv
            )
          );
        }
      } else {
        message.error(res.data.message || "Failed to load messages");
      }
    } catch (error) {
      if (error.response?.status === 401) {
        message.error("Authentication failed. Please login again.");
        setTimeout(() => {
          localStorage.removeItem("token");
          window.location.href = "/login";
        }, 2000);
      } else {
        message.error("Failed to load messages");
      }
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) {
      message.warning("Please enter a message");
      return;
    }
    try {
      setSending(true);
      const tempMessage = {
        _id: `temp-${Date.now()}`,
        sender: "ngo",
        message: newMessage,
        timestamp: new Date().toISOString(),
        isSending: true,
        read: false,
        delivered: false
      };
      setMessages(prev => [...prev, tempMessage]);
      setNewMessage("");

      const res = await axios.post("/api/v1/chat/send", {
        chatId: selectedConversation._id,
        message: newMessage
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });

      if (res.data.success) {
        setMessages(prev =>
          prev.map(msg =>
            msg._id === tempMessage._id
              ? { ...res.data.data.message, isSending: false }
              : msg
          )
        );
        // Refresh conversations to update last message
        fetchConversations();
      } else {
        setMessages(prev => prev.filter(msg => msg._id !== tempMessage._id));
        message.error("Failed to send message");
      }
    } catch (error) {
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

  const formatTime = (timestamp) =>
    moment(timestamp).format('h:mm A');
  const formatDate = (timestamp) =>
    moment(timestamp).format('MMM D, YYYY');
  const formatConversationTime = (timestamp) => {
    if (!timestamp) return "";
    return moment(timestamp).isSame(moment(), 'day')
      ? moment(timestamp).format('H:mm')
      : moment(timestamp).format('MMM D');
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
      return <Text type="secondary" className="message-status-sending">Sending...</Text>;
    }
    if (message.read) {
      return <CheckCircleFilled className="message-status-read" />;
    } else if (message.delivered) {
      return <CheckCircleOutlined className="message-status-delivered" />;
    } else {
      return <CheckOutlined className="message-status-default" />;
    }
  };

  const filteredConversations = conversations.filter(conv => {
    const userName = conv.userName || '';
    const userEmail = conv.userEmail || '';
    return (
      userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      userEmail.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Sidebar for conversations
  const ConversationSidebar = () => (
    <div className="conversation-sidebar">
      <div className="sidebar-header">
        <div className="sidebar-header-content">
          <Title level={4} className="sidebar-title">
            Chats
          </Title>
          <Space>
            <Tooltip title={`${totalUnreadMessages} unread messages`}>
              <Badge
                count={totalUnreadMessages}
                showZero={false}
                className="conversation-count-badge"
                overflowCount={99}
              />
            </Tooltip>
            <Tooltip title="Refresh all chats">
              <Button
                type="text"
                icon={<SyncOutlined />}
                onClick={refreshAll}
                className="refresh-btn"
                loading={conversationsLoading || loading}
              />
            </Tooltip>
          </Space>
        </div>
        {/* Search */}
        <div className="search-container">
          <Input
            placeholder="Search or start a new chat"
            prefix={<SearchOutlined className="search-icon" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
            allowClear
          />
        </div>
      </div>
      {/* Conversations List */}
      <div className="conversations-list-container">
        {conversationsLoading ? (
          <div className="loading-container">
            <Spin size="large" />
            <Text className="loading-text">Loading chats...</Text>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="empty-conversations">
            <MessageOutlined className="empty-icon" />
            <Text className="empty-title">
              {searchTerm ? 'No chats found' : 'No chats yet'}
            </Text>
            <Text className="empty-subtitle">
              {searchTerm ? 'Try another search' : 'Your chats appear here'}
            </Text>
          </div>
        ) : (
          <div className="conversations-list">
            {filteredConversations.map((conversation) => (
              <div
                key={conversation._id}
                className={`conversation-item ${selectedConversation?._id === conversation._id ? 'conversation-item--active' : ''}`}
                onClick={() => setSelectedConversation(conversation)}
              >
                <div className="conversation-content">
                  <div className="conversation-avatar">
                    <Avatar
                      size={42}
                      icon={<UserOutlined />}
                      src={conversation.avatar}
                    />
                  </div>
                  <div className="conversation-details">
                    <div className="conversation-header">
                      <Text className="conversation-name">
                        {conversation.userName || 'Unknown'}
                        {conversation.unreadCount > 0 && (
                          <Text className="conversation-unread">
                            ({conversation.unreadCount})
                          </Text>
                        )}
                      </Text>
                      <Text className="conversation-time">
                        {formatConversationTime(conversation.lastMessageTime)}
                      </Text>
                    </div>
                    <Text
                      className={`conversation-message ${conversation.unreadCount > 0 ? 'conversation-message--unread' : ''}`}
                      ellipsis={{ tooltip: conversation.lastMessage }}
                    >
                      {conversation.lastMessage || 'Say hello!'}
                    </Text>
                    <Text className="conversation-email">
                      {conversation.userEmail || ''}
                    </Text>
                  </div>
                </div>
                {/* Unread badge */}
                {conversation.unreadCount > 0 && (
                  <Badge
                    count={conversation.unreadCount}
                    className="unread-badge"
                    overflowCount={99}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // Main return
  return (
    <Layout>
      <div className="ngo-chat-container">
        <Row className="chat-layout">
          {/* Sidebar */}
          <Col
            xs={0}
            sm={0}
            md={8}
            lg={6}
            xl={5}
            className="sidebar-col"
          >
            <ConversationSidebar />
          </Col>
          {/* Chat area */}
          <Col
            xs={24}
            sm={24}
            md={16}
            lg={18}
            xl={19}
            className="chat-col"
          >
            {!selectedConversation ? (
              <div className="welcome-panel">
                <div className="welcome-icon">
                  <MessageOutlined />
                </div>
                <Title level={3} className="welcome-title">
                  NGO Chat
                </Title>
                <Text className="welcome-subtitle">
                  Select a chat to start messaging.
                </Text>
                <div className="welcome-unread">
                  <Text type="secondary">
                    Total unread messages: <strong>{totalUnreadMessages}</strong>
                  </Text>
                </div>
              </div>
            ) : (
              <div className="chat-area">
                {/* Header */}
                <div className="chat-header">
                  <div className="chat-header-content">
                    <Space size="middle" className="chat-user-info">
                      <Avatar
                        size="large"
                        icon={<UserOutlined />}
                        className="chat-user-avatar"
                      />
                      <div className="chat-user-details">
                        <Title level={5} className="chat-user-name">
                          {selectedConversation.userName || 'Unknown'}
                          {selectedConversation.unreadCount > 0 && (
                            <Text className="conversation-unread">
                              ({selectedConversation.unreadCount} unread)
                            </Text>
                          )}
                        </Title>
                        <Text className="chat-user-status">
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
                    <Space className="chat-header-actions">
                      <Text className="chat-user-email">
                        {selectedConversation.userEmail}
                      </Text>
                    </Space>
                  </div>
                </div>
                {/* Messages - SCROLLABLE CONTAINER */}
                <div className="messages-container" ref={messagesContainerRef}>
                  {loading ? (
                    <div className="messages-loading">
                      <Spin size="large" tip="Loading..." />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="empty-chat">
                      <div className="empty-chat-icon">
                        <MessageOutlined />
                      </div>
                      <Title level={4} className="empty-chat-title">
                        No messages yet
                      </Title>
                      <Text className="empty-chat-subtitle">
                        Start your conversation now.
                      </Text>
                    </div>
                  ) : (
                    <div className="messages-list">
                      {messages.map((message, index) => {
                        const isNGO = message.sender === 'ngo';
                        const showDate = shouldShowDate(message, messages[index - 1]);
                        return (
                          <div key={message._id || `temp-${index}`}>
                            {showDate && (
                              <div className="date-separator">
                                <Text className="date-text">
                                  {formatDate(message.timestamp)}
                                </Text>
                              </div>
                            )}
                            <div className={`message-wrapper ${isNGO ? 'message-wrapper--outgoing' : 'message-wrapper--incoming'}`}>
                              <div className="message-content">
                                {!isNGO && (
                                  <Avatar
                                    size="small"
                                    icon={<UserOutlined />}
                                  />
                                )}
                                <div className={`message-bubble ${isNGO ? 'message-bubble--outgoing' : 'message-bubble--incoming'}`}>
                                  <Text className="message-text">
                                    {message.message}
                                  </Text>
                                  <div className="message-meta">
                                    <Text className="message-time">
                                      {formatTime(message.timestamp)}
                                    </Text>
                                    {isNGO && (
                                      <div className="message-status">
                                        {renderMessageStatus(message)}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {isNGO && (
                                  <Avatar
                                    size="small"
                                    icon={<TeamOutlined />}
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} className="messages-end" />
                    </div>
                  )}
                </div>
                {/* Input area - FIXED AT BOTTOM */}
                <div className="input-area">
                  <div className="input-container">
                    <TextArea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder={`Type your message to ${selectedConversation.userName}...`}
                      autoSize={{ minRows: 1, maxRows: 4 }}
                      className="message-input"
                      disabled={sending}
                    />
                    <Button
                      type="primary"
                      icon={<SendOutlined />}
                      onClick={sendMessage}
                      loading={sending}
                      className="send-button"
                      disabled={!newMessage.trim()}
                    />
                  </div>
                </div>
              </div>
            )}
          </Col>
        </Row>
      </div>
    </Layout>
  );
};

export default NGOChatPage;