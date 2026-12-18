const mongoose = require('mongoose');

const rewardCatalogSchema = new mongoose.Schema({
  company: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: false, default: 'Other' },
  coin: { type: Number, required: true },
  imageUrl: { type: String, required: false },
  quantity: { type: Number, required: false, default: null },
  totalQuantity: { type: Number, required: false, default: null },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

const RewardCatalog = mongoose.model('rewardcatalogs', rewardCatalogSchema);
module.exports = RewardCatalog;
