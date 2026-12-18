const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    isAdmin: {
      type: Boolean,
      default: false,
    },
    isNGO: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockReason: {
      type: String,
      default: "",
    },
    blockedAt: {
      type: Date,
      default: null,
    },
    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      default: null,
    },
    rewardPoints: {
      type: Number,
      default: 0,
      min: 0
    },
    totalDonations: {
      type: Number,
      default: 0,
      min: 0
    },
    totalMealsDonated: {
      type: Number,
      default: 0,
      min: 0
    },
    notification: {
      type: [{
        _id: {
          type: mongoose.Schema.Types.ObjectId,
          auto: true
        },
        message: {
          type: String,
          required: true
        },
        type: {
          type: String,
          enum: ['info', 'success', 'warning', 'error', 'new-ngo-application'],
          default: 'info'
        },
        onClickPath: {
          type: String,
          default: ''
        },
        date: {
          type: Date,
          default: Date.now
        },
        read: {
          type: Boolean,
          default: false
        },
        data: {
          type: mongoose.Schema.Types.Mixed,
          default: {}
        }
      }],
      default: [],
    },
    // Email verification and OTP fields
    emailVerified: {
      // default true so existing users are not blocked; new registrations will set this false explicitly until OTP verified
      type: Boolean,
      default: true,
    },
    emailVerificationOtpHash: {
      type: String,
      default: null,
    },
    emailVerificationOtpExpires: {
      type: Date,
      default: null,
    },
    emailVerificationOtpLastSentAt: {
      type: Date,
      default: null,
    },
    registrationOtpSource: {
      type: String,
      enum: ["email", "admin"],
      default: null,
    },
    registrationOtpGeneratedAt: {
      type: Date,
      default: null,
    },
    adminVisibleRegistrationOtp: {
      type: String,
      default: null,
    },
    // Forgot password OTP fields
    forgotPasswordOtpHash: {
      type: String,
      default: null,
    },
    forgotPasswordOtpExpires: {
      type: Date,
      default: null,
    },
    forgotPasswordOtpLastSentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const userModel = mongoose.model("users", userSchema);

module.exports = userModel;