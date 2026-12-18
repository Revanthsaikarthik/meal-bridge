const userModel = require("../models/userModels");
const ngoModel = require("../models/ngoModel");

const ngoMiddleware = async (req, res, next) => {
  try {

    if (!req.user.isNGO) {
      return res.status(403).send({
        success: false,
        message: "Access denied. User account is not registered as an NGO."
      });
    }

    const ngoProfile = await ngoModel.findOne({ 
      userId: req.user.id,
      status: "approved" 
    });

    if (!ngoProfile) {

      return res.status(403).send({
        success: false,
        message: "Access denied. No approved NGO profile found or NGO is not approved yet."
      });
    }

    req.ngoProfile = {
      _id: ngoProfile._id,
      ngoName: ngoProfile.ngoName,
      userId: ngoProfile.userId
    };
    
    req.user.ngoProfileId = ngoProfile._id.toString();
    
    next();
  } catch (error) {
    console.error('❌ NGO middleware error:', error);
    res.status(500).send({
      success: false,
      message: "Error in NGO middleware",
      error: error.message
    });
  }
};

module.exports = ngoMiddleware;