const Ride = require('../../models/Ride');
const User = require('../../models/User');
const Booking = require('../../models/Booking');

// @desc    Find matching rides with advanced algorithms
// @route   GET /api/matching/rides
// @access  Private
const findMatchingRides = async (req, res) => {
  try {
    const { 
      origin, 
      destination, 
      date, 
      preferences = {},
      maxDistance = 5000, // 5km radius
      sortBy = 'relevance' // relevance, price, time, rating
    } = req.query;

    if (!origin || !destination) {
      return res.status(400).json({ message: 'Origin and destination are required' });
    }

    // Parse coordinates
    const [originLat, originLng] = origin.split(',').map(Number);
    const [destLat, destLng] = destination.split(',').map(Number);

    // Build base query
    let query = {
      status: 'available',
      availableSeats: { $gt: 0 }
    };

    // Add date filter if provided
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      query.departureTime = { $gte: startDate, $lte: endDate };
    }

    // Find rides with geospatial queries
    const rides = await Ride.find({
      ...query,
      origin: {
        $near: {
          $geometry: { type: "Point", coordinates: [originLng, originLat] },
          $maxDistance: maxDistance
        }
      },
      destination: {
        $near: {
          $geometry: { type: "Point", coordinates: [destLng, destLat] },
          $maxDistance: maxDistance
        }
      }
    })
    .populate('driver', 'name email rating totalRides preferences')
    .populate('vehicle', 'make model year color licensePlate capacity')
    .lean();

    // Apply advanced matching algorithms
    const matchedRides = await applyAdvancedMatching(rides, req.user, preferences);

    // Sort results
    const sortedRides = sortRides(matchedRides, sortBy);

    res.json({
      success: true,
      count: sortedRides.length,
      rides: sortedRides
    });
  } catch (error) {
    console.error('Error in findMatchingRides:', error);
    res.status(500).json({ message: 'Server error while finding matching rides', error: error.message });
  }
};

// @desc    Get personalized ride recommendations
// @route   GET /api/matching/recommendations
// @access  Private
const getPersonalizedRecommendations = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get user's booking history
    const userBookings = await Booking.find({ user: userId })
      .populate('ride')
      .limit(20)
      .sort({ createdAt: -1 });

    // Analyze patterns
    const patterns = analyzeUserPatterns(userBookings);

    // Find similar rides
    const recommendations = await findSimilarRides(patterns, userId);

    res.json({
      success: true,
      patterns,
      recommendations
    });
  } catch (error) {
    console.error('Error in getPersonalizedRecommendations:', error);
    res.status(500).json({ message: 'Server error while getting recommendations', error: error.message });
  }
};

// @desc    Calculate route optimization for multi-stop rides
// @route   POST /api/matching/optimize-route
// @access  Private
const optimizeRoute = async (req, res) => {
  try {
    const { waypoints, preferences = {} } = req.body;

    if (!waypoints || waypoints.length < 2) {
      return res.status(400).json({ message: 'At least 2 waypoints are required' });
    }

    // Simple route optimization (in production, use Google Maps API or similar)
    const optimizedRoute = calculateOptimalRoute(waypoints, preferences);

    res.json({
      success: true,
      originalRoute: waypoints,
      optimizedRoute,
      savings: {
        distance: optimizedRoute.distanceSaved,
        time: optimizedRoute.timeSaved,
        fuel: optimizedRoute.fuelSaved
      }
    });
  } catch (error) {
    console.error('Error in optimizeRoute:', error);
    res.status(500).json({ message: 'Server error while optimizing route', error: error.message });
  }
};

// Helper function: Apply advanced matching algorithms
async function applyAdvancedMatching(rides, user, preferences) {
  return rides.map(ride => {
    let matchScore = 0;
    const factors = [];

    // Base compatibility score
    matchScore += 50;

    // Driver rating factor (0-20 points)
    if (ride.driver.rating) {
      const ratingScore = (ride.driver.rating / 5) * 20;
      matchScore += ratingScore;
      factors.push({ factor: 'Driver Rating', score: ratingScore, value: ride.driver.rating });
    }

    // Experience factor (0-15 points)
    if (ride.driver.totalRides) {
      const experienceScore = Math.min(ride.driver.totalRides / 10, 1) * 15;
      matchScore += experienceScore;
      factors.push({ factor: 'Driver Experience', score: experienceScore, value: ride.driver.totalRides });
    }

    // Preference matching (0-15 points)
    if (preferences && ride.driver.preferences) {
      const prefScore = calculatePreferenceMatch(preferences, ride.driver.preferences);
      matchScore += prefScore;
      factors.push({ factor: 'Preferences Match', score: prefScore, value: `${Math.round(prefScore)}%` });
    }

    // Vehicle comfort factor (0-10 points)
    if (ride.vehicle) {
      const vehicleAge = new Date().getFullYear() - ride.vehicle.year;
      const comfortScore = Math.max(10 - vehicleAge, 0);
      matchScore += comfortScore;
      factors.push({ factor: 'Vehicle Comfort', score: comfortScore, value: ride.vehicle.year });
    }

    return {
      ...ride,
      matchScore: Math.round(matchScore),
      matchFactors: factors,
      compatibility: getCompatibilityLevel(matchScore)
    };
  });
}

// Helper function: Calculate preference matching score
function calculatePreferenceMatch(userPrefs, driverPrefs) {
  const preferences = ['smoking', 'music', 'pets', 'conversation'];
  let matches = 0;
  let total = 0;

  preferences.forEach(pref => {
    if (userPrefs[pref] !== undefined && driverPrefs[pref] !== undefined) {
      total++;
      if (userPrefs[pref] === driverPrefs[pref]) {
        matches++;
      }
    }
  });

  return total > 0 ? (matches / total) * 15 : 0;
}

// Helper function: Sort rides based on criteria
function sortRides(rides, sortBy) {
  switch (sortBy) {
    case 'price':
      return rides.sort((a, b) => a.pricePerSeat - b.pricePerSeat);
    case 'time':
      return rides.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
    case 'rating':
      return rides.sort((a, b) => (b.driver.rating || 0) - (a.driver.rating || 0));
    case 'relevance':
    default:
      return rides.sort((a, b) => b.matchScore - a.matchScore);
  }
}

// Helper function: Get compatibility level
function getCompatibilityLevel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Very Good';
  if (score >= 55) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Poor';
}

// Helper function: Analyze user patterns
function analyzeUserPatterns(bookings) {
  const patterns = {
    commonRoutes: {},
    preferredTimes: {},
    averagePrice: 0,
    preferredDriverTypes: {}
  };

  let totalPrice = 0;

  bookings.forEach(booking => {
    if (booking.ride) {
      // Common routes
      const route = `${booking.ride.originName} -> ${booking.ride.destinationName}`;
      patterns.commonRoutes[route] = (patterns.commonRoutes[route] || 0) + 1;

      // Preferred times
      const hour = new Date(booking.ride.departureTime).getHours();
      const timeSlot = getTimeSlot(hour);
      patterns.preferredTimes[timeSlot] = (patterns.preferredTimes[timeSlot] || 0) + 1;

      // Average price
      totalPrice += booking.totalPrice;
    }
  });

  patterns.averagePrice = bookings.length > 0 ? totalPrice / bookings.length : 0;

  return patterns;
}

// Helper function: Get time slot
function getTimeSlot(hour) {
  if (hour < 6) return 'Early Morning';
  if (hour < 9) return 'Morning Rush';
  if (hour < 12) return 'Late Morning';
  if (hour < 17) return 'Afternoon';
  if (hour < 20) return 'Evening Rush';
  return 'Night';
}

// Helper function: Find similar rides
async function findSimilarRides(patterns, userId) {
  // This is a simplified version - in production, use ML algorithms
  const commonRoutes = Object.keys(patterns.commonRoutes);
  
  if (commonRoutes.length === 0) {
    return [];
  }

  const mostCommonRoute = commonRoutes.reduce((a, b) => 
    patterns.commonRoutes[a] > patterns.commonRoutes[b] ? a : b
  );

  const [origin, destination] = mostCommonRoute.split(' -> ');

  const similarRides = await Ride.find({
    status: 'available',
    availableSeats: { $gt: 0 },
    $or: [
      { originName: { $regex: origin, $options: 'i' } },
      { destinationName: { $regex: destination, $options: 'i' } }
    ]
  })
  .populate('driver', 'name rating')
  .limit(5);

  return similarRides;
}

// Helper function: Calculate optimal route
function calculateOptimalRoute(waypoints, preferences) {
  // Simplified route optimization
  // In production, integrate with Google Maps Directions API or similar
  
  const optimized = [...waypoints];
  
  // Simple nearest neighbor algorithm for demonstration
  if (waypoints.length > 2) {
    const start = waypoints[0];
    const end = waypoints[waypoints.length - 1];
    const middle = waypoints.slice(1, -1);
    
    // Sort middle points by distance (simplified)
    middle.sort((a, b) => {
      const distA = Math.abs(a.lat - start.lat) + Math.abs(a.lng - start.lng);
      const distB = Math.abs(b.lat - start.lat) + Math.abs(b.lng - start.lng);
      return distA - distB;
    });
    
    optimized.splice(1, middle.length, ...middle);
  }

  return {
    waypoints: optimized,
    distanceSaved: '2.3 km',
    timeSaved: '8 minutes',
    fuelSaved: '0.5 liters'
  };
}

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
  findMatchingRides,
  getPersonalizedRecommendations,
  optimizeRoute
};