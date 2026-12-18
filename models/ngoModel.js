const mongoose = require("mongoose");
const cities = require("../data/cities");

const ngoSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    ngoName: {
      type: String,
      required: [true, "NGO name is required"],
      trim: true,
      unique: true,
    },
    email: {
      type: String,
      required: [true, "Official NGO email is required"],
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    phone: {
      type: String,
      required: [true, "Contact number is required"],
      match: [/^\d{10}$/, 'Please enter a valid 10-digit phone number']
    },
    address: {
      type: String,
      required: [true, "NGO address is required"],
    },
    city: {
      type: String,
      enum: {
        values: cities,
        message: '{VALUE} is not a valid city in Andhra Pradesh'
      },
      required: [true, "City is required"],
    },
    state: {
      type: String,
      default: "Andhra Pradesh",
    },
    registrationNumber: {
      type: String,
      required: [true, "Government registration number is required"],
      unique: true,
    },
    description: {
      type: String,
      required: [true, "Description about NGO is required"],
      minlength: [50, 'Description must be at least 50 characters long']
    },
    website: {
      type: String,
      default: "",
      match: [/^https?:\/\/.+\.+.+/, 'Please enter a valid website URL']
    },
    establishedYear: {
      type: Number,
      min: [1900, 'Established year must be after 1900'],
      max: [new Date().getFullYear(), 'Established year cannot be in the future']
    },
    areasOfFocus: {
      type: [String],
      default: [],
      validate: {
        validator: function(arr) {
          return arr.length > 0;
        },
        message: 'Please select at least one area of focus'
      }
    },
    // Geolocation for NGO (latitude & longitude)
    latitude: {
      type: Number,
      min: [-90, 'Latitude must be >= -90'],
      max: [90, 'Latitude must be <= 90'],
      default: null,
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude must be >= -180'],
      max: [180, 'Longitude must be <= 180'],
      default: null,
    },
    documents: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0
    },
    totalRatings: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

ngoSchema.index({ city: 1, status: 1 });
ngoSchema.index({ registrationNumber: 1 }, { unique: true });
ngoSchema.index({ userId: 1 });
ngoSchema.index({ status: 1 });

ngoSchema.virtual('formattedInfo').get(function() {
  return `${this.ngoName} - ${this.city}, ${this.state}`;
});

ngoSchema.methods.isApproved = function() {
  return this.status === 'approved';
};

ngoSchema.statics.findByCity = function(city) {
  return this.find({ city, status: 'approved' });
};

const ngoModel = mongoose.model("ngos", ngoSchema);

module.exports = ngoModel;