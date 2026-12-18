const express = require('express');
const router = express.Router();
const fundCtrl = require('../controllers/fundCtrl');
const authMiddleware = require('../middlewares/authMiddleware');

// Donate to platform (protected)
router.post('/donate', authMiddleware, fundCtrl.donateToPlatform);

// Get user's donation history (protected)
router.get('/my-donations', authMiddleware, fundCtrl.getUserDonations);

// Get all donations (admin only)
router.get('/all', authMiddleware, fundCtrl.getAllDonations);

// Get donation statistics (admin only)
router.get('/stats', authMiddleware, fundCtrl.getDonationStats);

module.exports = router;