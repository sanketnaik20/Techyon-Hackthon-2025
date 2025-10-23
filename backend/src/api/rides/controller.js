// api/rides/controller.js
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

    // Verify that the vehicle exists and belongs to the user
    const vehicle = await Vehicle.findOne({ _id: vehicleId, owner: req.user._id });
    if (!vehicle) {
      return res.status(400).json({ message: 'Invalid vehicle or not owned by user' });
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
    console.error(error);
    res.status(500).json({ message: 'Server error while creating ride' });
  }
};

// @desc    Get all rides
// @route   GET /api/rides
// @access  Public
const getRides = async (req, res) => {
  try {
    // Get query parameters for filtering
    const { origin, destination, date, maxPrice } = req.query;
    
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

    const rides = await Ride.find(query)
      .populate('driver', 'name email rating')
      .populate('vehicle', 'make model year color licensePlate')
      .sort({ departureTime: 1 });

    res.json(rides);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching rides' });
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
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching ride' });
  }
};

// @desc    Book a ride
// @route   POST /api/rides/:id/book
// @access  Private
const bookRide = async (req, res) => {
  try {
    const { numberOfSeats } = req.body;
    const rideId = req.params.id;

    // Validation
    if (!numberOfSeats || numberOfSeats <= 0) {
      return res.status(400).json({ message: 'Number of seats must be greater than 0' });
    }

    // Find the ride
    const ride = await Ride.findById(rideId).populate('driver', 'name email');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if ride is available
    if (ride.status !== 'available') {
      return res.status(400).json({ message: 'Ride is not available for booking' });
    }

    // Check if there are enough available seats
    if (numberOfSeats > ride.availableSeats) {
      return res.status(400).json({ 
        message: `Not enough seats available. Only ${ride.availableSeats} seat(s) left.` 
      });
    }

    // Check that the user is not trying to book their own ride
    if (ride.driver._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot book your own ride' });
    }

    // Start a session for transaction
    const session = await Ride.startSession();
    session.startTransaction();

    try {
      // Update ride with booked seats
      const updatedRide = await Ride.findByIdAndUpdate(
        rideId,
        { 
          $inc: { availableSeats: -numberOfSeats },
          $push: { bookedBy: req.user._id }
        },
        { new: true, session }
      ).populate('driver', 'name email');

      if (!updatedRide) {
        await session.abortTransaction();
        return res.status(404).json({ message: 'Ride not found' });
      }

      // Calculate total price
      const totalPrice = numberOfSeats * updatedRide.pricePerSeat;

      // Create booking record
      const booking = new Booking({
        user: req.user._id,
        ride: updatedRide._id,
        numberOfSeats,
        totalPrice,
        status: 'confirmed',
        paymentStatus: 'pending' // In a real app, you'd integrate with a payment processor
      });

      const createdBooking = await booking.save({ session });

      await session.commitTransaction();

      res.status(201).json({
        message: 'Ride booked successfully',
        booking: createdBooking,
        updatedRide
      });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while booking ride' });
  }
};

module.exports = {
  createRide,
  getRides,
  getRideById,
  bookRide
};