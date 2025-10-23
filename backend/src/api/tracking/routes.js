const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const {
  updateRideLocation,
  getRideTracking,
  sendSafetyAlert,
  checkInToRide,
  checkOutFromRide,
  getRideProgress
} = require('./controller');

// Real-time ride tracking endpoints
router.put('/ride/:rideId/location', protect, updateRideLocation);
router.get('/ride/:rideId', protect, getRideTracking);
router.get('/ride/:rideId/progress', protect, getRideProgress);

// Check-in/check-out endpoints
router.post('/ride/:rideId/check-in', protect, checkInToRide);
router.post('/ride/:rideId/check-out', protect, checkOutFromRide);

// Safety alerts
router.post('/safety-alert', protect, sendSafetyAlert);

module.exports = router;