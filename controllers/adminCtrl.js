const ngoModel = require("../models/ngoModel");
const userModel = require("../models/userModels");

const getAllUsersController = async (req, res) => {
  try {
    const users = await userModel.find({});
    res.status(200).send({
      success: true,
      message: "users data list",
      data: users,
    });
  } catch (error) {

    res.status(500).send({
      success: false,
      message: "erorr while fetching users",
      error,
    });
  }
};

const getAllNGOController = async (req, res) => {
  try {
    const ngo = await ngoModel.find({});
    res.status(200).send({
      success: true,
      message: "NGO Data list",
      data: ngo,
    });
  } catch (error) {

    res.status(500).send({
      success: false,
      message: "error while getting ngos data",
      error,
    });
  }
};

const getAllDonationsController = async (req, res) => {
  try {
    const FoodDonationModel = require("../models/foodDonationModel");
    
    // Support date filtering for calendar view
    const { date, startDate, endDate } = req.query;
    let query = {};
    
    if (date) {
      // Filter by specific date (for calendar selection)
      const startOfDay = new Date(date);
      const endOfDay = new Date(date);
      endOfDay.setDate(endOfDay.getDate() + 1);
      
      query.createdAt = {
        $gte: startOfDay,
        $lt: endOfDay
      };
    } else if (startDate && endDate) {
      // Filter by date range (for analytics)
      query.createdAt = {
        $gte: new Date(startDate),
        $lt: new Date(endDate)
      };
    }

    const donations = await FoodDonationModel.find(query)
      .populate("ngoId", "ngoName email phone address city")
      .populate("userId", "name email phone rewardPoints")
      .sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      message: "All donations fetched successfully",
      data: donations,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Error while fetching donations",
      error: error.message,
    });
  }
};

const getDonationsByDateController = async (req, res) => {
  try {
    const FoodDonationModel = require("../models/foodDonationModel");
    const { date } = req.params;

    if (!date) {
      return res.status(400).send({
        success: false,
        message: "Date parameter is required",
      });
    }

    const startOfDay = new Date(date);
    const endOfDay = new Date(date);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const donations = await FoodDonationModel.find({
      $or: [
        { createdAt: { $gte: startOfDay, $lt: endOfDay } },
        { pickupDate: { $gte: startOfDay, $lt: endOfDay } }
      ]
    })
      .populate("ngoId", "ngoName email phone address city")
      .populate("userId", "name email phone rewardPoints")
      .sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      message: `Donations for ${date} fetched successfully`,
      data: donations,
      date: date,
      count: donations.length
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Error while fetching donations by date",
      error: error.message,
    });
  }
};

const getAnalyticsController = async (req, res) => {
  try {
    const FoodDonationModel = require("../models/foodDonationModel");
    const rewardModel = require("../models/rewardModel");
  const FundDonationModel = require("../models/fundDonationModel");

    // Support date range filtering for analytics
    const { startDate, endDate } = req.query;
    let donationMatch = {};
    
    if (startDate && endDate) {
      // include the whole endDate day (make end exclusive > end of day)
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      donationMatch.createdAt = {
        $gte: start,
        $lt: end
      };
    }

    // Basic counts with date filtering
    const [totalUsers, totalNGOs, totalDonations, totalRewards] = await Promise.all([
      userModel.countDocuments({}),
      ngoModel.countDocuments({}),
      FoodDonationModel.countDocuments(donationMatch),
      rewardModel.countDocuments({}),
    ]);

    // Donations by city with total meals and count
    const donationsByCity = await FoodDonationModel.aggregate([
      { $match: donationMatch },
      {
        $group: {
          _id: "$pickupCity",
          count: { $sum: 1 },
          totalMeals: { $sum: { $add: ["$vegMemberCount", "$nonvegMemberCount"] } },
        },
      },
      { $sort: { totalMeals: -1, count: -1 } },
      { $project: { city: "$_id", count: 1, totalMeals: 1, _id: 0 } },
    ]);

    // NGOs by city
    const ngosByCity = await ngoModel.aggregate([
      { $group: { _id: "$city", count: { $sum: 1 } } },
      { $project: { city: "$_id", count: 1, _id: 0 } },
      { $sort: { count: -1 } },
    ]);

    // Users by city: users collection doesn't store city; derive users active in cities by their donations
    const usersByCity = await FoodDonationModel.aggregate([
      { $match: donationMatch },
      { $group: { _id: { city: "$pickupCity", user: "$userId" } } },
      { $group: { _id: "$_id.city", uniqueUsers: { $sum: 1 } } },
      { $project: { city: "$_id", uniqueUsers: 1, _id: 0 } },
      { $sort: { uniqueUsers: -1 } },
    ]);

    // Donations by day for last 30 days or custom range
    let dateRangeFilter = { createdAt: { $gte: new Date(new Date().setDate(new Date().getDate() - 29)) } };
    
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      dateRangeFilter.createdAt = {
        $gte: start,
        $lt: end
      };
    }

    const donationsByDay = await FoodDonationModel.aggregate([
      { $match: dateRangeFilter },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          totalMeals: { $sum: { $add: ["$vegMemberCount", "$nonvegMemberCount"] } },
        },
      },
      { $project: { date: "$_id", count: 1, totalMeals: 1, _id: 0 } },
      { $sort: { date: 1 } },
    ]);

    // Fund donation aggregates (money donations)
    const fundMatch = {};
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      fundMatch.createdAt = {
        $gte: start,
        $lt: end
      };
    }

    const fundSummaryAgg = await FundDonationModel.aggregate([
      { $match: fundMatch },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$amount" },
          totalAdminShare: { $sum: "$adminShare" },
          totalPlatformShare: { $sum: "$platformShare" },
          count: { $sum: 1 }
        }
      }
    ]);

    const fundSummary = fundSummaryAgg[0] || { totalAmount: 0, totalAdminShare: 0, totalPlatformShare: 0, count: 0 };

    const recentFundDonations = await FundDonationModel.find(fundMatch)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    const fundDonationsByDay = await FundDonationModel.aggregate([
      { $match: dateRangeFilter.createdAt ? dateRangeFilter : { createdAt: { $gte: new Date(new Date().setDate(new Date().getDate() - 29)) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      },
      { $project: { date: "$_id", count: 1, totalAmount: 1, _id: 0 } },
      { $sort: { date: 1 } }
    ]);

    // Top NGOs by donation count
    const topNGOs = await FoodDonationModel.aggregate([
      { $match: donationMatch },
      { $group: { _id: "$ngoId", donationCount: { $sum: 1 }, totalMeals: { $sum: { $add: ["$vegMemberCount", "$nonvegMemberCount"] } } } },
      { $sort: { donationCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "ngos",
          localField: "_id",
          foreignField: "_id",
          as: "ngo",
        },
      },
      { $unwind: { path: "$ngo", preserveNullAndEmptyArrays: true } },
  { $project: { ngoId: "$_id", donationCount: 1, totalMeals: 1, ngoName: "$ngo.ngoName", city: "$ngo.city", rating: "$ngo.rating", ratingCount: "$ngo.ratingCount", _id: 0 } },
    ]);

    // Food type counts
    const foodTypeCounts = await FoodDonationModel.aggregate([
      { $match: donationMatch },
      { $group: { _id: "$foodType", count: { $sum: 1 } } },
      { $project: { foodType: "$_id", count: 1, _id: 0 } },
    ]);

    // Rewards stats
    const rewardsByCategory = await rewardModel.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $project: { category: "$_id", count: 1, _id: 0 } },
    ]);

    res.status(200).send({
      success: true,
      data: {
        totalUsers,
        totalNGOs,
        totalDonations,
        totalRewards,
        donationsByCity,
        ngosByCity,
        usersByCity,
        donationsByDay,
        topNGOs,
        foodTypeCounts,
        rewardsByCategory,
        // Fund donation analytics
        fundSummary,
        recentFundDonations,
        fundDonationsByDay,
      },
    });
  } catch (error) {
    console.error("Analytics error:", error);
    res.status(500).send({ success: false, message: "Error while computing analytics", error: error.message });
  }
};

const blockUserController = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason = "Violation of terms of service" } = req.body;

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    if (user.isAdmin) {
      return res.status(400).send({
        success: false,
        message: "Cannot block admin users",
      });
    }

    user.isBlocked = true;
    user.blockReason = reason;
    user.blockedAt = new Date();
    user.blockedBy = req.user.id;

    await user.save();

    res.status(200).send({
      success: true,
      message: "User blocked successfully",
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        isBlocked: user.isBlocked,
        blockReason: user.blockReason,
        blockedAt: user.blockedAt,
      },
    });
  } catch (error) {

    res.status(500).send({
      success: false,
      message: "Error blocking user",
      error: error.message,
    });
  }
};

const unblockUserController = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    user.isBlocked = false;
    user.blockReason = "";
    user.blockedAt = null;
    user.blockedBy = null;

    await user.save();

    res.status(200).send({
      success: true,
      message: "User unblocked successfully",
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        isBlocked: user.isBlocked,
      },
    });
  } catch (error) {

    res.status(500).send({
      success: false,
      message: "Error unblocking user",
      error: error.message,
    });
  }
};

// Add this to adminCtrl.js
const addRewardPointsController = async (req, res) => {
  try {
    const { userId } = req.params;
    const { points, reason = "Admin reward" } = req.body;

    // Validate points
    if (!points || points <= 0) {
      return res.status(400).send({
        success: false,
        message: "Points must be a positive number",
      });
    }

    if (points > 100) {
      return res.status(400).send({
        success: false,
        message: "Cannot add more than 100 points at a time",
      });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    // Check monthly limit
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);

    const nextMonth = new Date(currentMonth);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    // Get reward history for current month
    const RewardHistory = require("../models/rewardHistoryModel");
    const monthlyRewards = await RewardHistory.aggregate([
      {
        $match: {
          userId: user._id,
          type: "admin_added",
          createdAt: { $gte: currentMonth, $lt: nextMonth }
        }
      },
      {
        $group: {
          _id: null,
          totalPoints: { $sum: "$points" }
        }
      }
    ]);

    const monthlyTotal = monthlyRewards.length > 0 ? monthlyRewards[0].totalPoints : 0;
    
    if (monthlyTotal + points > 100) {
      const remainingPoints = 100 - monthlyTotal;
      return res.status(400).send({
        success: false,
        message: `Monthly limit exceeded. You can only add ${remainingPoints} more points this month.`,
        remainingPoints
      });
    }

    // Add points to user
    user.rewardPoints = (user.rewardPoints || 0) + points;
    
    // Create reward history record
    const rewardHistory = new RewardHistory({
      userId: user._id,
      points: points,
      type: "admin_added",
      reason: reason,
      adminId: req.user.id,
      balanceAfter: user.rewardPoints
    });

    await Promise.all([user.save(), rewardHistory.save()]);

    // Add notification to user
    user.notification = user.notification || [];
    user.notification.push({
      type: "success",
      message: `Admin added ${points} reward points to your account. Reason: ${reason}`,
      onClickPath: "/rewards",
      date: new Date(),
      read: false,
      data: { points, reason, type: "admin_reward" }
    });

    await user.save();

    res.status(200).send({
      success: true,
      message: `Successfully added ${points} reward points to user`,
      data: {
        userId: user._id,
        name: user.name,
        email: user.email,
        pointsAdded: points,
        newBalance: user.rewardPoints,
        monthlyTotal: monthlyTotal + points,
        remainingMonthlyLimit: 100 - (monthlyTotal + points)
      },
    });
  } catch (error) {
    console.error("Error adding reward points:", error);
    res.status(500).send({
      success: false,
      message: "Error adding reward points",
      error: error.message,
    });
  }
};

module.exports = {
  getAllNGOController,
  getAllUsersController,
  blockUserController, 
  unblockUserController,
  getAllDonationsController,
  getDonationsByDateController,
  getAnalyticsController,
  addRewardPointsController
};