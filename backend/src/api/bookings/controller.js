const mongoose = require('mongoose'); // Make sure this is at the top
const Booking = require('../../models/Booking');
const Ride = require('../../models/Ride');

// @desc    Create a new booking (Transactional Version)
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

  // --- Start Transaction ---
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 2. Find the ride AND check/update seats atomically within the transaction
    // This locks the document for the transaction and ensures seats are available.
    const ride = await Ride.findOneAndUpdate(
      { 
        _id: rideId, 
        availableSeats: { $gte: numSeats } // Atomic check
      },
      { 
        $inc: { availableSeats: -numSeats } 
      },
      { new: true, session: session } // Pass the session!
    );

    // If ride is null, the check failed (not enough seats)
    if (!ride) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Not enough available seats' });
    }

    // 3. Run OTHER Business Logic Checks
    if (ride.driver.toString() === userId.toString()) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'You cannot book your own ride' });
    }
    if (new Date(ride.departureTime) < new Date()) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'This ride has already departed' });
    }

    // 4. Check for existing booking (WITH session)
    // This prevents the same user from booking the same ride twice.
    const existingBooking = await Booking.findOne({
      ride: rideId,
      user: userId,
      status: { $in: ['pending', 'confirmed'] }
    }).session(session);

    if (existingBooking) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'You have already booked this ride' });
    }

    // 5. Ride is already updated.

    // 6. Calculate price
    const calculatedPrice = (ride.pricePerSeat || 0) * numSeats;

    // 7. Create the new Booking instance
    const newBooking = new Booking({
      ride: rideId,
      user: userId,
      numberOfSeats: numSeats,
      totalPrice: calculatedPrice,
      status: 'confirmed', 
      paymentStatus: 'pending',
    });

    // 8. Save the new booking (WITH session)
    // We must pass the session here.
    const savedBooking = await newBooking.save({ session: session });

    // --- Commit Transaction ---
    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: 'Ride booked successfully!',
      booking: savedBooking
    });

  } catch (error) {
    // --- Rollback Transaction ---
    // If anything failed, abort the transaction.
    // This will automatically undo the Ride.findOneAndUpdate.
    await session.abortTransaction();
    session.endSession();
    console.error('Error during transactional booking creation:', error); 
    
    // Handle specific errors, like a duplicate key from a race condition
    if (error.code === 11000) {
        return res.status(400).json({ message: 'You have already booked this ride.' });
    }
    
    res.status(500).json({ message: 'Server error while booking ride' });
  }
};


// ==========================================================
// ALL YOUR OTHER FUNCTIONS
// ==========================================================

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private
const updateBookingStatus = async (req, res) => {
  const { status } = req.body;
  const { id: bookingId } = req.params;
  const allowedStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
  
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Allowed values: ' + allowedStatuses.join(', ') });
  }

  // A transaction is needed to update both the Booking and potentially the Ride
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 1. Find the booking first to check its current state
    const booking = await Booking.findById(bookingId).session(session);

    if (!booking) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Booking not found' });
    }

    // 2. Check authorization
    // Populate ride driver info to check permissions
    await booking.populate({ path: 'ride', select: 'driver' });

    if (booking.user.toString() !== req.user._id.toString() && 
        booking.ride.driver.toString() !== req.user._id.toString()) {
      await session.abortTransaction();
      session.endSession();
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    // 3. Store old status for comparison
    const oldStatus = booking.status;

    // 4. Check if status is actually changing
    if (oldStatus === status) {
      await session.abortTransaction(); // No changes, so we can just stop
      session.endSession();
      // Repopulate for a consistent response format
      await booking.populate([
        { path: 'user', select: 'name email phone' },
        { path: 'vehicle', select: 'make model year color licensePlate' }
      ]);
      return res.json({ message: 'Booking status is already ' + status, booking });
    }

    // 5. CORE LOGIC: Handle seat restoration on cancellation
    let rideUpdatePromise = null;

    // If a 'confirmed' or 'pending' booking is being 'cancelled'
    if (status === 'cancelled' && (oldStatus === 'confirmed' || oldStatus === 'pending')) {
      // Restore the seats to the ride
      rideUpdatePromise = Ride.findByIdAndUpdate(
        booking.ride._id,
        { $inc: { availableSeats: booking.numberOfSeats } },
        { new: true, session: session }
      );
    }
    
    // Note: If you were to allow re-confirming a 'cancelled' booking,
    // you would need to add logic here to check for seat availability again.

    // 6. Update the booking status
    booking.status = status;
    const updatedBookingPromise = booking.save({ session: session });
    
    // 7. Execute all promises
    const [updatedBooking, updatedRide] = await Promise.all([
      updatedBookingPromise,
      rideUpdatePromise // This will be null if no ride update was needed
    ]);
    
    // 8. Commit the transaction
    await session.commitTransaction();
    session.endSession();

    // Repopulate the saved booking for the full response
    const populatedBooking = await updatedBooking.populate([
        { path: 'user', select: 'name email phone' },
        { 
          path: 'ride', 
          populate: [
            { path: 'driver', select: 'name email rating' },
            { path: 'vehicle', select: 'make model year color licensePlate' }
          ]
        }
    ]);

    res.json({ message: 'Booking status updated successfully', booking: populatedBooking });
  } catch (error) {
    // If any part failed, roll back the entire transaction
    await session.abortTransaction();
    session.endSession();
    console.error('Error updating booking status:', error);
    res.status(500).json({ message: 'Server error while updating booking status' });
  }
};

// @desc    Update payment status
// @route   PUT /api/bookings/:id/payment
// @access  Private
const updatePaymentStatus = async (req, res) => {
  // This operation only updates one document, so a transaction isn't strictly necessary.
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
    ).populate('ride', 'driver'); // Populate for the authorization check

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is the booking owner or driver of the ride
    if (booking.user.toString() !== req.user._id.toString() && 
        booking.ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this booking payment' });
    }
    
    // Repopulate fully for the response
    await booking.populate([
        { path: 'user', select: 'name email phone' },
        { 
          path: 'ride', 
          populate: [
            { path: 'driver', select: 'name email rating' },
            { path: 'vehicle', select: 'make model year color licensePlate' }
          ]
        }
    ]);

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
    // TODO: Add admin check
    // if (!req.user.isAdmin) {
    //   return res.status(403).json({ message: 'Admin access required' });
    // }

    const { page = 1, limit = 10, status, userId } = req.query;

    let query = {};
    if (status) query.status = status;
    if (userId) query.user = userId;

    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      populate: [
        {
          path: 'ride',
          populate: [
            { path: 'driver', select: 'name email rating' },
            { path: 'vehicle', select: 'make model year color licensePlate' }
          ]
        },
        { path: 'user', select: 'name email phone' }
      ],
      sort: { createdAt: -1 }
    };
    
    // Use aggregatePaginate if available, otherwise use find + count
    const bookings = await Booking.find(query)
      .populate(options.populate)
      .limit(options.limit * 1)
      .skip((options.page - 1) * options.limit)
      .sort(options.sort);

    const total = await Booking.countDocuments(query);

    res.json({
      bookings,
      totalPages: Math.ceil(total / options.limit),
      currentPage: options.page,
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
// ==========================================================
module.exports = {
  createBooking,
  updateBookingStatus,
  updatePaymentStatus,
  getBookingById,
  getAllBookings,
  getMyBookings
};
