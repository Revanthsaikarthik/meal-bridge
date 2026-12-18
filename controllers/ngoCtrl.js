const ngoModel = require("../models/ngoModel");
const userModel = require("../models/userModels");
const FoodDonationModel = require("../models/foodDonationModel"); 
const mongoose = require('mongoose');

const getAllNGOController = async (req, res) => {
  try {
    const ngos = await ngoModel.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "All NGOs fetched successfully",
      data: ngos
    });

  } catch (error) {
    console.error("❌ Error in getAllNGOController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching NGOs",
      error: error.message
    });
  }
};

const changeNGOStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    const ngo = await ngoModel.findById(id);
    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    const updateData = { 
      status,
      reviewedAt: new Date()
    };
    
    if (rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }

    const updatedNGO = await ngoModel.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).populate('userId', 'name email');

    let userUpdateData = {};
    if (status === "approved") {
      userUpdateData.isNGO = true;
    } else if (status === "rejected") {
      userUpdateData.isNGO = false;
    }

    if (Object.keys(userUpdateData).length > 0) {
      await userModel.findByIdAndUpdate(
        ngo.userId,
        userUpdateData,
        { new: true }
      );
    }

    const user = await userModel.findById(ngo.userId);
    if (user) {
      let notificationMessage = '';
      let notificationType = 'info';

      if (status === 'approved') {
        notificationMessage = `🎉 Congratulations! Your NGO application "${ngo.ngoName}" has been approved. You now have full access to NGO features.`;
        notificationType = 'success';
      } else if (status === 'rejected') {
        if (rejectionReason) {
          notificationMessage = `❌ Your NGO application "${ngo.ngoName}" has been rejected. Reason: ${rejectionReason}`;
        } else {
          notificationMessage = `❌ Your NGO application "${ngo.ngoName}" has been rejected.`;
        }
        notificationType = 'error';
      }

      const newNotification = {
        message: notificationMessage,
        type: notificationType,
        onClickPath: '/notifications',
        date: new Date(),
        read: false,
        data: {
          ngoId: ngo._id.toString(),
          ngoName: ngo.ngoName,
          status: status,
          rejectionReason: rejectionReason || ''
        }
      };

      user.notification.push(newNotification);
      
      if (user.notification.length > 50) {
        user.notification = user.notification.slice(-50);
      }
      
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: `NGO status updated to ${status}`,
      data: updatedNGO
    });

  } catch (error) {
    console.error("❌ Error in changeNGOStatusController:", error);
    res.status(500).json({
      success: false,
      message: "Error updating NGO status",
      error: error.message
    });
  }
};

const getNGOByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    const ngo = await ngoModel.findById(id)
      .populate('userId', 'name email');

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "NGO fetched successfully",
      data: ngo
    });

  } catch (error) {
    console.error("Error in getNGOByIdController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching NGO",
      error: error.message
    });
  }
};

const getNGOInfoController = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }

    const ngo = await ngoModel.findOne({ userId: userId });

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO profile not found for this user"
      });
    }

    res.status(200).json({
      success: true,
      message: "NGO profile fetched successfully",
      data: ngo
    });

  } catch (error) {
    console.error("Error in getNGOInfoController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching NGO information",
      error: error.message
    });
  }
};

const updateNGOProfileController = async (req, res) => {
  try {
    const { ngoId, ...updateData } = req.body;

    if (!ngoId) {
      return res.status(400).json({
        success: false,
        message: "NGO ID is required"
      });
    }

    const updatedNGO = await ngoModel.findByIdAndUpdate(
      ngoId,
      updateData,
      { new: true, runValidators: true }
    ).select('-documents -images');

    if (!updatedNGO) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "NGO profile updated successfully",
      data: updatedNGO
    });

  } catch (error) {
    console.error("Error in updateNGOProfileController:", error);
    res.status(500).json({
      success: false,
      message: "Error updating NGO profile",
      error: error.message
    });
  }
};

const getApprovedNGOsController = async (req, res) => {
  try {
    const ngos = await ngoModel.find({ status: "approved" })
      .populate('userId', 'name email')
      .select('-documents -images')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Approved NGOs fetched successfully",
      data: ngos
    });

  } catch (error) {
    console.error("Error in getApprovedNGOsController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching approved NGOs",
      error: error.message
    });
  }
};

const getAllNGOsController = async (req, res) => {
  try {
    const ngos = await ngoModel.find({ status: "approved" })
      .populate('userId', 'name email')
      .select('-documents -images')
      .sort({ rating: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "All NGOs fetched successfully",
      data: ngos
    });

  } catch (error) {
    console.error("Error in getAllNGOsController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching NGOs",
      error: error.message
    });
  }
};

const getNGOByIdBodyController = async (req, res) => {
  try {
    const { ngoId } = req.body;

    if (!ngoId) {
      return res.status(400).json({
        success: false,
        message: "NGO ID is required"
      });
    }

    const ngo = await ngoModel.findById(ngoId)
      .populate('userId', 'name email')
      .select('-documents -images');

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "NGO fetched successfully",
      data: ngo
    });

  } catch (error) {
    console.error("Error in getNGOByIdBodyController:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching NGO",
      error: error.message
    });
  }
};

const rateNGOController = async (req, res) => {
  try {
    const { rating, comment, donationId } = req.body;
    const { ngoId } = req.params;
    const userId = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5"
      });
    }

    const ngo = await ngoModel.findById(ngoId);
    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    let currentTotalRatings = ngo.totalRatings || 0;
    let currentRatingCount = ngo.ratingCount || 0;
    let oldRating = 0;

    if (donationId) {
      const existingDonation = await FoodDonationModel.findById(donationId);
      if (existingDonation && existingDonation.userRating) {
        oldRating = existingDonation.userRating;
        currentTotalRatings -= oldRating;
        currentRatingCount -= 1;
      }
    }

    const newTotalRatings = currentTotalRatings + rating;
    const newRatingCount = currentRatingCount + 1;
    const newAverageRating = newTotalRatings / newRatingCount;

    ngo.rating = parseFloat(newAverageRating.toFixed(1));
    ngo.ratingCount = newRatingCount;
    ngo.totalRatings = newTotalRatings;

    await ngo.save();

    if (donationId) {
      await FoodDonationModel.findByIdAndUpdate(donationId, {
        userRating: rating,
        userRatingComment: comment || "",
        ratedAt: new Date()
      });
    }

    res.status(200).json({
      success: true,
      message: "Rating submitted successfully",
      data: {
        newRating: ngo.rating,
        ratingCount: ngo.ratingCount,
        userRating: rating,
        userComment: comment,
        isEdit: oldRating > 0
      }
    });

  } catch (error) {
    console.error("Error in rateNGOController:", error);
    res.status(500).json({
      success: false,
      message: "Error submitting rating",
      error: error.message
    });
  }
};

/**
 * Enhanced: Get comprehensive dashboard statistics for NGO
 */
const getNGOAnalyticsController = async (req, res) => {
  try {
    const ngoId = req.ngoProfile?._id || req.user?.ngoProfileId;
    
    if (!ngoId) {
      return res.status(400).json({ 
        success: false, 
        message: 'NGO profile not found in request' 
      });
    }

    // Get date range (last 30 days by default)
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    thirtyDaysAgo.setHours(0, 0, 0, 0);
    today.setHours(23, 59, 59, 999);

    // Execute multiple analytics queries in parallel
    const [
      totalStats,
      recentDonations,
      monthlyTrend,
      donorStats
    ] = await Promise.all([
      // Total statistics
      FoodDonationModel.aggregate([
        { 
          $match: { 
            ngoId: new mongoose.Types.ObjectId(ngoId), 
            status: 'completed' 
          } 
        },
        {
          $group: {
            _id: null,
            totalMeals: { 
              $sum: { 
                $add: [
                  { $ifNull: ['$vegMemberCount', 0] },
                  { $ifNull: ['$nonvegMemberCount', 0] }
                ]
              }
            },
            totalDonations: { $sum: 1 },
            totalDonors: { $addToSet: '$userId' }
          }
        },
        {
          $project: {
            totalMeals: 1,
            totalDonations: 1,
            totalDonors: { $size: '$totalDonors' }
          }
        }
      ]),

      // Recent donations (last 30 days)
      FoodDonationModel.aggregate([
        {
          $match: {
            ngoId: new mongoose.Types.ObjectId(ngoId),
            status: 'completed',
            createdAt: { $gte: thirtyDaysAgo, $lte: today }
          }
        },
        {
          $group: {
            _id: null,
            recentMeals: {
              $sum: {
                $add: [
                  { $ifNull: ['$vegMemberCount', 0] },
                  { $ifNull: ['$nonvegMemberCount', 0] }
                ]
              }
            },
            recentDonations: { $sum: 1 }
          }
        }
      ]),

      // Monthly growth calculation
      FoodDonationModel.aggregate([
        {
          $match: {
            ngoId: new mongoose.Types.ObjectId(ngoId),
            status: 'completed'
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            monthlyMeals: {
              $sum: {
                $add: [
                  { $ifNull: ['$vegMemberCount', 0] },
                  { $ifNull: ['$nonvegMemberCount', 0] }
                ]
              }
            },
            monthlyDonations: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 2 }
      ]),

      // Active donors count (donated in last 30 days)
      FoodDonationModel.aggregate([
        {
          $match: {
            ngoId: new mongoose.Types.ObjectId(ngoId),
            status: 'completed',
            createdAt: { $gte: thirtyDaysAgo, $lte: today }
          }
        },
        {
          $group: {
            _id: '$userId'
          }
        },
        {
          $count: 'activeDonors'
        }
      ])
    ]);

    // Calculate completion rate
    const [completedCount, totalCount] = await Promise.all([
      FoodDonationModel.countDocuments({ 
        ngoId, 
        status: 'completed' 
      }),
      FoodDonationModel.countDocuments({ 
        ngoId,
        status: { $in: ['completed', 'cancelled'] } 
      })
    ]);

    const completionRate = totalCount > 0 ? 
      Math.round((completedCount / totalCount) * 100) : 0;

    // Calculate monthly growth
    let monthlyGrowth = 0;
    if (monthlyTrend.length >= 2) {
      const currentMonth = monthlyTrend[0].monthlyMeals;
      const previousMonth = monthlyTrend[1].monthlyMeals;
      monthlyGrowth = previousMonth > 0 ? 
        Math.round(((currentMonth - previousMonth) / previousMonth) * 100) : 100;
    }

    // Prepare response data
    const totalStatsData = totalStats[0] || {
      totalMeals: 0,
      totalDonations: 0,
      totalDonors: 0
    };

    const recentData = recentDonations[0] || {
      recentMeals: 0,
      recentDonations: 0
    };

    const activeDonors = donorStats[0]?.activeDonors || 0;

    const analyticsData = {
      totalMeals: totalStatsData.totalMeals,
      totalDonations: totalStatsData.totalDonations,
      totalDonors: totalStatsData.totalDonors,
      recentMeals: recentData.recentMeals,
      recentDonations: recentData.recentDonations,
      activeDonors: activeDonors,
      completionRate: completionRate,
      monthlyGrowth: monthlyGrowth
    };

    res.status(200).json({
      success: true,
      message: 'NGO analytics fetched successfully',
      data: analyticsData
    });

  } catch (error) {
    console.error('Error in getNGOAnalyticsController:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching NGO analytics',
      error: error.message
    });
  }
};

/**
 * Enhanced: Top donors with better data
 */
const getTopDonorsForNGO = async (req, res) => {
  try {
    const limit = Math.max(parseInt(req.query.limit || '5', 10), 1);
    const ngoId = req.ngoProfile?._id || req.user?.ngoProfileId;

    if (!ngoId) {
      return res.status(400).json({ 
        success: false, 
        message: 'NGO profile not found in request' 
      });
    }

    const pipeline = [
      { 
        $match: { 
          ngoId: new mongoose.Types.ObjectId(ngoId), 
          status: 'completed' 
        } 
      },
      {
        $group: {
          _id: '$userId',
          meals: { 
            $sum: { 
              $add: [
                { $ifNull: ['$vegMemberCount', 0] },
                { $ifNull: ['$nonvegMemberCount', 0] }
              ]
            } 
          },
          donationCount: { $sum: 1 },
          lastDonation: { $max: '$createdAt' },
          totalImpact: {
            $sum: {
              $add: [
                { $multiply: [{ $ifNull: ['$vegMemberCount', 0] }, 10] },
                { $multiply: [{ $ifNull: ['$nonvegMemberCount', 0] }, 10] }
              ]
            }
          }
        }
      },
      { $sort: { meals: -1, donationCount: -1 } },
      { $limit: limit },
      { 
        $lookup: { 
          from: 'users', 
          localField: '_id', 
          foreignField: '_id', 
          as: 'user' 
        } 
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          meals: 1,
          donationCount: 1,
          lastDonation: 1,
          totalImpact: 1,
          user: { 
            name: '$user.name', 
            email: '$user.email',
            rewardPoints: '$user.rewardPoints'
          }
        }
      }
    ];

    const data = await FoodDonationModel.aggregate(pipeline);

    res.status(200).json({
      success: true,
      message: 'Top donors fetched successfully',
      data
    });
  } catch (error) {
    console.error('Error in getTopDonorsForNGO:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching top donors', 
      error: error.message 
    });
  }
};

/**
 * Enhanced: Donations by day with better date handling
 */
const getDonationsByDayForNGO = async (req, res) => {
  try {
    const ngoId = req.ngoProfile?._id || req.user?.ngoProfileId;
    if (!ngoId) {
      return res.status(400).json({ 
        success: false, 
        message: 'NGO profile not found in request' 
      });
    }

    const parseDate = (s) => {
      if (!s) return null;
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : d;
    };

    const today = new Date();
    const defaultStart = new Date(today);
    defaultStart.setDate(defaultStart.getDate() - 29);

    const start = parseDate(req.query.start) || defaultStart;
    const end = parseDate(req.query.end) || today;

    const startOfDay = new Date(start);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(end);
    endOfDay.setHours(23, 59, 59, 999);

    const pipeline = [
      { 
        $match: { 
          ngoId: new mongoose.Types.ObjectId(ngoId), 
          status: 'completed', 
          pickupDate: { $gte: startOfDay, $lte: endOfDay } 
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$pickupDate' } },
          donations: { $sum: 1 },
          meals: { 
            $sum: { 
              $add: [
                { $ifNull: ['$vegMemberCount', 0] },
                { $ifNull: ['$nonvegMemberCount', 0] }
              ]
            } 
          },
          impact: {
            $sum: {
              $add: [
                { $multiply: [{ $ifNull: ['$vegMemberCount', 0] }, 10] },
                { $multiply: [{ $ifNull: ['$nonvegMemberCount', 0] }, 10] }
              ]
            }
          }
        }
      },
      { 
        $project: { 
          _id: 0, 
          date: '$_id', 
          donations: 1, 
          meals: 1,
          impact: 1
        } 
      },
      { $sort: { date: 1 } }
    ];

    const data = await FoodDonationModel.aggregate(pipeline);

    // Fill in missing dates with zero values
    const filledData = [];
    const currentDate = new Date(startOfDay);
    
    while (currentDate <= endOfDay) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const existingData = data.find(d => d.date === dateStr);
      
      filledData.push(existingData || {
        date: dateStr,
        donations: 0,
        meals: 0,
        impact: 0
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.status(200).json({
      success: true,
      message: 'Donations by day fetched successfully',
      data: filledData,
      range: { 
        start: startOfDay.toISOString(), 
        end: endOfDay.toISOString() 
      }
    });
  } catch (error) {
    console.error('Error in getDonationsByDayForNGO:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching donations by day', 
      error: error.message 
    });
  }
};

module.exports = {
  getAllNGOController,
  getNGOByIdController,
  changeNGOStatusController,
  getApprovedNGOsController,
  updateNGOProfileController,
  getNGOInfoController,
  getNGOByIdBodyController,
  getAllNGOsController,
  rateNGOController,
  getNGOAnalyticsController,
  getTopDonorsForNGO,
  getDonationsByDayForNGO
};