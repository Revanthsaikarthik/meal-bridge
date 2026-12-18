const express = require('express');
const router = express.Router();
const { 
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
  getAdminStats,
} = require('../controllers/rewardCtrl');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const multer = require('multer');
const path = require('path');

// configure multer to save images to public/images/company-logo
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '..', 'public', 'images', 'company-logo'));
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  }
});
const upload = multer({ storage });

// Public routes
router.get('/catalog', getCatalog);
router.get('/popular', getPopularRewards); // ADDED: Get popular rewards

// Protected routes
router.post('/redeem', authMiddleware, redeemReward);
router.get('/my', authMiddleware, getMyRewards);
router.get('/stats', authMiddleware, getRewardStats); // ADDED: Get user reward stats

// Admin routes
router.post('/admin/extend', authMiddleware, adminMiddleware, extendClaim);
router.post('/admin/revoke', authMiddleware, adminMiddleware, revokeClaim);
// Catalog management (admin)
router.post('/admin/create', authMiddleware, adminMiddleware, upload.single('image'), createCatalogItem);
router.put('/admin/update/:id', authMiddleware, adminMiddleware, upload.single('image'), updateCatalogItem);
router.delete('/admin/delete/:id', authMiddleware, adminMiddleware, deleteCatalogItem);
router.get('/admin/list', authMiddleware, adminMiddleware, adminListCatalog);
// Add to rewardRoutes.js
router.get('/admin/stats', authMiddleware, adminMiddleware, getAdminStats);


module.exports = router;