const mongoose = require('mongoose');
const rewardCatalog = [
  { id: 1, company: 'Zomato', description: "You don't have to feel hungary. Get 15% instant discount on ordering food.", coin: 100, url: '/images/company-logo/zomato.png', category: 'Food & Dining' },
  { id: 2, company: 'Lenskart', description: 'Get 25% discount upto ₹500 for buying spectacles over ₹2500.', coin: 150, url: '/images/company-logo/lenskart.png', category: 'Fashion' },
  { id: 3, company: 'Myntra', description: 'Get 15% instant discount on ordering any product over ₹1500 on Myntra.', coin: 175, url: '/images/company-logo/myntra.png', category: 'Fashion' },
  { id: 4, company: 'Flipkart', description: 'Get 25% discount upto ₹400 for buying electronics on Flipkart.', coin: 200, url: '/images/company-logo/flipkart.png', category: 'Electronics' },
  { id: 5, company: 'Amazon', description: 'Get 15% instant discount on ordering electronics on order of above ₹2000', coin: 150, url: '/images/company-logo/amazon.png', category: 'Electronics' },
  { id: 6, company: 'Myntra', description: 'Get 25% instant discount on ordering any product over ₹2500 on Myntra.', coin: 225, url: '/images/company-logo/myntra.png', category: 'Fashion' },
  { id: 7, company: 'Swiggy', description: 'Delivering happiness at your doorstep. Get instant 10% discount on ordering food.', coin: 75, url: '/images/company-logo/swiggy.png', category: 'Food & Dining' },
  { id: 8, company: 'Lenskart', description: 'Get 15% discount upto ₹300 for buying spectacles over ₹1500.', coin: 125, url: '/images/company-logo/lenskart.png', category: 'Fashion' },
  { id: 9, company: 'Amazon', description: 'Get 18% instant discount on ordering cosmetic products on order of above ₹2000.', coin: 200, url: '/images/company-logo/amazon.png', category: 'Health & Beauty' },
];

const userModel = require("../models/userModels");
const rewardModel = require('../models/rewardModel');
const RewardCatalogModel = require('../models/rewardCatalogModel');

const mapCatalogItem = (item) => {
  if (!item) return null;
  const mapped = {
    id: item._id ? String(item._id) : item.id,
    company: item.company,
    description: item.description,
    category: item.category || null,
    coin: item.coin,
    url: item.imageUrl || item.url || '',
    quantity: typeof item.quantity === 'number' ? item.quantity : null,
    totalQuantity: typeof item.totalQuantity === 'number' ? item.totalQuantity : null,
    createdAt: item.createdAt || item.createdAt
  };
  return mapped;
};

const getCatalog = async (req, res) => {
  try {
    const items = await RewardCatalogModel.find({}).sort({ createdAt: -1 }).lean();
    if (!items || items.length === 0) {
      return res.status(200).json({ success: true, data: rewardCatalog });
    }
    const mapped = items.map(mapCatalogItem);
    return res.status(200).json({ success: true, data: mapped });
  } catch (error) {
    console.error(error);
    return res.status(200).json({ success: true, data: rewardCatalog });
  }
};

const redeemReward = async (req, res) => {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ success: false, message: "Unauthorized" });
    const { rewardId } = req.body;
    let reward = null;
    if (rewardId && mongoose.Types.ObjectId.isValid(String(rewardId))) {
      const doc = await RewardCatalogModel.findById(rewardId);
      if (!doc) {
        reward = rewardCatalog.find((r) => String(r.id) === String(rewardId));
      } else {
        if (typeof doc.quantity === 'number') {
          const updated = await RewardCatalogModel.findOneAndUpdate(
            { _id: rewardId, quantity: { $gt: 0 } },
            { $inc: { quantity: -1 } },
            { new: true }
          );
          if (!updated) return res.status(400).json({ success: false, message: 'Reward out of stock' });
          if (typeof updated.quantity === 'number' && updated.quantity <= 0) {
            try { await RewardCatalogModel.findByIdAndDelete(rewardId); } catch (e) { /* ignore */ }
          }
          reward = mapCatalogItem(updated);
        } else {
          reward = mapCatalogItem(doc.toObject());
        }
      }
    } else {
      reward = rewardCatalog.find((r) => String(r.id) === String(rewardId));
    }

    if (!reward) return res.status(404).json({ success: false, message: 'Reward not found' });

    const user = await userModel.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if ((user.rewardPoints ?? 0) < reward.coin) {
      return res.status(400).json({ success: false, message: "Insufficient reward points" });
    }

    user.rewardPoints = (user.rewardPoints ?? 0) - reward.coin;
    user.notification = user.notification || [];
    user.notification.push({
      type: "success",
      message: `You have redeemed ${reward.coin} points for ${reward.company}`,
      onClickPath: "/rewards",
      date: new Date(),
      read: false,
      data: { rewardId: reward.id, title: reward.company }
    });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const generateCoupon = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let out = '';
      for (let i = 0; i < 6; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
      const companyPart = (reward.company || '')
        .split(/\s+/)[0]
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');

      return `${companyPart}-MB-${String(user._id).slice(-6)}-${out}`;
    };

    const couponCode = generateCoupon();

    const claimed = await rewardModel.create({
      userId: user._id,
      rewardId: reward.id,
      title: reward.company,
      coin: reward.coin,
      category: reward.category || null,
      claimedAt: now,
      expiresAt,
      couponCode,
      expired: false,
    });

    await user.save();

    return res.status(200).json({ success: true, message: "Reward redeemed successfully", data: { claimedId: claimed._id } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Redeem failed" });
  }
};

const getMyRewards = async (req, res) => {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const now = new Date();
    await rewardModel.updateMany({ userId: req.user.id, expired: false, expiresAt: { $lt: now } }, { $set: { expired: true } });

    const rewards = await rewardModel.find({ userId: req.user.id }).sort({ claimedAt: -1 }).lean();

    const mapped = rewards.map((r) => {
      const remainingMs = Math.max(0, new Date(r.expiresAt) - now);
      const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
      return { ...r, remainingDays, couponCode: r.couponCode, expired: r.expired };
    });

    return res.status(200).json({ success: true, data: mapped });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Failed to fetch rewards' });
  }
};

const extendClaim = async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });
    const { claimedId, extraDays } = req.body;
    if (!claimedId || !extraDays) return res.status(400).json({ success: false, message: 'claimedId and extraDays required' });
    const claim = await rewardModel.findById(claimedId);
    if (!claim) return res.status(404).json({ success: false, message: 'Claim not found' });
    claim.expiresAt = new Date(claim.expiresAt.getTime() + parseInt(extraDays, 10) * 24 * 60 * 60 * 1000);
    claim.expired = claim.expiresAt < new Date();
    await claim.save();
    return res.status(200).json({ success: true, data: claim });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Failed to extend claim' });
  }
};

const revokeClaim = async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });
    const { claimedId } = req.body;
    if (!claimedId) return res.status(400).json({ success: false, message: 'claimedId required' });
    const claim = await rewardModel.findById(claimedId);
    if (!claim) return res.status(404).json({ success: false, message: 'Claim not found' });
    await rewardModel.findByIdAndDelete(claimedId);
    return res.status(200).json({ success: true, message: 'Claim revoked' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Failed to revoke claim' });
  }
};

const getRewardStats = async (req, res) => {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ success: false, message: "Unauthorized" });
    
    const userId = req.user.id;
    const now = new Date();
    
    const totalRewards = await rewardModel.countDocuments({ userId });
    const activeRewards = await rewardModel.countDocuments({ 
      userId, 
      expired: false,
      expiresAt: { $gt: now }
    });
    
    const totalPointsSpent = await rewardModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } }, // FIXED: Use 'new' keyword
      { $group: { _id: null, total: { $sum: "$coin" } } }
    ]);
    
    const pointsSpent = totalPointsSpent.length > 0 ? totalPointsSpent[0].total : 0;
    const userData = await userModel.findById(userId);
    
    return res.status(200).json({
      success: true,
      data: {
        totalRewards,
        activeRewards,
        pointsSpent,
        pointsBalance: userData?.rewardPoints || 0
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch reward stats" });
  }
};

const getPopularRewards = async (req, res) => {
  try {
    const popular = await rewardModel.aggregate([
      { $group: { _id: "$rewardId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
      const dbItems = await RewardCatalogModel.find({}).lean();
      const popularWithDetails = popular.map(item => {
        let detail = null;
        if (dbItems && dbItems.length) {
          detail = dbItems.find(d => String(d._id) === String(item._id));
        }
        if (!detail) {
          detail = rewardCatalog.find(r => String(r.id) === String(item._id));
        }
        if (!detail) return null;
        const mapped = mapCatalogItem(detail);
        return { ...mapped, redemptionCount: item.count };
      }).filter(Boolean);

      return res.status(200).json({ success: true, data: popularWithDetails });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to fetch popular rewards" });
  }
};

  const createCatalogItem = async (req, res) => {
    try {
      if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });
    const { company, description, coin, quantity, category } = req.body;
    if (!company || !description || !coin || !category) return res.status(400).json({ success: false, message: 'company, description, coin and category required' });
    const imageUrl = req.file ? `/images/company-logo/${req.file.filename}` : undefined;
    const qty = (quantity === undefined || quantity === null || quantity === '') ? null : Number(quantity);
    const item = await RewardCatalogModel.create({ company, description, coin: Number(coin), imageUrl, quantity: qty, totalQuantity: qty, category });
      return res.status(201).json({ success: true, data: mapCatalogItem(item) });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, message: 'Failed to create catalog item' });
    }
  };

  const updateCatalogItem = async (req, res) => {
    try {
      if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });
      const { id } = req.params;
  const { company, description, coin, quantity, category } = req.body;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });
      const item = await RewardCatalogModel.findById(id);
      if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
      if (company) item.company = company;
      if (description) item.description = description;
      if (coin) item.coin = Number(coin);
      if (req.file) item.imageUrl = `/images/company-logo/${req.file.filename}`;
      if (quantity !== undefined) {
        const q = quantity === '' ? null : Number(quantity);
        if ((item.totalQuantity === null || item.totalQuantity === undefined) && typeof q === 'number') {
          item.totalQuantity = q;
        }
        item.quantity = q;
      }
      if (category !== undefined) item.category = category;
      await item.save();
      return res.status(200).json({ success: true, data: mapCatalogItem(item) });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, message: 'Failed to update catalog item' });
    }
  };

  const deleteCatalogItem = async (req, res) => {
    try {
      if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });
      const { id } = req.params;
      if (!id) return res.status(400).json({ success: false, message: 'id required' });
      const item = await RewardCatalogModel.findById(id);
      if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
      await RewardCatalogModel.findByIdAndDelete(id);
      return res.status(200).json({ success: true, message: 'Deleted' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, message: 'Failed to delete catalog item' });
    }
  };

  const adminListCatalog = async (req, res) => {
    try {
      if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });
      const items = await RewardCatalogModel.find({}).sort({ createdAt: -1 }).lean();
      return res.status(200).json({ success: true, data: items.map(mapCatalogItem) });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, message: 'Failed to list catalog items' });
    }
  };

const getAdminStats = async (req, res) => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const totalRewards = await RewardCatalogModel.countDocuments();
    
    const totalRedemptions = await rewardModel.countDocuments();
    
    const totalPointsSpentResult = await rewardModel.aggregate([
      { $group: { _id: null, total: { $sum: "$coin" } } }
    ]);
    const totalPointsSpent = totalPointsSpentResult.length > 0 ? totalPointsSpentResult[0].total : 0;
    
    const activeUsers = await rewardModel.distinct('userId');
    
    const mostPopular = await rewardModel.aggregate([
      { $group: { _id: "$rewardId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);
    
    let mostPopularReward = null;
    if (mostPopular.length > 0) {
      const rewardId = mostPopular[0]._id;
      let reward = await RewardCatalogModel.findById(rewardId);
      if (!reward) {
        reward = rewardCatalog.find(r => String(r.id) === String(rewardId));
      }
      if (reward) {
        mostPopularReward = {
          company: reward.company,
          redemptionCount: mostPopular[0].count
        };
      }
    }
    
    const avgPointsResult = await rewardModel.aggregate([
      { $group: { _id: null, avg: { $avg: "$coin" } } }
    ]);
    const avgPointsPerRedemption = avgPointsResult.length > 0 ? Math.round(avgPointsResult[0].avg) : 0;
    

    return res.status(200).json({
      success: true,
      data: {
        totalRewards,
        totalRedemptions,
        totalPointsSpent,
        activeUsers: activeUsers.length,
        mostPopularReward,
        avgPointsPerRedemption,
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch admin statistics' });
  }
};


module.exports = { 
  getCatalog,
  redeemReward, 
  getMyRewards, 
  extendClaim, 
  revokeClaim,
  getRewardStats,
  getPopularRewards,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  adminListCatalog,
  getAdminStats
};