const express = require("express");
const router = express.Router();
const {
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
  archiveChat
} = require("../controllers/chatCtrl");
const authMiddleware = require("../middlewares/authMiddleware");
const ngoMiddleware = require("../middlewares/ngoMiddleware");

// User routes
router.post("/get-or-create", authMiddleware, getOrCreateChat);
router.get("/user/conversations", authMiddleware, getUserConversations);
router.get("/user/messages/:chatId", authMiddleware, getChatMessages);

// NGO routes (protected with both auth and ngo middleware)
router.get("/ngo/conversations", authMiddleware, ngoMiddleware, getNGOConversations);
router.get("/ngo/messages/:chatId", authMiddleware, ngoMiddleware, getChatMessages);

// Common routes
router.post("/send", authMiddleware, sendMessage);
router.post("/send-direct", authMiddleware, sendDirectMessage);
router.post("/mark-read", authMiddleware, markMessagesAsRead);
router.post("/mark-delivered", authMiddleware, markMessagesAsDelivered);
router.post("/update-last-seen", authMiddleware, updateLastSeen);
router.get("/status/:chatId/:messageId", authMiddleware, getMessageStatus);
router.get("/participants/:ngoId/:userId", authMiddleware, getChatByParticipants);
router.post("/archive", authMiddleware, archiveChat);

module.exports = router;