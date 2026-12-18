const mongoose = require("mongoose");

const foodDonationSchema = new mongoose.Schema(
  {
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ngos",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    foodType: {
      type: String,
      enum: ["veg", "nonveg", "both"],
      required: true,
    },
    vegMemberCount: {
      type: Number,
      default: 0,
      min: 0
    },
    nonvegMemberCount: {
      type: Number,
      default: 0,
      min: 0
    },
    pickupAddress: {
      type: String,
      required: true,
    },
    pickupLandmark: {
      type: String,
      default: ""
    },
    pickupCity: {
      type: String,
      required: true,
    },
    pickupPincode: {
      type: String,
      required: true,
    },
    pickupDate: {
      type: Date,
      required: true,
    },
    pickupTime: {
      type: String,
      required: true,
    },
    specialInstructions: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    contactPhone: {
      type: String,
      required: true,
    },
    contactEmail: {
      type: String,
      required: true,
    },
    cancellationReason: { 
      type: String,
      default: ""
    },
    userRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    userRatingComment: {
      type: String,
      default: ""
    },
    ratedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);


foodDonationSchema.index({ ngoId: 1, status: 1 });
foodDonationSchema.index({ userId: 1 });
foodDonationSchema.index({ pickupDate: 1 });
foodDonationSchema.index({ status: 1 });

const FoodDonationModel = mongoose.model("FoodDonation", foodDonationSchema);

module.exports = FoodDonationModel;