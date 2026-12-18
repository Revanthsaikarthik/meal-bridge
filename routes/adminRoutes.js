const express = require("express");
const userCtrl = require("../controllers/userCtrl");
const {
  getAllUsersController,
  getAllNGOController,
  blockUserController,
  unblockUserController,
  addRewardPointsController,
  getAllDonationsController,
  getDonationsByDateController,
  getAnalyticsController
} = require("../controllers/adminCtrl");
const { changeNGOStatusController } = require("../controllers/ngoCtrl");
const authMiddleware = require("../middlewares/authMiddleware");
const adminMiddleware = require("../middlewares/adminMiddleware");

const router = express.Router();

//GET METHOD || USERS
router.get("/getAllUsers", authMiddleware, adminMiddleware, getAllUsersController);
router.post(
  "/registration-otp/generate",
  authMiddleware,
  adminMiddleware,
  userCtrl.generateRegistrationOtpForAdminController
);

//GET METHOD || NGOs
router.get("/getAllngo", authMiddleware, adminMiddleware, getAllNGOController);

// Block/Unblock user routes
router.put(
  "/block-user/:userId",
  authMiddleware,
  adminMiddleware,
  blockUserController
);

router.put(
  "/unblock-user/:userId",
  authMiddleware,
  adminMiddleware,
  unblockUserController
);

router.put(
  "/changeNGOStatus/:id",
  authMiddleware,
  adminMiddleware,
  changeNGOStatusController
);

// Donations routes
router.get(
  "/donations",
  authMiddleware,
  adminMiddleware,
  getAllDonationsController
);

// Calendar donations route
router.get(
  "/donations/date/:date",
  authMiddleware,
  adminMiddleware,
  getDonationsByDateController
);

// GET analytics for admin dashboard
router.get(
  "/analytics",
  authMiddleware,
  adminMiddleware,
  getAnalyticsController
);

// Add reward points
router.put(
  "/add-reward-points/:userId",
  authMiddleware,
  adminMiddleware,
  addRewardPointsController
);

module.exports = router;