const Ride = require('../../models/Ride');
const User = require('../../models/User');
const Booking = require('../../models/Booking');

// @desc    Update ride location in real-time
// @route   PUT /api/tracking/ride/:rideId/location
// @access  Private (Driver only)
const updateRideLocation = async (req, res) => {
  try {
    const { rideId } = req.params;
    const { location, heading, speed } = req.body;
    const driverId = req.user._id;

    // Verify that the user is the driver of this ride
    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.driver.toString() !== driverId.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this ride location' });
    }

    // Update ride location
    ride.currentLocation = {
      type: 'Point',
      coordinates: location.coordinates // [longitude, latitude]
    };
    ride.heading = heading;
    ride.speed = speed;
    ride.lastUpdated = new Date();

    await ride.save();

    // In a real implementation, you would emit this to connected clients via WebSocket
    // For now, we'll just return the updated ride
    res.json({
      success: true,
      ride: {
        id: ride._id,
        currentLocation: ride.currentLocation,
        heading: ride.heading,
        speed: ride.speed,
        status: ride.status
      }
    });
  } catch (error) {
    console.error('Error in updateRideLocation:', error);
    res.status(500).json({ 
      message: 'Server error while updating ride location', 
      error: error.message 
    });
  }
};

// @desc    Get real-time ride tracking information
// @route   GET /api/tracking/ride/:rideId
// @access  Private (For passengers on the ride and driver)
const getRideTracking = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user._id;

    const ride = await Ride.findById(rideId)
      .populate('driver', 'name phone email rating')
      .populate('bookedBy', 'name phone email rating');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if user is driver or passenger on this ride
    const isDriver = ride.driver._id.toString() === userId.toString();
    const isPassenger = ride.bookedBy.some(user => user._id.toString() === userId.toString());

    if (!isDriver && !isPassenger) {
      return res.status(403).json({ message: 'Not authorized to track this ride' });
    }

    res.json({
      success: true,
      ride: {
        id: ride._id,
        driver: {
          id: ride.driver._id,
          name: ride.driver.name,
          phone: ride.driver.phone,
          rating: ride.driver.rating,
          licenseNumber: ride.driver.licenseNumber
        },
        originName: ride.originName,
        destinationName: ride.destinationName,
        departureTime: ride.departureTime,
        arrivalTime: ride.arrivalTime,
        status: ride.status,
        currentLocation: ride.currentLocation,
        heading: ride.heading,
        speed: ride.speed,
        passengers: ride.bookedBy.map(user => ({
          id: user._id,
          name: user.name,
          phone: user.phone,
          rating: user.rating
        })),
        lastUpdated: ride.lastUpdated
      }
    });
  } catch (error) {
    console.error('Error in getRideTracking:', error);
    res.status(500).json({ 
      message: 'Server error while getting ride tracking info', 
      error: error.message 
    });
  }
};

// @desc    Send safety alert
// @route   POST /api/tracking/safety-alert
// @access  Private
const sendSafetyAlert = async (req, res) => {
  try {
    const { rideId, type, message, location } = req.body;
    const userId = req.user._id;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if user is driver or passenger on this ride
    const isDriver = ride.driver.toString() === userId.toString();
    const isPassenger = ride.bookedBy.some(user => user.toString() === userId.toString());

    if (!isDriver && !isPassenger) {
      return res.status(403).json({ message: 'Not authorized to send alerts for this ride' });
    }

    // In a real implementation, you would:
    // 1. Log the alert in a database
    // 2. Send notifications to appropriate parties
    // 3. Possibly integrate with emergency services
    
    // For now, we'll just return success
    res.json({
      success: true,
      message: 'Safety alert sent successfully',
      alert: {
        rideId,
        type,
        message,
        location,
        userId,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('Error in sendSafetyAlert:', error);
    res.status(500).json({ 
      message: 'Server error while sending safety alert', 
      error: error.message 
    });
  }
};

// @desc    Add check-in/check-out functionality for rides
// @route   POST /api/tracking/ride/:rideId/check-in
// @route   POST /api/tracking/ride/:rideId/check-out
// @access  Private
const checkInToRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user._id;

    // Check if user has a booking for this ride
    const booking = await Booking.findOne({
      ride: rideId,
      user: userId,
      status: { $ne: 'cancelled' }
    });

    if (!booking) {
      return res.status(403).json({ message: 'No valid booking for this ride' });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Update booking status and check-in time
    booking.status = 'confirmed';
    booking.checkInTime = new Date();
    await booking.save();

    // Update ride status if this is the first passenger checking in
    if (ride.status === 'available') {
      ride.status = 'in_progress';
      await ride.save();
    }

    res.json({
      success: true,
      message: 'Check-in successful',
      booking: {
        id: booking._id,
        status: booking.status,
        checkInTime: booking.checkInTime
      }
    });
  } catch (error) {
    console.error('Error in checkInToRide:', error);
    res.status(500).json({ 
      message: 'Server error while checking in to ride', 
      error: error.message 
    });
  }
};

const checkOutFromRide = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user._id;

    // Check if user has a booking for this ride
    const booking = await Booking.findOne({
      ride: rideId,
      user: userId,
      status: { $ne: 'cancelled' }
    });

    if (!booking) {
      return res.status(403).json({ message: 'No valid booking for this ride' });
    }

    // Update booking status and check-out time
    booking.status = 'completed';
    booking.checkOutTime = new Date();
    booking.paymentStatus = 'paid'; // Assuming payment is completed when ride ends
    await booking.save();

    // Update ride status if all passengers have checked out
    const remainingBookings = await Booking.countDocuments({
      ride: rideId,
      status: { $ne: 'completed' },
      paymentStatus: { $ne: 'refunded' }
    });

    if (remainingBookings === 0) {
      const ride = await Ride.findById(rideId);
      if (ride) {
        ride.status = 'completed';
        await ride.save();
      }
    }

    res.json({
      success: true,
      message: 'Check-out successful',
      booking: {
        id: booking._id,
        status: booking.status,
        checkOutTime: booking.checkOutTime
      }
    });
  } catch (error) {
    console.error('Error in checkOutFromRide:', error);
    res.status(500).json({ 
      message: 'Server error while checking out from ride', 
      error: error.message 
    });
  }
};

// @desc    Get ride progress updates
// @route   GET /api/tracking/ride/:rideId/progress
// @access  Private
const getRideProgress = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user._id;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if user is driver or passenger on this ride
    const isDriver = ride.driver.toString() === userId.toString();
    const isPassenger = ride.bookedBy.some(user => user.toString() === userId.toString());

    if (!isDriver && !isPassenger) {
      return res.status(403).json({ message: 'Not authorized to view this ride progress' });
    }

    // Calculate progress based on distance
    let progress = 0;
    if (ride.currentLocation) {
      // Calculate distance from origin to current location
      const distanceFromOrigin = calculateDistance(
        ride.origin.coordinates[1], ride.origin.coordinates[0], // lat, lng
        ride.currentLocation.coordinates[1], ride.currentLocation.coordinates[0] // lat, lng
      );
      
      // Calculate total distance
      const totalDistance = calculateDistance(
        ride.origin.coordinates[1], ride.origin.coordinates[0], // lat, lng
        ride.destination.coordinates[1], ride.destination.coordinates[0] // lat, lng
      );
      
      progress = totalDistance > 0 ? (distanceFromOrigin / totalDistance) * 100 : 0;
      progress = Math.min(progress, 100); // Cap at 100%
    }

    res.json({
      success: true,
      progress: {
        percentage: progress,
        distanceCovered: distanceFromOrigin ? distanceFromOrigin / 1000 : 0, // in km
        totalDistance: totalDistance ? totalDistance / 1000 : 0, // in km
        status: ride.status,
        estimatedArrival: ride.arrivalTime,
        currentLocation: ride.currentLocation,
        eta: calculateETA(ride, distanceFromOrigin, totalDistance)
      }
    });
  } catch (error) {
    console.error('Error in getRideProgress:', error);
    res.status(500).json({ 
      message: 'Server error while getting ride progress', 
      error: error.message 
    });
  }
};

// Helper function to calculate ETA
const calculateETA = (ride, distanceCovered, totalDistance) => {
  if (!distanceCovered || !totalDistance || distanceCovered >= totalDistance) {
    return ride.arrivalTime;
  }

  const distanceRemaining = totalDistance - distanceCovered;
  const elapsed = new Date() - new Date(ride.departureTime);
  const distanceTraveled = distanceCovered;
  
  if (distanceTraveled > 0 && elapsed > 0) {
    const avgSpeed = distanceTraveled / (elapsed / (1000 * 60 * 60)); // m/h
    const timeRemaining = (distanceRemaining / avgSpeed) * (1000 * 60 * 60); // ms
    
    return new Date(new Date().getTime() + timeRemaining);
  }

  return ride.arrivalTime;
};

// Helper function to calculate distance between two coordinates using Haversine formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
};

module.exports = {
  updateRideLocation,
  getRideTracking,
  sendSafetyAlert,
  checkInToRide,
  checkOutFromRide,
  getRideProgress
};