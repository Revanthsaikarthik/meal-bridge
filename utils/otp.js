const crypto = require('crypto');

// Generate a 6-digit numeric OTP as a string
function generateOtp() {
  return (Math.floor(100000 + Math.random() * 900000)).toString();
}

// Hash the OTP for secure storage (do not store plain text)
function hashOtp(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

// Verify provided OTP against stored hash
function verifyOtp(otp, hash) {
  if (!otp || !hash) return false;
  const attemptHash = hashOtp(otp);
  return attemptHash === hash;
}

module.exports = { generateOtp, hashOtp, verifyOtp };
