// foodDonationRoutes.js
const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const foodDonationCtrl = require('../controllers/foodDonationCtrl');

const router = express.Router();

// Food donation routes - FIXED ORDER
router.post('/create', authMiddleware, foodDonationCtrl.createFoodDonationController);
router.get('/my-donations', authMiddleware, foodDonationCtrl.getUserFoodDonationsController);
router.get('/my-active-donations', authMiddleware, foodDonationCtrl.getUserActiveDonationsController);
router.get('/ngo-donations', authMiddleware, foodDonationCtrl.getNGOFoodDonationsController);
router.put('/update/:donationId', authMiddleware, foodDonationCtrl.updateFoodDonationController);
router.put('/cancel/:donationId', authMiddleware, foodDonationCtrl.cancelFoodDonationController);
router.put('/status/:donationId', authMiddleware, foodDonationCtrl.updateFoodDonationStatusController); // MOVED TO BOTTOM
router.get('/:donationId', authMiddleware, foodDonationCtrl.getFoodDonationByIdController); // KEEP AT BOTTOM

module.exports = router;