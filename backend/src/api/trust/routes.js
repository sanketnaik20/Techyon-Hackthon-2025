const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const {
  submitVerification,
  getVerificationStatus,
  getVerificationRequests,
  verifyUser,
  rejectVerification,
  getUserRating,
  getRideTrustScores
} = require('./controller');

// Verification endpoints
router.post('/verify', protect, submitVerification);
router.get('/verify', protect, getVerificationStatus);

// Admin verification endpoints (TODO: Add admin middleware when implemented)
router.get('/verifications', protect, getVerificationRequests);
router.put('/verifications/:id/verify', protect, verifyUser);
router.put('/verifications/:id/reject', protect, rejectVerification);

// Trust rating endpoints
router.get('/rating/:userId', protect, getUserRating);
router.get('/ride/:rideId', protect, getRideTrustScores);

module.exports = router;