const express = require('express');
const router = express.Router();
const { 
  createBooking, // <-- IMPORT THIS
  updateBookingStatus, 
  updatePaymentStatus, 
  getBookingById, 
  getAllBookings,
  getMyBookings // <-- IMPORT THIS
} = require('./controller'); // Import from your bookings controller
const { protect } = require('../../middleware/auth');

// ============================================
// CRITICAL: Route Order Matters!
// ============================================

// --- ADD THIS LINE ---
// POST /api/bookings - Create a new booking
router.post('/', protect, createBooking); 

// --- THIS ROUTE WAS WRONG ---
// It was importing from 'rides/controller'
// GET /api/bookings - Get current user's bookings
router.get('/', protect, getMyBookings); 

// Admin routes (must be BEFORE /:id)
router.get('/admin', protect, getAllBookings); // GET /api/bookings/admin

// Parameterized routes (AFTER specific routes)
router.get('/:id', protect, getBookingById); // GET /api/bookings/:id
router.put('/:id/status', protect, updateBookingStatus); // PUT /api/bookings/:id/status
router.put('/:id/payment', protect, updatePaymentStatus); // PUT /api/bookings/:id/payment

module.exports = router;