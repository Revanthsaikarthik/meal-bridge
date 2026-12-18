const mongoose = require("mongoose");

const rewardHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    points: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ["admin_added", "donation", "redeemed", "other"],
      required: true,
    },
    reason: {
      type: String,
      default: "",
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
    balanceAfter: {
      type: Number,
      required: true,
    },
    donationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "fooddonations",
    },
    rewardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "rewards",
    }
  },
  { timestamps: true }
);

// Index for efficient monthly queries
rewardHistorySchema.index({ userId: 1, type: 1, createdAt: 1 });

module.exports = mongoose.model("RewardHistory", rewardHistorySchema);