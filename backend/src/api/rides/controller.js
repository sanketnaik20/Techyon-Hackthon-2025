const Ride = require('../../models/Ride');
const User = require('../../models/User');
const Vehicle = require('../../models/Vehicle');
const Booking = require('../../models/Booking');

// @desc    Create a new ride
// @route   POST /api/rides
// @access  Private
const createRide = async (req, res) => {
  try {
    const {
      origin,
      destination,
      originName,
      destinationName,
      departureTime,
      arrivalTime,
      availableSeats,
      pricePerSeat,
      vehicleId
    } = req.body;

    // Verify that the user is a driver
    if (!req.user.isDriver) {
      return res.status(403).json({ message: 'Only drivers can create rides' });
    }

    let vehicle;
    
    // If no vehicleId provided or invalid, try to get user's first vehicle or create a default one
    if (!vehicleId || vehicleId === 'default-vehicle-id') {
      // Try to find user's first vehicle
      vehicle = await Vehicle.findOne({ owner: req.user._id });
      
      // If no vehicle exists, create a default one
      if (!vehicle) {
        vehicle = await Vehicle.create({
          owner: req.user._id,
          make: 'Default',
          model: 'Car',
          year: new Date().getFullYear(),
          color: 'Black',
          licensePlate: 'TEMP-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
          capacity: 4,
          isVerified: false
        });
      }
    } else {
      // Verify that the vehicle exists and belongs to the user
      vehicle = await Vehicle.findOne({ _id: vehicleId, owner: req.user._id });
      if (!vehicle) {
        return res.status(400).json({ message: 'Invalid vehicle or not owned by user' });
      }
    }

    // Validate the number of available seats against vehicle capacity
    if (availableSeats > vehicle.capacity) {
      return res.status(400).json({ message: 'Available seats cannot exceed vehicle capacity' });
    }

    const ride = new Ride({
      driver: req.user._id,
      origin: {
        type: 'Point',
        coordinates: origin.coordinates
      },
      destination: {
        type: 'Point',
        coordinates: destination.coordinates
      },
      originName,
      destinationName,
      departureTime,
      arrivalTime,
      availableSeats,
      pricePerSeat,
      vehicle: vehicle._id
    });

    const createdRide = await ride.save();
    res.status(201).json(createdRide);
  } catch (error) {
    console.error('Error in createRide:', error);
    res.status(500).json({ message: 'Server error while creating ride', error: error.message });
  }
};

// @desc    Get all rides
// @route   GET /api/rides
// @access  Public
const getRides = async (req, res) => {
  try {
    // Get query parameters for filtering
    const { origin, destination, date, maxPrice, driverId } = req.query;

    // Build query object
    const query = { status: 'available' }; // Only available rides

    if (origin) {
      // Assuming origin is provided as "lat,lng" string
      const [lat, lng] = origin.split(',').map(Number);
      query.origin = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat]
          },
          $maxDistance: 5000 // 5km radius
        }
      };
    }

    if (destination) {
      // Assuming destination is provided as "lat,lng" string
      const [lat, lng] = destination.split(',').map(Number);
      query.destination = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat]
          },
          $maxDistance: 5000 // 5km radius
        }
      };
    }

    if (date) {
      // Filter rides on the specified date
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      query.departureTime = {
        $gte: startDate,
        $lte: endDate
      };
    }

    if (maxPrice) {
      query.pricePerSeat = { $lte: Number(maxPrice) };
    }

    if (driverId) {
      query.driver = driverId;
    }

    const rides = await Ride.find(query)
      .populate('driver', 'name email rating')
      .populate('vehicle', 'make model year color licensePlate')
      .sort({ departureTime: 1 });

    res.json(rides);
  } catch (error) {
    console.error('Error in getRides:', error);
    res.status(500).json({ message: 'Server error while fetching rides', error: error.message });
  }
};

// @desc    Update ride
// @route   PUT /api/rides/:id
// @access  Private
const updateRide = async (req, res) => {
  try {
    const { origin, destination, originName, destinationName, departureTime, arrivalTime, availableSeats, pricePerSeat } = req.body;

    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if the user is the driver of this ride
    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this ride' });
    }

    // Check if ride is already completed or cancelled
    if (ride.status !== 'available') {
      return res.status(400).json({ message: 'Cannot update ride that is not available' });
    }

    // Update fields if provided
    if (origin) ride.origin = { type: 'Point', coordinates: origin.coordinates };
    if (destination) ride.destination = { type: 'Point', coordinates: destination.coordinates };
    if (originName) ride.originName = originName;
    if (destinationName) ride.destinationName = destinationName;
    if (departureTime) ride.departureTime = departureTime;
    if (arrivalTime) ride.arrivalTime = arrivalTime;
    if (availableSeats !== undefined) {
      if (availableSeats < 0) {
        return res.status(400).json({ message: 'Available seats cannot be negative' });
      }
      ride.availableSeats = availableSeats;
    }
    if (pricePerSeat !== undefined) {
      if (pricePerSeat < 0) {
        return res.status(400).json({ message: 'Price per seat cannot be negative' });
      }
      ride.pricePerSeat = pricePerSeat;
    }

    const updatedRide = await ride.save();
    res.json(updatedRide);
  } catch (error) {
    console.error('Error in updateRide:', error);
    res.status(500).json({ message: 'Server error while updating ride', error: error.message });
  }
};

// @desc    Cancel ride
// @route   PUT /api/rides/:id/cancel
// @access  Private
const cancelRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if the user is the driver of this ride
    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this ride' });
    }

    // Check if ride is already completed or cancelled
    if (ride.status !== 'available') {
      return res.status(400).json({ message: 'Cannot cancel ride that is already in progress or completed' });
    }

    // Update ride status to cancelled
    const updatedRide = await Ride.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );

    if (!updatedRide) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Cancel any bookings for this ride
    const bookings = await Booking.updateMany(
      { ride: req.params.id, status: { $ne: 'cancelled' } },
      { status: 'cancelled', paymentStatus: 'refunded' }
    );

    res.json({
      message: 'Ride cancelled successfully',
      ride: updatedRide,
      cancelledBookingsCount: bookings.modifiedCount
    });
  } catch (error) {
    console.error('Error in cancelRide:', error);
    res.status(500).json({ message: 'Server error while cancelling ride', error: error.message });
  }
};

// @desc    Get user's rides (driver)
// @route   GET /api/my-rides
// @access  Private
const getMyRides = async (req, res) => {
  try {
    const { status } = req.query;

    let query = { driver: req.user._id };
    if (status) {
      query.status = status;
    }

    const rides = await Ride.find(query)
      .populate('vehicle', 'make model year color licensePlate')
      .sort({ departureTime: -1 });

    res.json(rides);
  } catch (error) {
    console.error('Error in getMyRides:', error);
    res.status(500).json({
      message: 'Server error while fetching user rides',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Get user's upcoming rides (passenger)
// @route   GET /api/my-booked-rides
// @access  Private
const getMyBookedRides = async (req, res) => {
  try {
    const { status } = req.query;

    // Get bookings for the user
    let bookingQuery = { user: req.user._id };
    if (status) {
      bookingQuery.status = status;
    }

    const bookings = await Booking.find(bookingQuery)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email rating' },
          { path: 'vehicle', select: 'make model year color licensePlate' }
        ]
      })
      .sort({ createdAt: -1 });

    const validBookings = bookings.filter(booking => booking.ride);

    const rides = validBookings.map(booking => ({
      ...booking.ride._doc,
      bookingInfo: {
        _id: booking._id,
        numberOfSeats: booking.numberOfSeats,
        totalPrice: booking.totalPrice,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        bookingDate: booking.bookingDate
      }
    }));

    res.json(rides);
  } catch (error) {
    console.error('Error in getMyBookedRides:', error);
    res.status(500).json({
      message: 'Server error while fetching booked rides',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Get ride by ID
// @route   GET /api/rides/:id
// @access  Public
const getRideById = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('driver', 'name email rating totalRides')
      .populate('vehicle', 'make model year color licensePlate')
      .populate('bookedBy', 'name email');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    res.json(ride);
  } catch (error) {
    console.error('Error in getRideById:', error);
    res.status(500).json({ message: 'Server error while fetching ride', error: error.message });
  }
};

// @desc    Book a ride
// @route   POST /api/rides/:id/book
// @access  Private
const bookRide = async (req, res) => {
  try {
    const { numberOfSeats } = req.body;
    const rideId = req.params.id;

    if (!numberOfSeats || numberOfSeats <= 0) {
      return res.status(400).json({ message: 'Number of seats must be greater than 0' });
    }

    const ride = await Ride.findById(rideId).populate('driver', 'name email');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'available') {
      return res.status(400).json({ message: 'Ride is not available for booking' });
    }

    if (numberOfSeats > ride.availableSeats) {
      return res.status(400).json({
        message: `Not enough seats available. Only ${ride.availableSeats} seat(s) left.`
      });
    }

    if (ride.driver._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot book your own ride' });
    }

    // Check for existing booking
    const existingBooking = await Booking.findOne({
      ride: rideId,
      user: req.user._id,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingBooking) {
      return res.status(400).json({ message: 'You have already booked this ride' });
    }

    // Use atomic update to prevent race conditions
    const updatedRide = await Ride.findOneAndUpdate(
      { 
        _id: rideId, 
        availableSeats: { $gte: numberOfSeats } // Atomic check
      },
      { 
        $inc: { availableSeats: -numberOfSeats },
        $push: { bookedBy: req.user._id }
      },
      { new: true }
    ).populate('driver', 'name email');

    // If updatedRide is null, the atomic check failed (race condition)
    if (!updatedRide) {
      return res.status(400).json({ message: 'Seats were just booked. Not enough available seats.' });
    }

    const totalPrice = numberOfSeats * updatedRide.pricePerSeat;

    const booking = new Booking({
      user: req.user._id,
      ride: updatedRide._id,
      numberOfSeats,
      totalPrice,
      status: 'confirmed',
      paymentStatus: 'pending'
    });

    const createdBooking = await booking.save();

    res.status(201).json({
      message: 'Ride booked successfully',
      booking: createdBooking,
      updatedRide
    });
  } catch (error) {
    console.error('Error in bookRide:', error);
    res.status(500).json({ message: 'Server error while booking ride', error: error.message });
  }
};

// @desc    Cancel a ride booking
// @route   PUT /api/rides/:rideId/bookings/:bookingId/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const { id: rideId, bookingId } = req.params;

    const booking = await Booking.findById(bookingId).populate('ride');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    // Update ride to restore seats and remove user from bookedBy
    const updatedRide = await Ride.findByIdAndUpdate(
      rideId,
      {
        $inc: { availableSeats: booking.numberOfSeats },
        $pull: { bookedBy: booking.user }
      },
      { new: true }
    );

    if (!updatedRide) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Update booking status
    booking.status = 'cancelled';
    booking.paymentStatus = 'refunded';
    const cancelledBooking = await booking.save();

    res.json({
      message: 'Booking cancelled successfully',
      booking: cancelledBooking,
      updatedRide
    });
  } catch (error) {
    console.error('Error in cancelBooking:', error);
    res.status(500).json({ message: 'Server error while cancelling booking', error: error.message });
  }
};

// @desc    Get user bookings
// @route   GET /api/bookings
// @access  Private
const getUserBookings = async (req, res) => {
  try {
    const { status } = req.query;

    let query = { user: req.user._id };
    if (status) {
      query.status = status;
    }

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
    console.error('Error in getUserBookings:', error);
    res.status(500).json({
      message: 'Server error while fetching bookings',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Get all bookings for a ride (for driver)
// @route   GET /api/rides/:id/bookings
// @access  Private
const getRideBookings = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view bookings for this ride' });
    }

    const bookings = await Booking.find({ ride: req.params.id })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Error in getRideBookings:', error);
    res.status(500).json({ message: 'Server error while fetching ride bookings', error: error.message });
  }
};

module.exports = {
  createRide,
  getRides,
  getRideById,
  bookRide,
  cancelBooking,
  getUserBookings,
  getRideBookings,
  updateRide,
  cancelRide,
  getMyRides,
  getMyBookedRides
};