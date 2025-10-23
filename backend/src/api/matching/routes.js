const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const {
  findOptimalMatches,
  calculateEnvironmentalImpact,
  getUserImpactStats,
  getSystemImpactStats
} = require('./controller');

// Route optimization and matching endpoints
router.post('/optimize', protect, findOptimalMatches);

// Environmental impact calculation endpoints
router.post('/environmental-impact', protect, calculateEnvironmentalImpact);
router.get('/my-impact', protect, getUserImpactStats);
router.get('/system-impact', protect, getSystemImpactStats);

module.exports = router;