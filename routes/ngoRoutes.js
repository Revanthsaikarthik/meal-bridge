const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');
const ngoMiddleware = require('../middlewares/ngoMiddleware');
const ngoCtrl = require('../controllers/ngoCtrl');

const router = express.Router();

// =============================================
// PUBLIC ROUTES (No authentication required)
// =============================================

// Get all approved NGOs (public access)
router.get('/public/approved', ngoCtrl.getApprovedNGOsController);

// Get all NGOs with ratings (public access)
router.get('/getAllNGOs', ngoCtrl.getAllNGOsController);

// =============================================
// AUTHENTICATED USER ROUTES
// =============================================

// NGO Profile routes (protected with authMiddleware)
router.post("/getNGOInfo", authMiddleware, ngoCtrl.getNGOInfoController);
router.post("/updateProfile", authMiddleware, ngoCtrl.updateNGOProfileController);
router.post("/getNGOById", authMiddleware, ngoCtrl.getNGOByIdBodyController);

// NGO Rating route (any authenticated user can rate NGOs)
router.post('/rate/:ngoId', authMiddleware, ngoCtrl.rateNGOController);

// =============================================
// NGO-SPECIFIC ROUTES (NGO Middleware required)
// =============================================

// NGO Analytics Dashboard (protected with authMiddleware + ngoMiddleware)
router.get('/analytics/dashboard', authMiddleware, ngoMiddleware, ngoCtrl.getNGOAnalyticsController);

// Top donors analytics
router.get('/analytics/top-donors', authMiddleware, ngoMiddleware, ngoCtrl.getTopDonorsForNGO);

// Donations by day analytics
router.get('/analytics/donations-by-day', authMiddleware, ngoMiddleware, ngoCtrl.getDonationsByDayForNGO);

// =============================================
// ADMIN-ONLY ROUTES
// =============================================

// Get all NGOs (admin only)
router.get('/', authMiddleware, adminMiddleware, ngoCtrl.getAllNGOController);

// Get NGO by ID (admin only)
router.get('/:id', authMiddleware, adminMiddleware, ngoCtrl.getNGOByIdController);

// Change NGO status (admin only)
router.put('/status/:id', authMiddleware, adminMiddleware, ngoCtrl.changeNGOStatusController);

module.exports = router;