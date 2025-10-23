const Ride = require('../../models/Ride');
const User = require('../../models/User');
const Booking = require('../../models/Booking');

// @desc    Find rides with similar routes and timings for optimal matching
// @route   POST /api/matching/optimize
// @access  Private
const findOptimalMatches = async (req, res) => {
  try {
    const { 
      origin, 
      destination, 
      departureTime, 
      maxTimeDiff, // in minutes
      maxDistanceDiff, // in meters 
      maxPrice 
    } = req.body;

    const userId = req.user._id;
    
    // Convert time difference to milliseconds
    const timeDiffMs = maxTimeDiff * 60 * 1000;
    
    // Define date range for departure time
    const startTime = new Date(departureTime);
    startTime.setMinutes(startTime.getMinutes() - maxTimeDiff);
    const endTime = new Date(departureTime);
    endTime.setMinutes(endTime.getMinutes() + maxTimeDiff);

    // Build query for nearby rides
    const query = {
      status: 'available',
      departureTime: { $gte: startTime, $lte: endTime }
    };

    if (maxPrice) {
      query.pricePerSeat = { $lte: Number(maxPrice) };
    }

    // Find rides with similar origin and destination
    // Using a more sophisticated matching algorithm
    const rides = await Ride.find(query)
      .populate('driver', 'name email rating totalRides')
      .populate('vehicle', 'make model year color licensePlate')
      .sort({ departureTime: 1 });

    // Calculate similarity scores based on origin/destination proximity
    const matchedRides = rides.map(ride => {
      const originDistance = calculateDistance(
        origin.coordinates[1], origin.coordinates[0], // lat, lng
        ride.origin.coordinates[1], ride.origin.coordinates[0] // lat, lng
      );
      
      const destinationDistance = calculateDistance(
        destination.coordinates[1], destination.coordinates[0], // lat, lng
        ride.destination.coordinates[1], ride.destination.coordinates[0] // lat, lng
      );

      const timeDiff = Math.abs(new Date(ride.departureTime) - new Date(departureTime));

      // Calculate a matching score based on distances and time
      const score = calculateMatchingScore(originDistance, destinationDistance, timeDiff, maxDistanceDiff, timeDiffMs);
      
      return {
        ...ride.toObject(),
        similarityScore: score,
        originDistance,
        destinationDistance
      };
    })
    .filter(ride => 
      ride.originDistance <= maxDistanceDiff && 
      ride.destinationDistance <= maxDistanceDiff && 
      ride.similarityScore > 0
    )
    .sort((a, b) => b.similarityScore - a.similarityScore);

    res.json({
      success: true,
      matches: matchedRides,
      count: matchedRides.length
    });
  } catch (error) {
    console.error('Error in findOptimalMatches:', error);
    res.status(500).json({ 
      message: 'Server error while finding optimal matches', 
      error: error.message 
    });
  }
};

// @desc    Calculate environmental impact of a ride
// @route   POST /api/matching/environmental-impact
// @access  Private
const calculateEnvironmentalImpact = async (req, res) => {
  try {
    const { origin, destination, passengers, vehicleType = 'car' } = req.body;

    // Calculate distance between origin and destination
    const distanceKm = calculateDistance(
      origin.coordinates[1], origin.coordinates[0], // lat, lng
      destination.coordinates[1], destination.coordinates[0] // lat, lng
    ) / 1000; // Convert to km

    // Base CO2 emissions per km for different vehicle types (kg CO2/km)
    const co2PerKm = {
      car: 0.171, // Average car
      suv: 0.256, // SUV
      electric: 0.051, // Electric car (varies by electricity source)
      hybrid: 0.101  // Hybrid car
    };

    const baseEmissions = distanceKm * (co2PerKm[vehicleType] || co2PerKm.car);
    
    // Calculate savings from carpooling
    const soloEmissions = baseEmissions * passengers; // If everyone drove alone
    const sharedEmissions = baseEmissions; // Single trip with multiple passengers
    const co2Saved = soloEmissions - sharedEmissions;

    // Calculate fuel savings (assuming 12.5 km/liter for average car)
    const fuelConsumed = distanceKm / 12.5;
    const fuelSaved = fuelConsumed * (passengers - 1);

    res.json({
      success: true,
      distance: distanceKm,
      baseEmissions: baseEmissions,
      soloEmissions: soloEmissions,
      sharedEmissions: sharedEmissions,
      co2Saved: co2Saved,
      fuelSaved: fuelSaved,
      calculations: {
        distanceKm: distanceKm,
        passengers: passengers,
        vehicleType: vehicleType,
        co2PerKm: co2PerKm[vehicleType] || co2PerKm.car
      }
    });
  } catch (error) {
    console.error('Error in calculateEnvironmentalImpact:', error);
    res.status(500).json({ 
      message: 'Server error while calculating environmental impact', 
      error: error.message 
    });
  }
};

// @desc    Get user's environmental impact statistics
// @route   GET /api/matching/my-impact
// @access  Private
const getUserImpactStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get all confirmed bookings for the user
    const bookings = await Booking.find({ 
      user: userId, 
      status: { $in: ['confirmed', 'completed'] } 
    }).populate('ride');

    let totalDistance = 0;
    let totalCo2Saved = 0;
    let totalFuelSaved = 0;
    let totalRides = 0;

    for (const booking of bookings) {
      if (booking.ride) {
        // Calculate distance between origin and destination
        const distanceKm = calculateDistance(
          booking.ride.origin.coordinates[1], booking.ride.origin.coordinates[0], // lat, lng
          booking.ride.destination.coordinates[1], booking.ride.destination.coordinates[0] // lat, lng
        ) / 1000; // Convert to km

        totalDistance += distanceKm;
        
        // Calculate environmental impact
        const co2PerKm = 0.171; // Average car
        const baseEmissions = distanceKm * co2PerKm;
        const soloEmissions = baseEmissions * booking.numberOfSeats;
        const co2Saved = soloEmissions - baseEmissions;

        totalCo2Saved += co2Saved;
        totalFuelSaved += (distanceKm / 12.5) * (booking.numberOfSeats - 1);
        totalRides += 1;
      }
    }

    res.json({
      success: true,
      impact: {
        totalDistance: totalDistance,
        totalCo2Saved: totalCo2Saved,
        totalFuelSaved: totalFuelSaved,
        totalRides: totalRides,
        treesEquivalent: Math.round(totalCo2Saved / 22), // 22kg CO2 absorbed per tree per year
        moneySaved: totalFuelSaved * 80 // Assuming fuel cost of Rs 80 per liter
      }
    });
  } catch (error) {
    console.error('Error in getUserImpactStats:', error);
    res.status(500).json({ 
      message: 'Server error while fetching user impact stats', 
      error: error.message 
    });
  }
};

// @desc    Get system-wide environmental impact statistics
// @route   GET /api/matching/system-impact
// @access  Private
const getSystemImpactStats = async (req, res) => {
  try {
    // Get all confirmed bookings across the system
    const bookings = await Booking.find({ 
      status: { $in: ['confirmed', 'completed'] } 
    }).populate('ride');

    let totalDistance = 0;
    let totalCo2Saved = 0;
    let totalFuelSaved = 0;
    let totalRides = 0;
    let totalPassengers = 0;

    for (const booking of bookings) {
      if (booking.ride) {
        // Calculate distance between origin and destination
        const distanceKm = calculateDistance(
          booking.ride.origin.coordinates[1], booking.ride.origin.coordinates[0], // lat, lng
          booking.ride.destination.coordinates[1], booking.ride.destination.coordinates[0] // lat, lng
        ) / 1000; // Convert to km

        totalDistance += distanceKm;
        
        // Calculate environmental impact
        const co2PerKm = 0.171; // Average car
        const baseEmissions = distanceKm * co2PerKm;
        const soloEmissions = baseEmissions * booking.numberOfSeats;
        const co2Saved = soloEmissions - baseEmissions;

        totalCo2Saved += co2Saved;
        totalFuelSaved += (distanceKm / 12.5) * (booking.numberOfSeats - 1);
        totalRides += 1;
        totalPassengers += booking.numberOfSeats;
      }
    }

    res.json({
      success: true,
      impact: {
        totalDistance: totalDistance,
        totalCo2Saved: totalCo2Saved,
        totalFuelSaved: totalFuelSaved,
        totalRides: totalRides,
        totalPassengers: totalPassengers,
        treesEquivalent: Math.round(totalCo2Saved / 22), // 22kg CO2 absorbed per tree per year
        moneySaved: totalFuelSaved * 80 // Assuming fuel cost of Rs 80 per liter
      }
    });
  } catch (error) {
    console.error('Error in getSystemImpactStats:', error);
    res.status(500).json({ 
      message: 'Server error while fetching system impact stats', 
      error: error.message 
    });
  }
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

// Helper function to calculate matching score
const calculateMatchingScore = (originDist, destDist, timeDiff, maxDist, maxTime) => {
  // Normalize distances and time difference to 0-1 scale
  const normOriginDist = 1 - Math.min(originDist / maxDist, 1);
  const normDestDist = 1 - Math.min(destDist / maxDist, 1);
  const normTimeDiff = 1 - Math.min(timeDiff / maxTime, 1);
  
  // Weight the components (adjust weights as needed)
  const originWeight = 0.4;
  const destWeight = 0.4;
  const timeWeight = 0.2;
  
  const score = (normOriginDist * originWeight) + 
                (normDestDist * destWeight) + 
                (normTimeDiff * timeWeight);
  
  return score > 0 ? score : 0;
};

module.exports = {
  findOptimalMatches,
  calculateEnvironmentalImpact,
  getUserImpactStats,
  getSystemImpactStats
};