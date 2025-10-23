const mongoose = require('mongoose'); // Make sure this is at the top
const Booking = require('../../models/Booking');
const Ride = require('../../models/Ride');

// @desc    Create a new booking (Non-Transactional Version)
// @route   POST /api/bookings
// @access  Private
const createBooking = async (req, res) => {
  const { rideId, numberOfSeats } = req.body;
  const userId = req.user._id;

  // 1. Basic Validation
  if (!rideId || !numberOfSeats) {
    return res.status(400).json({ message: 'Missing rideId or numberOfSeats' });
  }
  const numSeats = parseInt(numberOfSeats, 10);
  if (isNaN(numSeats) || numSeats <= 0) {
    return res.status(400).json({ message: 'Number of seats must be a positive number' });
  }

  // --- No Transaction Started ---

  try {
    // 2. Find the ride (no session)
    const ride = await Ride.findById(rideId);

    // 3. Run Business Logic Checks
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }
    if (ride.driver.toString() === userId.toString()) {
      return res.status(400).json({ message: 'You cannot book your own ride' });
    }
    if (ride.availableSeats < numSeats) {
      return res.status(400).json({ message: 'Not enough available seats' });
    }
    if (new Date(ride.departureTime) < new Date()) {
      return res.status(400).json({ message: 'This ride has already departed' });
    }

    // 4. Check for existing booking (no session)
    const existingBooking = await Booking.findOne({
      ride: rideId,
      user: userId,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingBooking) {
      return res.status(400).json({ message: 'You have already booked this ride' });
    }

    // 5. Update the Ride's available seats (no session)
    // We use the atomic check { availableSeats: { $gte: numSeats } }
    // to prevent a race condition.
    const updatedRide = await Ride.findOneAndUpdate(
      { 
        _id: rideId, 
        availableSeats: { $gte: numSeats } // Atomic check
      },
      { 
        $inc: { availableSeats: -numSeats } 
      },
      { new: true } // No session needed
    );

    // If updatedRide is null, the atomic check failed (race condition)
    if (!updatedRide) {
       return res.status(400).json({ message: 'Seats were just booked. Not enough available seats.' });
    }

    // 6. Calculate price
    const calculatedPrice = (ride.pricePerSeat || 0) * numSeats;

    // 7. Create the new Booking instance (in memory)
    const newBooking = new Booking({
      ride: rideId,
      user: userId,
      numberOfSeats: numSeats,
      totalPrice: calculatedPrice,
      status: 'confirmed', 
      paymentStatus: 'pending',
    });

    // 8. Save the new booking (no session)
    const savedBooking = await newBooking.save(); // No session needed

    // --- No Transaction to Commit ---

    res.status(201).json({
      message: 'Ride booked successfully!',
      booking: savedBooking
    });

  } catch (error) {
    // --- No Transaction to Rollback ---
    console.error('Error during booking creation:', error); 
    res.status(500).json({ message: 'Server error while booking ride' });
  }
  // --- No Session to End ---
};


// ==========================================================
// ALL YOUR OTHER FUNCTIONS (WHICH YOU DELETED)
// ==========================================================

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Allowed values: ' + allowedStatuses.join(', ') });
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('ride', 'driver');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is the booking owner or driver of the ride
    if (booking.user.toString() !== req.user._id.toString() && 
        booking.ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    res.json({ message: 'Booking status updated successfully', booking });
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ message: 'Server error while updating booking status' });
  }
};

// @desc    Update payment status
// @route   PUT /api/bookings/:id/payment
// @access  Private
const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus, paymentId } = req.body;
    const allowedPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
    
    if (!allowedPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status. Allowed values: ' + allowedPaymentStatuses.join(', ') });
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { paymentStatus, ...(paymentId && { paymentId }) },
      { new: true }
    ).populate('ride', 'driver');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is the booking owner or driver of the ride
    if (booking.user.toString() !== req.user._id.toString() && 
        booking.ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this booking payment' });
    }

    res.json({ message: 'Booking payment status updated successfully', booking });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ message: 'Server error while updating payment status' });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email rating' },
          { path: 'vehicle', select: 'make model year color licensePlate' }
        ]
      })
      .populate('user', 'name email phone');
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is the booking owner or driver of the ride
    if (booking.user._id.toString() !== req.user._id.toString() && 
        booking.ride.driver._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this booking' });
    }

    res.json(booking);
  } catch (error) {
    console.error('Error getting booking by ID:', error);
    res.status(500).json({ message: 'Server error while fetching booking' });
  }
};

// @desc    Get all bookings (admin)
// @route   GET /api/bookings/admin
// @access  Private
const getAllBookings = async (req, res) => {
  try {
    // You might want to add admin check here
    // if (!req.user.isAdmin) {
    //   return res.status(4Examples.of.such.tags.include.[Image.of.the.human.digestive.system]..[Image.of.the.Eiffel.Tower].etc..Be.very.economical.in.your.use.of.image.tags,.only.add.multiple.tags.if.each.additional.tag.is.adding.instructive.value.beyond.pure.illustration..Place.the.image.tag.immediately.before.or.after.the.relevant.text.without.disrupting.the.flow.of.the.response.3).json({ message: 'Admin access required' });
    // }

    const { page = 1, limit = 10, status, userId } = req.query;

    let query = {};
    if (status) query.status = status;
    if (userId) query.user = userId;

    const bookings = await Booking.find(query)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email rating' },
          { path: 'vehicle', select: 'make model year color licensePlate' }
        ]
      })
      .populate('user', 'name email phone')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Booking.countDocuments(query);

    res.json({
      bookings,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error getting all bookings:', error);
    res.status(500).json({ message: 'Server error while fetching bookings' });
  }
};

// @desc    Get user's bookings
// @route   GET /api/bookings
// @access  Private
const getMyBookings = async (req, res) => {
  try {
    const { status } = req.query;

    let query = { user: req.user._id };
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email rating' },
          { path: 'vehicle', select: 'make model year color licensePlate' }
        ]
      })
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Error getting user bookings:', error);
    res.status(500).json({ message: 'Server error while fetching bookings' });
  }
};


// ==========================================================
// THE EXPORTS BLOCK
// Now all these function variables exist
// ==========================================================
module.exports = {
  createBooking,
  updateBookingStatus,
  updatePaymentStatus,
  getBookingById,
  getAllBookings,
  getMyBookings
};