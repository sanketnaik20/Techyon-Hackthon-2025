// controllers/trustController.js
const User = require('../../models/User');
const Verification = require('../../models/Verification');
const Ride = require('../../models/Ride');
const Booking = require('../../models/Booking');

// @desc    Submit verification documents
// @route   POST /api/trust/verify
// @access  Private
const submitVerification = async (req, res) => {
  try {
    const { documentType, documentFront, documentBack } = req.body;
    const userId = req.user._id;

    // Check if user already has a pending verification
    const existingVerification = await Verification.findOne({ user: userId });
    
    if (existingVerification) {
      if (existingVerification.status === 'pending') {
        return res.status(400).json({ 
          message: 'Verification request already pending' 
        });
      } else if (existingVerification.status === 'verified') {
        return res.status(400).json({ 
          message: 'User already verified' 
        });
      }
    }

    const verification = new Verification({
      user: userId,
      documentType,
      documentFront,
      documentBack
    });

    await verification.save();

    res.status(201).json({
      success: true,
      message: 'Verification request submitted successfully',
      verification
    });
  } catch (error) {
    console.error('Error in submitVerification:', error);
    res.status(500).json({ 
      message: 'Server error while submitting verification', 
      error: error.message 
    });
  }
};

// @desc    Get user verification status
// @route   GET /api/trust/verify
// @access  Private
const getVerificationStatus = async (req, res) => {
  try {
    const userId = req.user._id;
    
    const verification = await Verification.findOne({ user: userId })
      .populate('user', 'name email isDriver')
      .populate('verifiedBy', 'name email');

    if (!verification) {
      return res.json({
        success: true,
        verified: false,
        verification: null
      });
    }

    res.json({
      success: true,
      verified: verification.status === 'verified',
      verification
    });
  } catch (error) {
    console.error('Error in getVerificationStatus:', error);
    res.status(500).json({ 
      message: 'Server error while getting verification status', 
      error: error.message 
    });
  }
};

// @desc    Admin: Get all verification requests
// @route   GET /api/trust/verifications
// @access  Private/Admin
const getVerificationRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    let query = {};
    if (status) {
      query.status = status;
    }

    const verifications = await Verification.find(query)
      .populate('user', 'name email phone isDriver')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Verification.countDocuments(query);

    res.json({
      success: true,
      verifications,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error in getVerificationRequests:', error);
    res.status(500).json({ 
      message: 'Server error while getting verification requests', 
      error: error.message 
    });
  }
};

// @desc    Admin: Verify user
// @route   PUT /api/trust/verifications/:id/verify
// @access  Private/Admin
const verifyUser = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user._id;

    const verification = await Verification.findById(id)
      .populate('user');

    if (!verification) {
      return res.status(404).json({ message: 'Verification request not found' });
    }

    if (verification.status !== 'pending') {
      return res.status(400).json({ message: 'Verification request is not pending' });
    }

    // Update verification status
    verification.status = 'verified';
    verification.verifiedBy = adminId;
    verification.verifiedAt = new Date();
    await verification.save();

    // Update user profile
    const user = await User.findById(verification.user._id);
    if (user) {
      user.rating = user.rating || 0; // Ensure rating exists
      await user.save();
    }

    res.json({
      success: true,
      message: 'User verified successfully',
      verification
    });
  } catch (error) {
    console.error('Error in verifyUser:', error);
    res.status(500).json({ 
      message: 'Server error while verifying user', 
      error: error.message 
    });
  }
};

// @desc    Admin: Reject verification
// @route   PUT /api/trust/verifications/:id/reject
// @access  Private/Admin
const rejectVerification = async (req, res) => {
  try {
    const { id, reason } = req.body;
    const adminId = req.user._id;

    const verification = await Verification.findById(id)
      .populate('user');

    if (!verification) {
      return res.status(404).json({ message: 'Verification request not found' });
    }

    if (verification.status !== 'pending') {
      return res.status(400).json({ message: 'Verification request is not pending' });
    }

    // Update verification status
    verification.status = 'rejected';
    verification.verifiedBy = adminId;
    verification.rejectionReason = reason;
    verification.verifiedAt = new Date();
    await verification.save();

    res.json({
      success: true,
      message: 'Verification request rejected',
      verification
    });
  } catch (error) {
    console.error('Error in rejectVerification:', error);
    res.status(500).json({ 
      message: 'Server error while rejecting verification', 
      error: error.message 
    });
  }
};

// @desc    Get trust score/rating for a user
// @route   GET /api/trust/rating/:userId
// @access  Private
const getUserRating = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId).select('name rating totalRides');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check verification status
    const verification = await Verification.findOne({ 
      user: userId, 
      status: 'verified' 
    });

    const trustScore = {
      rating: user.rating,
      totalRides: user.totalRides,
      verified: !!verification,
      trustLevel: calculateTrustLevel(user.rating, user.totalRides, !!verification)
    };

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name
      },
      trustScore
    });
  } catch (error) {
    console.error('Error in getUserRating:', error);
    res.status(500).json({ 
      message: 'Server error while getting user rating', 
      error: error.message 
    });
  }
};

// @desc    Get trust score for all users in a ride
// @route   GET /api/trust/ride/:rideId
// @access  Private
const getRideTrustScores = async (req, res) => {
  try {
    const { rideId } = req.params;
    
    const ride = await Ride.findById(rideId)
      .populate('driver', 'name rating totalRides')
      .populate('bookedBy', 'name rating totalRides');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Get verification status for all users
    const userIds = [ride.driver._id, ...ride.bookedBy.map(user => user._id)];
    const verifications = await Verification.find({ 
      user: { $in: userIds }, 
      status: 'verified' 
    });

    const verifiedUserIds = verifications.map(v => v.user.toString());

    const trustScores = {
      driver: {
        id: ride.driver._id,
        name: ride.driver.name,
        rating: ride.driver.rating,
        totalRides: ride.driver.totalRides,
        verified: verifiedUserIds.includes(ride.driver._id.toString()),
        trustLevel: calculateTrustLevel(ride.driver.rating, ride.driver.totalRides, verifiedUserIds.includes(ride.driver._id.toString()))
      },
      passengers: ride.bookedBy.map(user => ({
        id: user._id,
        name: user.name,
        rating: user.rating,
        totalRides: user.totalRides,
        verified: verifiedUserIds.includes(user._id.toString()),
        trustLevel: calculateTrustLevel(user.rating, user.totalRides, verifiedUserIds.includes(user._id.toString()))
      }))
    };

    res.json({
      success: true,
      ride: {
        id: ride._id,
        originName: ride.originName,
        destinationName: ride.destinationName,
        departureTime: ride.departureTime
      },
      trustScores
    });
  } catch (error) {
    console.error('Error in getRideTrustScores:', error);
    res.status(500).json({ 
      message: 'Server error while getting ride trust scores', 
      error: error.message 
    });
  }
};

// Helper function to calculate trust level
const calculateTrustLevel = (rating, totalRides, isVerified) => {
  // Calculate trust level based on rating, total rides completed, and verification status
  let trustLevel = 'bronze'; // Default
  
  if (isVerified) {
    if (rating >= 4.5 && totalRides >= 20) {
      trustLevel = 'platinum';
    } else if (rating >= 4.0 && totalRides >= 10) {
      trustLevel = 'gold';
    } else if (rating >= 3.5 || totalRides >= 5) {
      trustLevel = 'silver';
    } else {
      trustLevel = 'standard';
    }
  } else {
    if (rating >= 4.5 && totalRides >= 20) {
      trustLevel = 'trusted';
    } else if (rating >= 4.0 && totalRides >= 10) {
      trustLevel = 'reliable';
    } else {
      trustLevel = 'standard';
    }
  }
  
  return trustLevel;
};

module.exports = {
  submitVerification,
  getVerificationStatus,
  getVerificationRequests,
  verifyUser,
  rejectVerification,
  getUserRating,
  getRideTrustScores
};