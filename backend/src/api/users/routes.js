// api/users/routes.js
const express = require('express');
const { 
  getMe, 
  updateMe,
  getUserProfile, 
  updateUserProfile, 
  updateDriverStatus,
  getUserStats
} = require('./controller');
const { protect } = require('../../middleware/auth');

const router = express.Router();

// Legacy routes
router.route('/me').get(protect, getMe).put(protect, updateMe);

// User profile routes
router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

// Driver status routes
router.route('/driver-status')
  .put(protect, updateDriverStatus);

// User stats routes
router.route('/stats')
  .get(protect, getUserStats);

module.exports = router;