const express = require("express");
const userCtrl = require("../controllers/userCtrl");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();


// Public routes
router.post("/login", userCtrl.loginController);
router.post("/register", userCtrl.registerController);
// Registration OTP flow
router.post('/register/otp/request', userCtrl.requestRegistrationOtpController);
router.post('/register/otp/verify', userCtrl.verifyRegistrationOtpController);
router.post('/register/otp/resend', userCtrl.resendRegistrationOtpController);
// Forgot password OTP flow
router.post('/forgot-password/otp/request', userCtrl.requestForgotPasswordOtpController);
router.post('/forgot-password/otp/check', userCtrl.checkForgotPasswordOtpController);
router.post('/forgot-password/otp/verify', userCtrl.verifyForgotPasswordOtpController);
router.post('/forgot-password/reset', userCtrl.resetPasswordWithTokenController);

// Protected routes
router.post("/getUserData", authMiddleware, userCtrl.authController);

// NGO Application routes
router.post("/apply-ngo", authMiddleware, userCtrl.applyNGOController);
router.get("/my-ngo-application", authMiddleware, userCtrl.getMyNGOApplicationController);

// Notification routes - Make sure all these are present
router.get("/notifications", authMiddleware, userCtrl.getUserNotificationsController);
router.put("/notifications/:notificationId/read", authMiddleware, userCtrl.markNotificationReadController);
router.put("/notifications/:notificationId/unread", authMiddleware, userCtrl.markNotificationUnreadController);
router.put("/notifications/mark-all-read", authMiddleware, userCtrl.markAllNotificationsReadController);
router.delete("/notifications/delete-all", authMiddleware, userCtrl.deleteAllNotificationsController);
router.delete("/notifications/:notificationId", authMiddleware, userCtrl.deleteNotificationController);

module.exports = router;