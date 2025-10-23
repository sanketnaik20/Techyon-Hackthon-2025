const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const {
  createRide,
  getRides,
  getRideById,
  bookRide,
  cancelBooking,
  getRideBookings,
  updateRide,
  cancelRide,
  getMyRides,
  getMyBookedRides
} = require('./controller');

// ============================================
// CRITICAL: Route Order Matters!
// Specific routes MUST come BEFORE parameterized routes (:id)
// ============================================

// --- Public Routes ---
// Get all rides (with filters)
router.get('/', getRides);

// --- Protected Routes (Specific Paths) ---
// These MUST be defined before '/:id'

// Create a ride
router.post('/', protect, createRide);

// Get all rides the logged-in user is driving
router.get('/my-rides', protect, getMyRides);

// Get all rides the logged-in user has booked
router.get('/my-booked-rides', protect, getMyBookedRides);

// --- Protected Routes (Dynamic/Parameterized) ---
// More specific parameterized routes should come first

// Book a seat on a specific ride
router.post('/:id/book', protect, bookRide);

// Cancel a ride (driver)
router.put('/:id/cancel', protect, cancelRide);

// Get all bookings for a specific ride
router.get('/:id/bookings', protect, getRideBookings);

// Update a ride (driver)
router.put('/:id', protect, updateRide);

// Cancel a specific booking on a specific ride (passenger or driver)
// Changed from :rideId to :id for consistency
router.put('/:id/bookings/:bookingId/cancel', protect, cancelBooking);


// --- Generic :id route MUST BE LAST ---
// Get a single ride by its ID
router.get('/:id', getRideById);

module.exports = router;