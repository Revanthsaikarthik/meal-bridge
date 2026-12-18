const FundDonation = require('../models/fundDonationModel');

// donate to platform (no specific fund needed)
exports.donateToPlatform = async (req, res) => {
  try {
    const { amount, adminPercentage = 0, paymentType, upiId, cardDetails, walletName, walletPhone } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).send({ success: false, message: 'Invalid amount' });
    }
    if (!paymentType || !['UPI', 'Cards', 'Card', 'Wallet'].includes(paymentType)) {
      return res.status(400).send({ success: false, message: 'Invalid payment type' });
    }

    // Normalize and sanitize inputs
    const normalizedType = paymentType === 'Card' ? 'Cards' : paymentType;
    const sanitizedUpi = typeof upiId === 'string' ? upiId.replace(/\s+/g, '') : upiId;
    const sanitizedCard = cardDetails ? {
      ...cardDetails,
      number: typeof cardDetails.number === 'string' ? cardDetails.number.replace(/\s+/g, '') : cardDetails.number,
    } : undefined;
    const sanitizedWalletPhone = typeof walletPhone === 'string' ? walletPhone.replace(/\s+/g, '') : walletPhone;

    const pct = Math.max(0, Math.min(100, Number(adminPercentage) || 0));
    const adminShare = Number(((amount * pct) / 100).toFixed(2));
    const platformShare = Number((amount - adminShare).toFixed(2));

    // Transaction ID generation based on payment type
    let transactionId = '';
    if (normalizedType === 'UPI') {
      // 12-digit numeric
      transactionId = Math.floor(100000000000 + Math.random() * 900000000000).toString();
    } else if (normalizedType === 'Cards') {
      // 12-23 digits, numeric or alphanumeric
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const len = Math.floor(Math.random() * 12) + 12; // 12 to 23
      transactionId = Array.from({length: len}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    } else if (normalizedType === 'Wallet') {
      // Alphanumeric, variable length (10-16)
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const len = Math.floor(Math.random() * 7) + 10; // 10 to 16
      transactionId = Array.from({length: len}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    }

    const donation = await FundDonation.create({
      userId: req.user?.id || null,
      amount,
      adminPercentage: pct,
      adminShare,
      platformShare,
      paymentPlatform: 'razorpay',
  paymentType: normalizedType,
  upiId: normalizedType === 'UPI' ? sanitizedUpi : undefined,
  cardDetails: normalizedType === 'Cards' ? sanitizedCard : undefined,
  walletName: normalizedType === 'Wallet' ? walletName : undefined,
  walletPhone: normalizedType === 'Wallet' ? sanitizedWalletPhone : undefined,
      transactionId
    });

    res.send({ 
      success: true, 
      data: { 
        donation, 
        breakdown: { adminShare, platformShare },
        transactionId
      } 
    });
  } catch (error) {
    console.error('donateToPlatform error', error);
    res.status(500).send({ success: false, message: 'Unable to process donation' });
  }
};

// get donation history for user
exports.getUserDonations = async (req, res) => {
  try {
    const donations = await FundDonation.find({ userId: req.user.id })
      .sort({ createdAt: -1 });
    
    res.send({ success: true, data: donations });
  } catch (error) {
    console.error('getUserDonations error', error);
    res.status(500).send({ success: false, message: 'Unable to fetch donations' });
  }
};

// get all donations (admin only)
exports.getAllDonations = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).send({ success: false, message: 'Access denied' });
    }

    const donations = await FundDonation.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });
    
    res.send({ success: true, data: donations });
  } catch (error) {
    console.error('getAllDonations error', error);
    res.status(500).send({ success: false, message: 'Unable to fetch all donations' });
  }
};

// get donation statistics (admin only)
exports.getDonationStats = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).send({ success: false, message: 'Access denied' });
    }

    const totalDonations = await FundDonation.aggregate([
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          totalAdminShare: { $sum: '$adminShare' },
          totalPlatformShare: { $sum: '$platformShare' },
          count: { $sum: 1 }
        }
      }
    ]);

    const recentDonations = await FundDonation.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.send({
      success: true,
      data: {
        summary: totalDonations[0] || { totalAmount: 0, totalAdminShare: 0, totalPlatformShare: 0, count: 0 },
        recentDonations
      }
    });
  } catch (error) {
    console.error('getDonationStats error', error);
    res.status(500).send({ success: false, message: 'Unable to fetch donation statistics' });
  }
};