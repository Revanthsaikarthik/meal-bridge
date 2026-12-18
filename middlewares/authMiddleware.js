const JWT = require("jsonwebtoken");
const userModel = require("../models/userModels");

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).send({
        success: false,
        message: "Auth Failed: Token is missing or invalid.",
      });
    }

    const token = authHeader.split(" ")[1];
    
    const decode = JWT.verify(token, process.env.JWT_SECRET);
    
    const user = await userModel.findById(decode.id);
    if (!user) {
      return res.status(401).send({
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
    
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      isNGO: user.isNGO,
      isAdmin: user.isAdmin
    };

    if (user.isNGO) {
      try {
        const ngoModel = require('../models/ngoModel');
        const ngoProfile = await ngoModel.findOne({ userId: user._id, status: 'approved' }).select('_id');
        if (ngoProfile) {
          req.user.ngoProfileId = ngoProfile._id.toString();
        }
      } catch (e) {
        console.warn('Could not attach ngoProfileId in authMiddleware:', e.message);
      }
    }
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).send({
      success: false,
      message: "Server error in authentication",
    });
  }
};