const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true },
  rewardId: { type: mongoose.Schema.Types.Mixed, required: true },
  title: { type: String, required: true },
  coin: { type: Number, required: true },
  claimedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: true },
  couponCode: { type: String, required: false },

  category: { type: String, required: false },

  expired: { type: Boolean, default: false },
}, { timestamps: true });


rewardSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const rewardModel = mongoose.model('rewards', rewardSchema);
module.exports = rewardModel;
