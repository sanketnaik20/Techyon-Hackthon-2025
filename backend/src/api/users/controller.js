// api/users/controller.js
const User = require('../../models/User');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching user profile' });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields if provided
    if (name) user.name = name;
    if (phone) user.phone = phone;

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      isDriver: updatedUser.isDriver,
      rating: updatedUser.rating,
      totalRides: updatedUser.totalRides
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating user profile' });
  }
};

// @desc    Update driver status
// @route   PUT /api/users/driver-status
// @access  Private
const updateDriverStatus = async (req, res) => {
  try {
    const { isDriver, licenseNumber } = req.body;

    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update driver status and license number
    user.isDriver = isDriver;
    if (licenseNumber) user.licenseNumber = licenseNumber;

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      isDriver: updatedUser.isDriver,
      licenseNumber: updatedUser.licenseNumber
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating driver status' });
  }
};

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
const getUserStats = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get statistics based on user type
    if (user.isDriver) {
      const Ride = require('../../models/Ride');
      const rides = await Ride.find({ driver: req.user._id });
      
      const stats = {
        totalRides: rides.length,
        completedRides: rides.filter(ride => ride.status === 'completed').length,
        cancelledRides: rides.filter(ride => ride.status === 'cancelled').length,
        activeRides: rides.filter(ride => ride.status === 'available' || ride.status === 'in_progress').length
      };
      
      res.json(stats);
    } else {
      const Booking = require('../../models/Booking');
      const bookings = await Booking.find({ user: req.user._id });
      
      const stats = {
        totalBookings: bookings.length,
        completedBookings: bookings.filter(booking => booking.status === 'completed').length,
        cancelledBookings: bookings.filter(booking => booking.status === 'cancelled').length,
        activeBookings: bookings.filter(booking => booking.status === 'confirmed' || booking.status === 'pending').length
      };
      
      res.json(stats);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching user stats' });
  }
};

// @desc    Get logged in user profile (legacy function)
// @route   GET /api/users/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching user profile' });
  }
};

// @desc    Update logged in user profile (legacy function)
// @route   PUT /api/users/me
// @access  Private
const updateMe = async (req, res) => {
  try {
    const { name, phone } = req.body;

    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields if provided
    if (name) user.name = name;
    if (phone) user.phone = phone;

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      isDriver: updatedUser.isDriver,
      rating: updatedUser.rating,
      totalRides: updatedUser.totalRides
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating user profile' });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  updateDriverStatus,
  getUserStats,
  getMe,
  updateMe
};