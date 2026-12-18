const Chat = require("../models/chatModel");
const User = require("../models/userModels");
const NGO = require("../models/ngoModel");
const socketHelper = require('../utils/socket');

/* ---------------------- Get or Create Chat ---------------------- */
const getOrCreateChat = async (req, res) => {
  try {

    
    const { ngoId, donationId } = req.body;
    const userId = req.user.id;

    if (!ngoId) {

      return res.status(400).send({
        success: false,
        message: "NGO ID is required",
      });
    }

    const ngo = await NGO.findById(ngoId);
    if (!ngo) {

      return res.status(404).send({
        success: false,
        message: "NGO not found",
      });
    }

    const user = await User.findById(userId);
    if (!user) {

      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }



    const chat = await Chat.findOrCreate(ngoId, userId, donationId);


    res.status(200).send({
      success: true,
      message: "Chat retrieved successfully",
      data: chat,
    });

  } catch (error) {
    console.error("❌ ERROR in getOrCreateChat:", error);
    console.error("Error stack:", error.stack);
    res.status(500).send({
      success: false,
      message: "Error accessing chat",
      error: error.message,
    });
  }
};

/* ---------------------- Get User Conversations ---------------------- */
const getUserConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await Chat.find({
      user: userId,
      status: "active",
    })
      .populate("ngo", "ngoName city state profileImage")
      .sort({ lastMessageTime: -1 })
      .select("ngo lastMessage lastMessageTime unreadCounts.user lastSeen");

    const transformedConversations = conversations.map((conv) => ({
      _id: conv._id,
      ngoId: conv.ngo._id,
      ngoName: conv.ngo.ngoName,
      ngoLocation: `${conv.ngo.city}, ${conv.ngo.state}`,
      lastMessage: conv.lastMessage,
      lastMessageTime: conv.lastMessageTime,
      unreadCount: conv.unreadCounts.user,
      ngoAvatar: conv.ngo.profileImage,
      lastSeen: conv.lastSeen?.ngo,
      isOnline: checkIfOnline(conv.lastSeen?.ngo),
    }));

    res.status(200).send({
      success: true,
      message: "User conversations fetched successfully",
      data: transformedConversations,
    });
  } catch (error) {
    console.error("Error in getUserConversations:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching user conversations",
      error: error.message,
    });
  }
};


/* ---------------------- Get NGO Conversations ---------------------- */
const getNGOConversations = async (req, res) => {
  try {
    const ngoUserId = req.user.id; 
    const ngoProfile = req.ngoProfile;

    if (!ngoProfile) {
      return res.status(403).send({
        success: false,
        message: "NGO profile not found"
      });
    }

    const conversations = await Chat.find({
      ngo: ngoProfile._id,
      status: "active",
    })
    .populate({
      path: "user",
      select: "name email",
    })
    .populate({
      path: "ngo", 
      select: "ngoName city state profileImage",
    })
    .sort({ lastMessageTime: -1 });





    const transformedConversations = conversations.map((conv) => {
      return {
        _id: conv._id,
        userId: conv.user?._id?.toString(),
        userName: conv.user?.name || 'Unknown User',
        userEmail: conv.user?.email || 'No email',
        lastMessage: conv.lastMessage || 'No messages yet',
        lastMessageTime: conv.lastMessageTime || conv.createdAt,
        unreadCount: conv.unreadCounts?.ngo || 0,
        lastSeen: conv.lastSeen?.user || null,
        isOnline: checkIfOnline(conv.lastSeen?.user),
        ngoName: conv.ngo?.ngoName || 'Unknown NGO'
      };
    });

    res.status(200).send({
      success: true,
      message: "NGO conversations fetched successfully",
      data: transformedConversations,
    });
  } catch (error) {
    console.error("❌ Error in getNGOConversations:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching NGO conversations",
      error: error.message,
    });
  }
};

/* ---------------------- Check if Online ---------------------- */
const checkIfOnline = (lastSeen) => {
  if (!lastSeen) return false;
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  return lastSeen > twoMinutesAgo;
};

/* ---------------------- Get Chat Messages ---------------------- */
const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const user = req.user;

    const chat = await Chat.findOne({
      _id: chatId,
    })
    .populate("user", "name email")
    .populate("ngo", "ngoName city state profileImage");

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }



    let hasAccess = false;
    
    if (user.isNGO) {
      hasAccess = chat.ngo && chat.ngo._id.toString() === user.ngoProfileId;

    } else {
      hasAccess = chat.user && chat.user._id.toString() === user.id;

    }

    if (!hasAccess) {

      return res.status(403).send({
        success: false,
        message: "Access denied to this chat",
      });
    }

    const viewer = user.isNGO ? "ngo" : "user";
    const receiver = user.isNGO ? "user" : "ngo";

    await chat.markAsDelivered(receiver);
    await chat.markAsRead(viewer);

    const sortedMessages = chat.messages.sort((a, b) => 
      new Date(a.timestamp) - new Date(b.timestamp)
    );



    res.status(200).send({
      success: true,
      message: "Messages fetched successfully",
      data: {
        chatId: chat._id,
        messages: sortedMessages,
        participant: user.isNGO ? chat.user : chat.ngo,
        unreadCount: user.isNGO ? chat.unreadCounts.ngo : chat.unreadCounts.user,
        lastSeen: user.isNGO ? chat.lastSeen.user : chat.lastSeen.ngo,
        isOnline: checkIfOnline(user.isNGO ? chat.lastSeen.user : chat.lastSeen.ngo),
      },
    });
  } catch (error) {
    console.error("❌ Error in getChatMessages:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching messages",
      error: error.message,
    });
  }
};

/* ---------------------- Send Message ---------------------- */
const sendMessage = async (req, res) => {
  try {
    const { chatId, message, messageType = "text", fileUrl = null } = req.body;
    const user = req.user;
    const sender = user.isNGO ? "ngo" : "user";
    const receiver = user.isNGO ? "user" : "ngo";

    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { user: user.id },
        { ngo: user.isNGO ? user.ngoProfileId : user.id },
      ],
    });

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found or access denied",
      });
    }

    const newMessage = await chat.addMessage(
      sender,
      message,
      messageType,
      fileUrl
    );

    const updatedChat = await Chat.findById(chatId)
      .populate("user", "name email")
      .populate("ngo", "ngoName city state profileImage");

    await sendChatNotification(chat, newMessage, receiver);

    try {
      const io = socketHelper.getIO();
      io.to(`chat_${chatId}`).emit('newMessage', { chatId, message: newMessage, chat: updatedChat });
      const receiverId = receiver === 'user' ? chat.user.toString() : chat.ngo.toString();
      io.to(`user_${receiverId}`).emit('newMessageNotification', { chatId, message: newMessage });
    } catch (e) {
      console.warn('Socket emit failed (possibly not initialized):', e.message);
    }

    res.status(200).send({
      success: true,
      message: "Message sent successfully",
      data: {
        message: newMessage,
        chat: updatedChat,
      },
    });
  } catch (error) {
    console.error("Error in sendMessage:", error);
    res.status(500).send({
      success: false,
      message: "Error sending message",
      error: error.message,
    });
  }
};

/* ---------------------- Send Direct Message ---------------------- */
const sendDirectMessage = async (req, res) => {
  try {
    const { ngoId, userId, message, messageType = "text", fileUrl = null } = req.body;
    const sender = req.user;

    let senderType;
    let receiverType;
    let chatNgoId;
    let chatUserId;

    if (sender.isNGO) {
      senderType = "ngo";
      receiverType = "user";
      chatNgoId = sender.ngoProfileId;
      chatUserId = userId;
    } else {
      senderType = "user";
      receiverType = "ngo";
      chatNgoId = ngoId;
      chatUserId = sender.id;
    }

    const chat = await Chat.findOrCreate(chatNgoId, chatUserId);
    const newMessage = await chat.addMessage(senderType, message, messageType, fileUrl);

    const updatedChat = await Chat.findById(chat._id)
      .populate("user", "name email")
      .populate("ngo", "ngoName city state profileImage");

    await sendChatNotification(chat, newMessage, receiverType);

    res.status(200).send({
      success: true,
      message: "Direct message sent successfully",
      data: {
        message: newMessage,
        chat: updatedChat,
      },
    });
  } catch (error) {
    console.error("Error in sendDirectMessage:", error);
    res.status(500).send({
      success: false,
      message: "Error sending direct message",
      error: error.message,
    });
  }
};

/* ---------------------- Send Chat Notification ---------------------- */
const sendChatNotification = async (chat, message, receiverType) => {
  try {
    let receiverId;
    let senderName;

    if (receiverType === "user") {
      receiverId = chat.user;
      senderName = chat.ngo.ngoName;
    } else {
      receiverId = chat.ngo;
      senderName = "A donor";
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) return;

    const notificationMessage =
      receiverType === "user"
        ? `New message from ${senderName}: ${message.message.substring(0, 50)}...`
        : `New donation inquiry: ${message.message.substring(0, 50)}...`;

    const newNotification = {
      message: notificationMessage,
      type: "info",
      onClickPath: receiverType === "user" ? "/chat" : "/ngo/chat",
      date: new Date(),
      read: false,
      data: {
        chatId: chat._id.toString(),
        sender: message.sender,
        message: message.message,
        timestamp: message.timestamp,
      },
    };

    receiver.notification.push(newNotification);

    if (receiver.notification.length > 50) {
      receiver.notification = receiver.notification.slice(-50);
    }

    await receiver.save();
  } catch (error) {
    console.error("Error sending chat notification:", error);
  }
};

/* ---------------------- Mark Messages as Delivered ---------------------- */
const markMessagesAsDelivered = async (req, res) => {
  try {
    const { chatId } = req.body;
    const user = req.user;

    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { user: user.id },
        { ngo: user.isNGO ? user.ngoProfileId : user.id },
      ],
    });

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }

    const receiver = user.isNGO ? "user" : "ngo";
    const deliveredCount = await chat.markAsDelivered(receiver);

    res.status(200).send({
      success: true,
      message: "Messages marked as delivered",
      data: { deliveredCount },
    });
  } catch (error) {
    console.error("Error in markMessagesAsDelivered:", error);
    res.status(500).send({
      success: false,
      message: "Error marking messages as delivered",
      error: error.message,
    });
  }
};

/* ---------------------- Mark Messages as Read ---------------------- */
const markMessagesAsRead = async (req, res) => {
  try {
    const { chatId } = req.body;
    const user = req.user;

    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { user: user.id },
        { ngo: user.isNGO ? user.ngoProfileId : user.id },
      ],
    });

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }

    const viewer = user.isNGO ? "ngo" : "user";
    const updatedCount = await chat.markAsRead(viewer);

    res.status(200).send({
      success: true,
      message: "Messages marked as read",
      data: {
        updatedCount,
        unreadCount: viewer === "ngo" ? chat.unreadCounts.ngo : chat.unreadCounts.user,
      },
    });
  } catch (error) {
    console.error("Error in markMessagesAsRead:", error);
    res.status(500).send({
      success: false,
      message: "Error marking messages as read",
      error: error.message,
    });
  }
};

/* ---------------------- Update Last Seen ---------------------- */
const updateLastSeen = async (req, res) => {
  try {
    const user = req.user;
    const { chatId } = req.body;

    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { user: user.id },
        { ngo: user.isNGO ? user.ngoProfileId : user.id },
      ],
    });

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }

    const viewer = user.isNGO ? "ngo" : "user";
    chat.lastSeen[viewer] = new Date();
    await chat.save();

    res.status(200).send({
      success: true,
      message: "Last seen updated",
      data: { lastSeen: chat.lastSeen[viewer] },
    });
  } catch (error) {
    console.error("Error in updateLastSeen:", error);
    res.status(500).send({
      success: false,
      message: "Error updating last seen",
      error: error.message,
    });
  }
};

/* ---------------------- Get Message Status ---------------------- */
const getMessageStatus = async (req, res) => {
  try {
    const { chatId, messageId } = req.params;
    const user = req.user;

    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { user: user.id },
        { ngo: user.isNGO ? user.ngoProfileId : user.id },
      ],
    });

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }

    const status = chat.getMessageStatus(messageId);
    if (!status) {
      return res.status(404).send({
        success: false,
        message: "Message not found",
      });
    }

    res.status(200).send({
      success: true,
      message: "Message status fetched successfully",
      data: status,
    });
  } catch (error) {
    console.error("Error in getMessageStatus:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching message status",
      error: error.message,
    });
  }
};

/* ---------------------- Get Chat by Participants ---------------------- */
const getChatByParticipants = async (req, res) => {
  try {
    const { ngoId, userId } = req.params;
    const user = req.user;

    if (!user.isNGO && user.id.toString() !== userId) {
      return res.status(403).send({ success: false, message: "Access denied" });
    }

    if (user.isNGO && user.ngoProfileId?.toString() !== ngoId) {
      return res.status(403).send({ success: false, message: "Access denied" });
    }

    const chat = await Chat.findOne({ ngo: ngoId, user: userId })
      .populate("user", "name email")
      .populate("ngo", "ngoName city state profileImage");

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }

    res.status(200).send({
      success: true,
      message: "Chat found successfully",
      data: chat,
    });
  } catch (error) {
    console.error("Error in getChatByParticipants:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching chat",
      error: error.message,
    });
  }
};

/* ---------------------- Archive Chat ---------------------- */
const archiveChat = async (req, res) => {
  try {
    const { chatId } = req.body;
    const user = req.user;

    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { user: user.id },
        { ngo: user.isNGO ? user.ngoProfileId : user.id },
      ],
    });

    if (!chat) {
      return res.status(404).send({
        success: false,
        message: "Chat not found",
      });
    }

    chat.status = "archived";
    await chat.save();

    res.status(200).send({
      success: true,
      message: "Chat archived successfully",
    });
  } catch (error) {
    console.error("Error in archiveChat:", error);
    res.status(500).send({
      success: false,
      message: "Error archiving chat",
      error: error.message,
    });
  }
};

/* ---------------------- Export ---------------------- */
module.exports = {
  getOrCreateChat,
  getUserConversations,
  getNGOConversations,
  getChatMessages,
  sendMessage,
  sendDirectMessage,
  markMessagesAsRead,
  markMessagesAsDelivered,
  updateLastSeen,
  getMessageStatus,
  getChatByParticipants,
  archiveChat,
};