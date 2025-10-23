const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const { 
  findMatchingRides, 
  getPersonalizedRecommendations, 
  optimizeRoute 
} = require('./controller');

// Route optimization and matching endpoints
router.get('/rides', protect, findMatchingRides);
router.get('/recommendations', protect, getPersonalizedRecommendations);
router.post('/optimize-route', protect, optimizeRoute);

module.exports = router;