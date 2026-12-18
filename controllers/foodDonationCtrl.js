const FoodDonationModel = require("../models/foodDonationModel");
const ngoModel = require("../models/ngoModel");
const userModel = require("../models/userModels");
const moment = require("moment");

const createFoodDonationController = async (req, res) => {
  try {
    const {
      ngoId,
      foodType,
      vegMemberCount,
      nonvegMemberCount,
      pickupAddress,
      pickupLandmark,
      pickupCity,
      pickupPincode,
      pickupDate,
      pickupTime,
      specialInstructions,
      contactPhone,
      contactEmail
    } = req.body;

    if (!ngoId) {
      return res.status(400).json({
        success: false,
        message: "NGO ID is required"
      });
    }

    const ngo = await ngoModel.findOne({ _id: ngoId, status: "approved" });
    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found or not approved"
      });
    }

    const donationData = {
      ngoId,
      userId: req.user.id,
      foodType,
      pickupAddress,
      pickupLandmark: pickupLandmark || "",
      pickupCity,
      pickupPincode,
      pickupDate: new Date(pickupDate),
      pickupTime,
      specialInstructions: specialInstructions || "",
      contactPhone,
      contactEmail,
      vegMemberCount: 0,
      nonvegMemberCount: 0
    };

    if (foodType === "veg" || foodType === "both") {
      if (!vegMemberCount || vegMemberCount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Veg member count is required and must be greater than 0"
        });
      }
      donationData.vegMemberCount = parseInt(vegMemberCount);
    }

    if (foodType === "nonveg" || foodType === "both") {
      if (!nonvegMemberCount || nonvegMemberCount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Non-veg member count is required and must be greater than 0"
        });
      }
      donationData.nonvegMemberCount = parseInt(nonvegMemberCount);
    }

    const newDonation = new FoodDonationModel(donationData);
    await newDonation.save();

    await newDonation.populate('ngoId', 'ngoName email phone address city userId');

    await sendNotificationToNGO(newDonation, ngo);

    res.status(201).json({
      success: true,
      message: "Food donation created successfully",
      data: newDonation
    });

  } catch (error) {
    console.error("❌ Error in createFoodDonationController:", error);
    console.error("❌ Error stack:", error.stack);
    
    if (error.name === 'MongoNetworkError' || error.message.includes('ECONNRESET')) {
      return res.status(503).json({
        success: false,
        message: "Database connection issue. Please try again in a moment."
      });
    }
    
    res.status(500).json({
      success: false,
      message: "Error creating food donation",
      error: error.message
    });
  }
};

const sendNotificationToNGO = async (donation, ngo) => {
  try {
    const ngoUser = await userModel.findById(ngo.userId);
    if (!ngoUser) {
      return;
    }

    const totalMeals = (donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0);
    
    const notificationMessage = `🍽️ New Food Donation! ${totalMeals} meals from ${donation.contactPhone}. Pickup: ${moment(donation.pickupDate).format('DD/MM/YYYY')} at ${donation.pickupTime}`;
    
    const newNotification = {
      message: notificationMessage,
      type: 'success',
      onClickPath: '/ngo-donations',
      date: new Date(),
      read: false,
      data: {
        donationId: donation._id.toString(),
        ngoId: ngo._id.toString(),
        donorPhone: donation.contactPhone,
        pickupDate: donation.pickupDate,
        pickupTime: donation.pickupTime,
        totalMeals: totalMeals
      }
    };

    ngoUser.notification.push(newNotification);
    
    if (ngoUser.notification.length > 50) {
      ngoUser.notification = ngoUser.notification.slice(-50);
    }
    
    await ngoUser.save();
    
  } catch (error) {
    console.error("❌ Error sending notification to NGO:", error);
  }
};

const getUserFoodDonationsController = async (req, res) => {
  try {
    const { status, foodType, startDate, endDate } = req.query;
    
    let query = { userId: req.user.id };

    if (status) query.status = status;
    if (foodType) query.foodType = foodType;
    
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate + 'T23:59:59.999Z')
      };
    }

    const donations = await FoodDonationModel.find(query)
      .populate('ngoId', 'ngoName email phone address city')
      .sort({ createdAt: -1 });

    const transformedDonations = donations.map(donation => ({
      ...donation.toObject(),
      ngoDetails: donation.ngoId
    }));

    res.status(200).json({
      success: true,
      message: "User food donations fetched successfully",
      data: transformedDonations
    });

  } catch (error) {
    console.error("Error in getUserFoodDonationsController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching user food donations",
      error: error.message
    });
  }
};

const getUserActiveDonationsController = async (req, res) => {
  try {
    const donations = await FoodDonationModel.find({ 
      userId: req.user.id,
      status: { $in: ['pending', 'confirmed'] }
    })
      .populate('ngoId', 'ngoName email phone address city')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Active food donations fetched successfully",
      data: donations
    });

  } catch (error) {
    console.error("Error in getUserActiveDonationsController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching active food donations",
      error: error.message
    });
  }
};

const getNGOFoodDonationsController = async (req, res) => {
  try {
    const ngo = await ngoModel.findOne({ userId: req.user.id });
    
    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO profile not found"
      });
    }

    const donations = await FoodDonationModel.find({ ngoId: ngo._id })
      .populate('userId', 'name email rewardPoints totalDonations totalMealsDonated')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "NGO food donations fetched successfully",
      data: donations
    });

  } catch (error) {
    console.error("Error in getNGOFoodDonationsController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching NGO food donations",
      error: error.message
    });
  }
};

const updateFoodDonationStatusController = async (req, res) => {
  try {
    const { donationId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!["pending", "confirmed", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    const donation = await FoodDonationModel.findById(donationId)
      .populate('ngoId', 'ngoName userId')
      .populate('userId', 'name email rewardPoints totalDonations totalMealsDonated');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Food donation not found"
      });
    }

    const userNGO = await ngoModel.findOne({ userId: req.user.id });
    
    if (!userNGO) {
      return res.status(403).json({
        success: false,
        message: "NGO profile not found for this user"
      });
    }

    const isAuthorized = donation.ngoId && 
                        userNGO._id.toString() === donation.ngoId._id.toString();

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this donation. Only the assigned NGO can update status."
      });
    }

    const oldStatus = donation.status;

    donation.status = status;
    if (rejectionReason) {
      donation.cancellationReason = rejectionReason;
    }
    
    await donation.save();

    if (status === 'completed' && oldStatus !== 'completed') {
      await updateUserRewardsAndStats(donation);
    }

    if (status === 'cancelled' && oldStatus === 'completed') {
      await removeUserRewardsAndStats(donation);
    }

    await sendStatusUpdateNotification(donation, oldStatus, status);

    res.status(200).json({
      success: true, 
      message: `Food donation status updated to ${status}`,
      data: donation
    });

  } catch (error) {
    console.error("❌ Error in updateFoodDonationStatusController:", error);
    res.status(500).json({
      success: false,
      message: "Error updating food donation status",
      error: error.message
    });
  }
};

const sendStatusUpdateNotification = async (donation, oldStatus, newStatus) => {
  try {
    const user = await userModel.findById(donation.userId._id);
    if (!user) return;

    let notificationMessage = '';
    let notificationType = 'info';

    if (newStatus === 'confirmed') {
      notificationMessage = `✅ Your donation has been accepted by ${donation.ngoId.ngoName}. They will contact you for pickup.`;
      notificationType = 'success';
    } else if (newStatus === 'completed') {
      notificationMessage = `🎉 Your donation has been completed! Thank you for your contribution.`;
      notificationType = 'success';
    } else if (newStatus === 'cancelled') {
      notificationMessage = `❌ Your donation has been cancelled by ${donation.ngoId.ngoName}. Reason: ${donation.cancellationReason || 'Not specified'}`;
      notificationType = 'error';
    }

    if (notificationMessage) {
      const newNotification = {
        message: notificationMessage,
        type: notificationType,
        onClickPath: '/user/donations',
        date: new Date(),
        read: false,
        data: {
          donationId: donation._id.toString(),
          ngoName: donation.ngoId.ngoName,
          oldStatus,
          newStatus,
          cancellationReason: donation.cancellationReason
        }
      };

      user.notification.push(newNotification);
      
      if (user.notification.length > 50) {
        user.notification = user.notification.slice(-50);
      }
      
      await user.save();
    }

  } catch (error) {
    console.error("Error sending status update notification:", error);
  }
};

const updateUserRewardsAndStats = async (donation) => {
  try {
    const user = await userModel.findById(donation.userId._id);
    if (!user) return;

    const totalMeals = (donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0);
    const pointsEarned = totalMeals * 10;

    user.rewardPoints += pointsEarned;
    user.totalDonations += 1;
    user.totalMealsDonated += totalMeals;

    await user.save();

    await sendRewardNotification(user, donation, pointsEarned, totalMeals);

  } catch (error) {
    console.error("Error updating user rewards:", error);
  }
};

const removeUserRewardsAndStats = async (donation) => {
  try {
    const user = await userModel.findById(donation.userId._id);
    if (!user) return;

    const totalMeals = (donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0);
    const pointsToRemove = totalMeals * 10;

    user.rewardPoints = Math.max(0, user.rewardPoints - pointsToRemove);
    user.totalDonations = Math.max(0, user.totalDonations - 1);
    user.totalMealsDonated = Math.max(0, user.totalMealsDonated - totalMeals);

    await user.save();

  } catch (error) {
    console.error("Error removing user rewards:", error);
  }
};

const sendRewardNotification = async (user, donation, pointsEarned, totalMeals) => {
  try {
    const notificationMessage = `🎉 Donation Completed! You earned ${pointsEarned} reward points for donating ${totalMeals} meals.`;
    
    const newNotification = {
      message: notificationMessage,
      type: 'success',
      onClickPath: '/user/donations',
      date: new Date(),
      read: false,
      data: {
        donationId: donation._id.toString(),
        pointsEarned: pointsEarned,
        totalMeals: totalMeals,
        donationDate: donation.pickupDate
      }
    };

    user.notification.push(newNotification);
    
    if (user.notification.length > 50) {
      user.notification = user.notification.slice(-50);
    }
    
    await user.save();

  } catch (error) {
    console.error("Error sending reward notification:", error);
  }
};

const getFoodDonationByIdController = async (req, res) => {
  try {
    const { donationId } = req.params;

    const donation = await FoodDonationModel.findById(donationId)
      .populate('ngoId', 'ngoName email phone address city')
      .populate('userId', 'name email rewardPoints totalDonations totalMealsDonated');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Food donation not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Food donation fetched successfully",
      data: donation
    });

  } catch (error) {
    console.error("Error in getFoodDonationByIdController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching food donation",
      error: error.message
    });
  }
};

const cancelFoodDonationController = async (req, res) => {
  try {
    const { donationId } = req.params;
    const { cancellationReason } = req.body;
    const donation = await FoodDonationModel.findById(donationId)
      .populate('ngoId', 'ngoName userId')
      .populate('userId', 'name email');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Food donation not found"
      });
    }

    if (donation.userId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this donation"
      });
    }

    if (donation.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: "Only pending donations can be cancelled"
      });
    }

    donation.status = 'cancelled';
    donation.cancellationReason = cancellationReason || "Donor cancelled the donation";
    await donation.save();

    await sendCancellationNotificationToNGO(donation, donation.ngoId);

    res.status(200).json({
      success: true,
      message: "Donation cancelled successfully",
      data: donation
    });

  } catch (error) {
    console.error("❌ Error in cancelFoodDonationController:", error);
    res.status(500).json({
      success: false,
      message: "Error cancelling food donation",
      error: error.message
    });
  }
};

const sendCancellationNotificationToNGO = async (donation, ngo) => {
  try {
    const ngoUser = await userModel.findById(ngo.userId);
    if (!ngoUser) {
      return;
    }

    const totalMeals = (donation.vegMemberCount || 0) + (donation.nonvegMemberCount || 0);
    
    const notificationMessage = `❌ Donation Cancelled! ${totalMeals} meals from ${donation.contactPhone} has been cancelled.`;
    
    const newNotification = {
      message: notificationMessage,
      type: 'error',
      onClickPath: '/ngo-donations',
      date: new Date(),
      read: false,
      data: {
        donationId: donation._id.toString(),
        ngoId: ngo._id.toString(),
        donorPhone: donation.contactPhone,
        cancellationReason: donation.cancellationReason
      }
    };

    ngoUser.notification.push(newNotification);
    
    if (ngoUser.notification.length > 50) {
      ngoUser.notification = ngoUser.notification.slice(-50);
    }
    
    await ngoUser.save();
    
  } catch (error) {
    console.error("❌ Error sending cancellation notification to NGO:", error);
  }
};

const updateFoodDonationController = async (req, res) => {
  try {
    const { donationId } = req.params;
    const {
      foodType,
      vegMemberCount,
      nonvegMemberCount,
      pickupAddress,
      pickupLandmark,
      pickupCity,
      pickupPincode,
      pickupDate,
      pickupTime,
      specialInstructions,
      contactPhone,
      contactEmail
    } = req.body;

    const donation = await FoodDonationModel.findById(donationId)
      .populate('ngoId', 'ngoName userId')
      .populate('userId', 'name email');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Food donation not found"
      });
    }

    if (donation.userId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this donation"
      });
    }

    if (donation.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: "Only pending donations can be updated"
      });
    }

    if (!foodType || !pickupAddress || !pickupCity || !pickupPincode || !pickupDate || !pickupTime || !contactPhone || !contactEmail) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided"
      });
    }

    const updateData = {
      foodType,
      pickupAddress,
      pickupLandmark: pickupLandmark || "",
      pickupCity,
      pickupPincode,
      pickupDate: new Date(pickupDate),
      pickupTime,
      specialInstructions: specialInstructions || "",
      contactPhone,
      contactEmail,
      vegMemberCount: 0,
      nonvegMemberCount: 0
    };

    if (foodType === "veg" || foodType === "both") {
      if (!vegMemberCount || vegMemberCount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Vegetarian meal count must be greater than 0"
        });
      }
      updateData.vegMemberCount = parseInt(vegMemberCount);
    }

    if (foodType === "nonveg" || foodType === "both") {
      if (!nonvegMemberCount || nonvegMemberCount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Non-vegetarian meal count must be greater than 0"
        });
      }
      updateData.nonvegMemberCount = parseInt(nonvegMemberCount);
    }

    if (foodType === "veg") {
      updateData.nonvegMemberCount = 0;
    }

    if (foodType === "nonveg") {
      updateData.vegMemberCount = 0;
    }

    const updatedDonation = await FoodDonationModel.findByIdAndUpdate(
      donationId,
      updateData,
      { new: true, runValidators: true }
    ).populate('ngoId', 'ngoName email phone address city');

    res.status(200).json({
      success: true,
      message: "Donation updated successfully",
      data: updatedDonation
    });

  } catch (error) {
    console.error("❌ Error in updateFoodDonationController:", error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: errors
      });
    }
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: "Invalid donation ID"
      });
    }
    
    res.status(500).json({
      success: false,
      message: "Error updating donation",
      error: error.message
    });
  }
};

module.exports = {
  createFoodDonationController,
  getUserFoodDonationsController,
  getUserActiveDonationsController,
  getNGOFoodDonationsController,
  updateFoodDonationStatusController,
  getFoodDonationByIdController,
  cancelFoodDonationController,
  updateFoodDonationController 
};