const userModel = require("../models/userModels");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ngoModel = require("../models/ngoModel");
const { generateOtp, hashOtp, verifyOtp } = require('../utils/otp');
const { sendEmail } = require('../utils/email');

// Helper: rate limit OTP requests (min interval in ms)
const MIN_OTP_INTERVAL_MS = 60 * 1000; // 1 minute between sends
const OTP_EXPIRY_MINUTES = 60;

// Helper: build consistent OTP email (both text and HTML)
function buildOtpEmail({ purpose, name, otp, expiresMinutes = OTP_EXPIRY_MINUTES }) {
  const safeName = (name && String(name).trim()) ? String(name).trim() : 'User';
  const isVerification = purpose === 'verify-email';
  const isReset = purpose === 'forgot-password';

  const subject = isVerification
    ? 'Your Meal Bridge Email Verification Code'
    : isReset
      ? 'Your Meal Bridge Password Reset Code'
      : 'Your Meal Bridge OTP Code';

  const introLine = isVerification
    ? 'Welcome to Meal Bridge! Thank you for your intent to create an account and start donating.'
    : 'You requested to reset your Meal Bridge account password.';

  const codeLine = `Your verification code is ${otp}, and it will expire in ${expiresMinutes} minutes.`;

  const footer = [
    'Thank you,',
    'Team Meal Bridge',
    '',
    'Note: This is a computer-generated OTP, please do not reply to this email.'
  ].join('\n');

  const text = [
    `Dear ${safeName},`,
    '',
    introLine,
    '',
    codeLine,
    '',
    footer
  ].join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#111">
      <p>Dear ${safeName},</p>
      <p>${introLine}</p>
      <p style="font-size:16px">Your verification code is
        <span style="font-weight:bold;font-size:18px;letter-spacing:2px">${otp}</span>,
        and it will expire in <strong>${expiresMinutes} minutes</strong>.
      </p>
      <p>Thank you,<br/>Team Meal Bridge</p>
      <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
      <p style="color:#555;font-size:12px;margin:0">Note: This is a computer-generated OTP, please do not reply to this email.</p>
    </div>
  `;

  return { subject, text, html };
}

async function issueRegistrationOtp(email, { sendEmailNotification = true, otpSource = 'email', forceRotate = false, name } = {}) {
  const normalizedEmail = email.toLowerCase();
  let user = await userModel.findOne({ email: normalizedEmail });

  if (user && user.emailVerified) {
    return { success: false, message: 'Email already registered & verified' };
  }

  if (user && !forceRotate) {
    const now = Date.now();
    if (user.emailVerificationOtpLastSentAt && (now - user.emailVerificationOtpLastSentAt.getTime()) < MIN_OTP_INTERVAL_MS) {
      const waitSeconds = Math.ceil((MIN_OTP_INTERVAL_MS - (now - user.emailVerificationOtpLastSentAt.getTime())) / 1000);
      return { success: false, message: `Please wait ${waitSeconds}s before requesting a new OTP.` };
    }
  }

  if (!user) {
    user = new userModel({
      name: (name && String(name).trim()) || 'temp',
      email: normalizedEmail,
      password: hashOtp(generateOtp()),
      emailVerified: false
    });
  } else if (name && String(name).trim()) {
    user.name = String(name).trim();
  }

  const otp = generateOtp();
  user.emailVerificationOtpHash = hashOtp(otp);
  user.emailVerificationOtpExpires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  user.emailVerificationOtpLastSentAt = new Date();
  user.registrationOtpSource = otpSource;
  user.registrationOtpGeneratedAt = new Date();
  user.adminVisibleRegistrationOtp = otpSource === 'admin' ? otp : null;
  await user.save();

  if (sendEmailNotification) {
    const displayName = (user.name && user.name !== 'temp') ? user.name : (normalizedEmail.split('@')[0] || 'User');
    const tpl = buildOtpEmail({ purpose: 'verify-email', name: displayName, otp, expiresMinutes: OTP_EXPIRY_MINUTES });
    await sendEmail({ to: normalizedEmail, subject: tpl.subject, text: tpl.text, html: tpl.html });
  }

  return {
    success: true,
    message: sendEmailNotification ? 'OTP sent to email' : 'OTP generated successfully',
    otp,
    expiresAt: user.emailVerificationOtpExpires,
    email: normalizedEmail,
    source: otpSource,
  };
}

const requestRegistrationOtpController = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).send({ success: false, message: 'Email is required' });
    const result = await issueRegistrationOtp(email, { sendEmailNotification: true, otpSource: 'email' });
    const statusCode = result.success ? 200 : 400;
    return res.status(statusCode).send(result);
  } catch (err) {
    console.error('Error requesting registration OTP:', err);
    return res.status(500).send({ success: false, message: 'Failed to send OTP' });
  }
};

const generateRegistrationOtpForAdminController = async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).send({ success: false, message: 'Email is required' });
    const result = await issueRegistrationOtp(email, {
      sendEmailNotification: false,
      otpSource: 'admin',
      forceRotate: true,
      name,
    });

    const statusCode = result.success ? 200 : 400;
    return res.status(statusCode).send({
      success: result.success,
      message: result.message,
      otp: result.otp,
      expiresAt: result.expiresAt,
      email: result.email,
      source: result.source,
    });
  } catch (err) {
    console.error('Error generating admin registration OTP:', err);
    return res.status(500).send({ success: false, message: 'Failed to generate OTP' });
  }
};

const verifyRegistrationOtpController = async (req, res) => {
  try {
    const { email, otp, name, password } = req.body;
    if (!email || !otp || !name || !password) {
      return res.status(400).send({ success: false, message: 'Missing required fields' });
    }
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).send({ success: false, message: 'No pending registration for this email' });
    if (user.emailVerified && user.password) {
      return res.status(400).send({ success: false, message: 'Email already verified and registered' });
    }
    if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpires) {
      return res.status(400).send({ success: false, message: 'No OTP requested for this email' });
    }
    if (new Date() > user.emailVerificationOtpExpires) {
      return res.status(400).send({ success: false, message: 'OTP expired. Please request a new one.' });
    }
    const isValid = verifyOtp(otp, user.emailVerificationOtpHash);
    if (!isValid) {
      return res.status(400).send({ success: false, message: 'Invalid OTP' });
    }
    // finalize registration
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    user.name = name;
    user.password = hashedPassword;
    user.emailVerified = true;
    user.registrationOtpSource = null;
    user.registrationOtpGeneratedAt = null;
    user.adminVisibleRegistrationOtp = null;
    // clear OTP fields
    user.emailVerificationOtpHash = null;
    user.emailVerificationOtpExpires = null;
    await user.save();
    return res.status(201).send({ success: true, message: 'Registration verified & completed' });
  } catch (err) {
    console.error('Error verifying registration OTP:', err);
    return res.status(500).send({ success: false, message: 'Failed to verify OTP' });
  }
};

const resendRegistrationOtpController = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).send({ success: false, message: 'Email is required' });
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).send({ success: false, message: 'No pending registration for this email' });
    if (user.emailVerified) return res.status(400).send({ success: false, message: 'Email already verified' });
    const now = Date.now();
    if (user.emailVerificationOtpLastSentAt && (now - user.emailVerificationOtpLastSentAt.getTime()) < MIN_OTP_INTERVAL_MS) {
      const waitSeconds = Math.ceil((MIN_OTP_INTERVAL_MS - (now - user.emailVerificationOtpLastSentAt.getTime())) / 1000);
      return res.status(400).send({ success: false, message: `Please wait ${waitSeconds}s before requesting a new OTP.` });
    }
    const otp = generateOtp();
    user.emailVerificationOtpHash = hashOtp(otp);
    user.emailVerificationOtpExpires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    user.emailVerificationOtpLastSentAt = new Date();
    await user.save();
    const displayName = (user.name && user.name !== 'temp') ? user.name : (email.split('@')[0] || 'User');
    const tpl = buildOtpEmail({ purpose: 'verify-email', name: displayName, otp, expiresMinutes: OTP_EXPIRY_MINUTES });
    // Slightly tweak subject to indicate resend
    await sendEmail({ to: email.toLowerCase(), subject: `${tpl.subject} (Resent)`, text: tpl.text, html: tpl.html });
    return res.status(200).send({ success: true, message: 'OTP resent to email' });
  } catch (err) {
    console.error('Error resending registration OTP:', err);
    return res.status(500).send({ success: false, message: 'Failed to resend OTP' });
  }
};

// Forgot password OTP flow
const requestForgotPasswordOtpController = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).send({ success: false, message: 'Email is required' });
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).send({ success: false, message: 'No account with this email' });
    const now = Date.now();
    if (user.forgotPasswordOtpLastSentAt && (now - user.forgotPasswordOtpLastSentAt.getTime()) < MIN_OTP_INTERVAL_MS) {
      const waitSeconds = Math.ceil((MIN_OTP_INTERVAL_MS - (now - user.forgotPasswordOtpLastSentAt.getTime())) / 1000);
      return res.status(400).send({ success: false, message: `Please wait ${waitSeconds}s before requesting a new OTP.` });
    }
    const otp = generateOtp();
    user.forgotPasswordOtpHash = hashOtp(otp);
    user.forgotPasswordOtpExpires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    user.forgotPasswordOtpLastSentAt = new Date();
    await user.save();
    const displayName = (user.name && user.name !== 'temp') ? user.name : (email.split('@')[0] || 'User');
    const tpl = buildOtpEmail({ purpose: 'forgot-password', name: displayName, otp, expiresMinutes: OTP_EXPIRY_MINUTES });
    await sendEmail({ to: email.toLowerCase(), subject: tpl.subject, text: tpl.text, html: tpl.html });
    return res.status(200).send({ success: true, message: 'Forgot password OTP sent' });
  } catch (err) {
    console.error('Error requesting forgot password OTP:', err);
    return res.status(500).send({ success: false, message: 'Failed to send OTP' });
  }
};

// Step 2a: Verify OTP only and issue a short-lived reset token (does NOT change password)
const checkForgotPasswordOtpController = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).send({ success: false, message: 'Missing required fields' });
    }
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).send({ success: false, message: 'No account with this email' });
    if (!user.forgotPasswordOtpHash || !user.forgotPasswordOtpExpires) {
      return res.status(400).send({ success: false, message: 'No OTP requested for password reset' });
    }
    if (new Date() > user.forgotPasswordOtpExpires) {
      return res.status(400).send({ success: false, message: 'OTP expired. Request a new one.' });
    }
    const valid = verifyOtp(otp, user.forgotPasswordOtpHash);
    if (!valid) return res.status(400).send({ success: false, message: 'Invalid OTP' });
    // Issue a short-lived reset token
    const resetToken = jwt.sign({ email: user.email, purpose: 'pwd-reset' }, process.env.JWT_SECRET, { expiresIn: '10m' });
    return res.status(200).send({ success: true, message: 'OTP verified', resetToken });
  } catch (err) {
    console.error('Error checking forgot password OTP:', err);
    return res.status(500).send({ success: false, message: 'Failed to verify OTP' });
  }
};

// Step 2b: Verify OTP and reset in one call (legacy, still supported)
const verifyForgotPasswordOtpController = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).send({ success: false, message: 'Missing required fields' });
    }
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).send({ success: false, message: 'No account with this email' });
    if (!user.forgotPasswordOtpHash || !user.forgotPasswordOtpExpires) {
      return res.status(400).send({ success: false, message: 'No OTP requested for password reset' });
    }
    if (new Date() > user.forgotPasswordOtpExpires) {
      return res.status(400).send({ success: false, message: 'OTP expired. Request a new one.' });
    }
    const valid = verifyOtp(otp, user.forgotPasswordOtpHash);
    if (!valid) return res.status(400).send({ success: false, message: 'Invalid OTP' });
    if (newPassword.length < 8) {
      return res.status(400).send({ success: false, message: 'New password must be at least 8 characters long' });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    user.password = hashedPassword;
    user.forgotPasswordOtpHash = null;
    user.forgotPasswordOtpExpires = null;
    await user.save();
    return res.status(200).send({ success: true, message: 'Password Reset Successfully' });
  } catch (err) {
    console.error('Error verifying forgot password OTP:', err);
    return res.status(500).send({ success: false, message: 'Password reset failed' });
  }
};

// Step 3: Reset password using reset token issued by checkForgotPasswordOtpController
const resetPasswordWithTokenController = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
      return res.status(400).send({ success: false, message: 'Missing required fields' });
    }
    if (newPassword.length < 8) {
      return res.status(400).send({ success: false, message: 'New password must be at least 8 characters long' });
    }
    let payload;
    try {
      payload = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (e) {
      return res.status(401).send({ success: false, message: 'Invalid or expired reset token' });
    }
    if (payload.purpose !== 'pwd-reset' || !payload.email) {
      return res.status(401).send({ success: false, message: 'Invalid reset token' });
    }
    const user = await userModel.findOne({ email: payload.email.toLowerCase() });
    if (!user) return res.status(404).send({ success: false, message: 'User not found' });
    // Ensure an OTP was requested and still valid or recently verified
    if (!user.forgotPasswordOtpHash || !user.forgotPasswordOtpExpires) {
      return res.status(400).send({ success: false, message: 'No active password reset request' });
    }
    if (new Date() > user.forgotPasswordOtpExpires) {
      return res.status(400).send({ success: false, message: 'Reset window expired. Request a new OTP.' });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    user.password = hashedPassword;
    user.forgotPasswordOtpHash = null;
    user.forgotPasswordOtpExpires = null;
    await user.save();
    return res.status(200).send({ success: true, message: 'Password Reset Successfully' });
  } catch (err) {
    console.error('Error resetting password with token:', err);
    return res.status(500).send({ success: false, message: 'Password reset failed' });
  }
};

const registerController = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(409).send({
        success: false,
        message: "An account with this email already exists. Please sign in.",
      });
    }
    if (!req.body.name || !email || !req.body.password) {
      return res.status(400).send({ success: false, message: "Name, email and password are required." });
    }
    req.body.email = email;

    const password = req.body.password;
    if (password.length < 8) {
      return res.status(400).send({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    req.body.password = hashedPassword;

    const newUser = new userModel({
      name: String(req.body.name).trim(),
      email,
      password: hashedPassword,
      emailVerified: true,
    });
    await newUser.save();
    res.status(201).send({ message: "Registered Successfully", success: true });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue);
      return res.status(400).send({
        success: false,
        message: `${field[0]} already exists. Please use another ${field[0]}.`,
      });
    }
    res.status(500).send({
      success: false,
      message: `Registration failed: ${error.message}`,
    });
  }
};

const loginController = async (req, res) => {
  try {
    const user = await userModel.findOne({ email: String(req.body.email || "").trim().toLowerCase() });
    if (!user) {
      return res
        .status(200)
        .send({ message: "user not found", success: false });
    }
    if (user.isBlocked) {
      return res.status(403).send({
        success: false,
        message: "Your account has been blocked",
        blockReason: user.blockReason,
        isBlocked: true
      });
    }

    const isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch) {
      return res
        .status(200)
        .send({ message: "Invalid Email or Password", success: false });
    }

    const token = jwt.sign({
      id: user._id,
      isAdmin: user.isAdmin,
      isNGO: user.isNGO,
      role: user.isNGO ? "ngo" : "user"
    }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    const userWithoutPassword = {
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      isNGO: user.isNGO,
      isBlocked: user.isBlocked,
      blockReason: user.blockReason,
      latitude: user.latitude ?? null,
      longitude: user.longitude ?? null,
      blockedAt: user.blockedAt,
      createdAt: user.createdAt
    };

    res.status(200).send({
      message: "Login Success",
      success: true,
      token,
      user: {
        ...userWithoutPassword,
        rewardPoints: user.rewardPoints ?? 0,
        totalDonations: user.totalDonations ?? 0,
        totalMealsDonated: user.totalMealsDonated ?? 0,
      }
    });
  } catch (error) {
    res.status(500).send({
      message: `Login error: ${error.message}`,
      success: false
    });
  }
};

const forgotPasswordController = async (req, res) => {
  try {
    return res.status(400).send({ success: false, message: "This endpoint is deprecated. Please use the OTP flow instead." });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Password reset failed",
      error: error.message,
    });
  }
};

const authController = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).send({
        message: "User not authenticated",
        success: false,
      });
    }

    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).send({
        message: "User not found",
        success: false,
      });
    }

    if (user.isBlocked) {
      return res.status(403).send({
        success: false,
        message: "Your account has been blocked",
        blockReason: user.blockReason,
        blockedAt: user.blockedAt,
        isBlocked: true
      });
    }

    const userWithoutPassword = {
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      isNGO: user.isNGO,
      isBlocked: user.isBlocked,
      blockReason: user.blockReason,
      blockedAt: user.blockedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      notification: user.notification
    };

    res.status(200).send({
      success: true,
      data: {
        ...userWithoutPassword,
        rewardPoints: user.rewardPoints ?? 0,
        totalDonations: user.totalDonations ?? 0,
        totalMealsDonated: user.totalMealsDonated ?? 0,
      },
    });
  } catch (error) {
    res.status(500).send({
      message: "Authentication error",
      success: false,
      error: error.message,
    });
  }
};

const applyNGOController = async (req, res) => {
  try {
    console.log("🔍 NGO Application Request Body:", JSON.stringify(req.body, null, 2));
    console.log("🔍 User ID:", req.user.id);

    const {
      ngoName,
      email,
      phone,
      address,
      city,
      registrationNumber,
      description,
      website,
      establishedYear,
      areasOfFocus,
      latitude,
      longitude
    } = req.body;

    const user = await userModel.findById(req.user.id);
    if (user.isBlocked) {
      return res.status(403).send({
        success: false,
        message: "Your account has been blocked. Cannot submit NGO application.",
        isBlocked: true
      });
    }

    const requiredFields = {
      ngoName, email, phone, address, city, registrationNumber, description
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => !value || value.toString().trim() === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).send({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
        missingFields
      });
    }

    const existingUserNGO = await ngoModel.findOne({ userId: req.user.id });
    if (existingUserNGO) {
      return res.status(400).send({
        success: false,
        message: "You have already submitted an NGO application",
      });
    }

    const existingRegNGO = await ngoModel.findOne({ registrationNumber });
    if (existingRegNGO) {
      return res.status(400).send({
        success: false,
        message: "NGO with this registration number already exists",
      });
    }

    if (description.length < 50) {
      return res.status(400).send({
        success: false,
        message: "Description must be at least 50 characters long",
        currentLength: description.length
      });
    }

    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).send({
        success: false,
        message: "Phone number must be exactly 10 digits",
        provided: phone
      });
    }

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).send({
        success: false,
        message: "Please enter a valid email address",
        provided: email
      });
    }

    if (website && !/^https?:\/\/.+\.+.+/.test(website)) {
      return res.status(400).send({
        success: false,
        message: "Please enter a valid website URL",
        provided: website
      });
    }

    if (establishedYear) {
      const year = parseInt(establishedYear);
      const currentYear = new Date().getFullYear();
      if (year < 1900 || year > currentYear) {
        return res.status(400).send({
          success: false,
          message: `Established year must be between 1900 and ${currentYear}`,
          provided: establishedYear
        });
      }
    }

    if (!areasOfFocus || areasOfFocus.length === 0) {
      return res.status(400).send({
        success: false,
        message: "Please select at least one area of focus",
      });
    }

    const newNGO = new ngoModel({
      userId: req.user.id,
      ngoName,
      email: email.toLowerCase(),
      phone,
      address,
      city,
      registrationNumber,
      description,
      website: website || "",
      establishedYear: establishedYear || null,
      areasOfFocus: areasOfFocus || [],
      // Persist latitude/longitude if provided (parse to Number or set null)
      latitude: latitude !== undefined && latitude !== null && latitude !== '' ? parseFloat(latitude) : null,
      longitude: longitude !== undefined && longitude !== null && longitude !== '' ? parseFloat(longitude) : null,
      status: "pending",
    });

    await newNGO.save();

    const adminUser = await userModel.findOne({ isAdmin: true });
    if (adminUser) {
      adminUser.notification = adminUser.notification || [];
      adminUser.notification.push({
        type: "new-ngo-application",
        message: `${ngoName} has applied for NGO approval`,
        data: {
          ngoId: newNGO._id,
          ngoName: ngoName,
        },
        onClickPath: "/admin/ngo-requests",
        date: new Date(),
        read: false
      });
      await adminUser.save();
    }

    res.status(201).send({
      success: true,
      message: "NGO application submitted successfully. Waiting for admin approval.",
      data: {
        id: newNGO._id,
        ngoName: newNGO.ngoName,
        status: newNGO.status,
        appliedAt: newNGO.createdAt
      },
    });
  } catch (error) {
    console.error("❌ NGO Application Error:", error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).send({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).send({
        success: false,
        message: `${field} already exists. Please use a different ${field}.`
      });
    }

    res.status(500).send({
      success: false,
      message: "Internal server error while applying for NGO",
      error: error.message
    });
  }
};

const getMyNGOApplicationController = async (req, res) => {
  try {
    const ngoApplication = await ngoModel.findOne({
      userId: req.user.id
    }).populate('userId', 'name email');

    if (!ngoApplication) {
      return res.status(404).send({
        success: false,
        message: "No NGO application found",
      });
    }

    res.status(200).send({
      success: true,
      message: "NGO application fetched successfully",
      data: ngoApplication,
    });
  } catch (error) {
    console.error("Error in getMyNGOApplicationController:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching NGO application",
      error: error.message,
    });
  }
};

const getUserNotificationsController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "User not found",
      });
    }

    const allNotifications = (user.notification || []).sort((a, b) => new Date(b.date) - new Date(a.date));

    res.status(200).json({
      success: true,
      data: allNotifications,
    });
  } catch (error) {
    console.error("Error in getUserNotificationsController:", error);
    res.status(200).json({
      success: false,
      message: "Error fetching notifications",
      error: error.message,
    });
  }
};

const markNotificationReadController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    const notificationId = req.params.notificationId;

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "User not found",
      });
    }

    const notification = user.notification.find(n => n._id.toString() === notificationId);

    if (notification) {
      notification.read = true;
      await user.save();

      res.status(200).json({
        success: true,
        message: "Notification marked as read",
      });
    } else {
      res.status(200).json({
        success: false,
        message: "Notification not found",
      });
    }
  } catch (error) {
    console.error("Error in markNotificationReadController:", error);
    res.status(200).json({
      success: false,
      message: "Error updating notification",
      error: error.message,
    });
  }
};

const markNotificationUnreadController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    const notificationId = req.params.notificationId;

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "User not found",
      });
    }

    const notification = user.notification.find(n => n._id.toString() === notificationId);

    if (notification) {
      notification.read = false;
      await user.save();

      res.status(200).json({
        success: true,
        message: "Notification marked as unread",
      });
    } else {
      res.status(200).json({
        success: false,
        message: "Notification not found",
      });
    }
  } catch (error) {
    console.error("Error in markNotificationUnreadController:", error);
    res.status(200).json({
      success: false,
      message: "Error updating notification",
      error: error.message,
    });
  }
};

const markAllNotificationsReadController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.notification && user.notification.length > 0) {
      user.notification.forEach(n => { n.read = true });
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.error("Error in markAllNotificationsReadController:", error);
    res.status(200).json({
      success: false,
      message: "Error updating notifications",
      error: error.message,
    });
  }
};

const deleteNotificationController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    const notificationId = req.params.notificationId;

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "User not found",
      });
    }

    const initialCount = user.notification.length;

    user.notification = user.notification.filter(n => n._id.toString() !== notificationId);

    if (user.notification.length !== initialCount) {
      await user.save();
      res.status(200).json({
        success: true,
        message: "Notification deleted successfully",
      });
    } else {
      res.status(200).json({
        success: false,
        message: "Notification not found",
      });
    }
  } catch (error) {
    console.error("Error in deleteNotificationController:", error);
    res.status(200).json({
      success: false,
      message: "Error deleting notification",
      error: error.message,
    });
  }
};

const deleteAllNotificationsController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);

    if (!user) {
      return res.status(200).json({
        success: false,
        message: "User not found",
      });
    }

    const deletedCount = user.notification.length;

    user.notification = [];
    await user.save();

    res.status(200).json({
      success: true,
      message: `All notifications deleted successfully (${deletedCount} notifications removed)`,
      deletedCount: deletedCount,
    });
  } catch (error) {
    console.error("Error in deleteAllNotificationsController:", error);
    res.status(200).json({
      success: false,
      message: "Error deleting all notifications",
      error: error.message,
    });
  }
};



module.exports = {
  loginController,
  registerController,
  authController,
  applyNGOController,
  getMyNGOApplicationController,
  forgotPasswordController,
  getUserNotificationsController,
  markNotificationReadController,
  markNotificationUnreadController,
  markAllNotificationsReadController,
  deleteNotificationController,
  deleteAllNotificationsController,
  requestRegistrationOtpController,
  verifyRegistrationOtpController,
  resendRegistrationOtpController,
  generateRegistrationOtpForAdminController,
  // new lightweight verify (OTP only) can be added later if needed
  requestForgotPasswordOtpController,
  checkForgotPasswordOtpController,
  verifyForgotPasswordOtpController
  , resetPasswordWithTokenController
};