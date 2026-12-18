const mongoose = require('mongoose');

const fundDonationSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'users', 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true,
    min: 1
  },
  adminPercentage: { 
    type: Number, 
    default: 0,
    min: 0,
    max: 100
  },
  adminShare: { 
    type: Number, 
    default: 0 
  },
  platformShare: { 
    type: Number, 
    default: 0 
  },
  paymentPlatform: {
    type: String,
    default: 'razorpay'
  },
  paymentType: {
    type: String,
    enum: ['UPI', 'Cards', 'Wallet'],
    required: true
  },
  upiId: {
    type: String
  },
  cardDetails: {
    number: String,
    expiry: String,
    cvv: String,
    name: String
  },
  walletName: {
    type: String
  },
  walletPhone: {
    type: String
  },
  transactionId: {
    type: String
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

// Update the updatedAt field before saving
fundDonationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('FundDonation', fundDonationSchema);