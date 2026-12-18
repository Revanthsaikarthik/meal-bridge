const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ["user", "ngo"],
    required: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  read: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  },
  delivered: {
    type: Boolean,
    default: false
  },
  deliveredAt: {
    type: Date,
    default: null
  },
  messageType: {
    type: String,
    enum: ["text", "image", "file", "location"],
    default: "text"
  },
  fileUrl: {
    type: String,
    default: null
  }
});

const chatSchema = new mongoose.Schema({
  ngo: {
    type: mongoose.Schema.Types.ObjectId,
      ref: "ngos",
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "users",
    required: true
  },
  messages: [messageSchema],
  lastMessage: {
    type: String,
    default: ""
  },
  lastMessageTime: {
    type: Date,
    default: Date.now
  },
  unreadCounts: {
    user: {
      type: Number,
      default: 0
    },
    ngo: {
        type: Number,
        default: 0
      },
  },
  status: {
    type: String,
    enum: ["active", "archived", "blocked"],
    default: "active"
  },
  donation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "FoodDonation",
    default: null
  },
  lastSeen: {
    user: {
      type: Date,
      default: null
    },
    ngo: {
      type: Date,
      default: null
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

chatSchema.pre("save", function(next) {
  this.updatedAt = Date.now();
  next();
});


chatSchema.index({ ngo: 1, user: 1 }, { unique: true });
chatSchema.index({ "lastMessageTime": -1 });
chatSchema.index({ ngo: 1, "lastMessageTime": -1 });
chatSchema.index({ user: 1, "lastMessageTime": -1 });


chatSchema.statics.findOrCreate = async function(ngoId, userId, donationId = null) {
  try {
    let chat = await this.findOne({ 
      ngo: ngoId, 
      user: userId 
    })
    .populate("user", "name email")
      .populate("ngo", "ngoName city state profileImage");

    if (chat) {

      return chat;
    }

    chat = new this({
      ngo: ngoId,
      user: userId,
      donation: donationId,
      messages: [],
      unreadCounts: { user: 0, ngo: 0 },
      lastSeen: { user: null, ngo: null },
      lastMessage: "",
      lastMessageTime: new Date()
    });

    await chat.save();


    chat = await this.findById(chat._id)
      .populate("user", "name email")
      .populate("ngo", "ngoName");


    return chat;

  } catch (error) {
    console.error('❌ ERROR in Chat.findOrCreate:', error);
    console.error('Error stack:', error.stack);
    throw error;
  }
};

chatSchema.methods.addMessage = async function(sender, message, messageType = "text", fileUrl = null) {
  try {
    const newMessage = {
      sender,
      message,
      messageType,
      fileUrl,
      timestamp: new Date(),
      read: false,
      delivered: false,
      readAt: null,
      deliveredAt: null
    };

    this.messages.push(newMessage);
    this.lastMessage = message;
    this.lastMessageTime = new Date();

    if (sender === "user") {
      this.unreadCounts.ngo += 1;
    } else if (sender === "ngo") {
      this.unreadCounts.user += 1;
    }

    await this.save();
    return this.messages[this.messages.length - 1];
  } catch (error) {
    console.error("Error adding message:", error);
    throw error;
  }
};

chatSchema.methods.markAsDelivered = async function(receiver) {
  try {
    let updateCount = 0;
    const now = new Date();
    
    this.messages.forEach(msg => {
      if (msg.sender !== receiver && !msg.delivered) {
        msg.delivered = true;
        msg.deliveredAt = now;
        updateCount++;
      }
    });

    await this.save();
    return updateCount;
  } catch (error) {
    console.error("Error marking messages as delivered:", error);
    throw error;
  }
};

chatSchema.methods.markAsRead = async function(viewer) {
  try {
    let updateCount = 0;
    const now = new Date();
    
    if (viewer === "user") {
      this.lastSeen.user = now;
    } else if (viewer === "ngo") {
      this.lastSeen.ngo = now;
    }
    
    this.messages.forEach(msg => {
      if (msg.sender !== viewer && !msg.read) {
        msg.read = true;
        msg.readAt = now;
        updateCount++;
      }
    });

    if (viewer === "user") {
      this.unreadCounts.user = 0;
    } else if (viewer === "ngo") {
      this.unreadCounts.ngo = 0;
    }

    await this.save();
    return updateCount;
  } catch (error) {
    console.error("Error marking messages as read:", error);
    throw error;
  }
};

chatSchema.methods.getMessageStatus = function(messageId) {
  try {
    const message = this.messages.id(messageId);
    if (!message) return null;
    
    return {
      delivered: message.delivered,
      deliveredAt: message.deliveredAt,
      read: message.read,
      readAt: message.readAt
    };
  } catch (error) {
    console.error("Error getting message status:", error);
    return null;
  }
};

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;