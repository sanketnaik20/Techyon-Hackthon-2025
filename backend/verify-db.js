const mongoose = require('mongoose');

// Load environment variables
require('dotenv').config();

// Import models
const User = require('./src/models/User');
const Ride = require('./src/models/Ride');
const Booking = require('./src/models/Booking');
const Vehicle = require('./src/models/Vehicle');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Verify database contents
async function verifyDatabase() {
  console.log('🔍 Verifying Database Contents...\n');
  
  try {
    // Check Users
    const userCount = await User.countDocuments();
    console.log(`👥 Users in database: ${userCount}`);
    if (userCount > 0) {
      const users = await User.find().select('name email createdAt isDriver').limit(5);
      console.log('Sample users:', JSON.stringify(users, null, 2));
    }
    
    // Check Rides
    const rideCount = await Ride.countDocuments();
    console.log(`\n🚌 Rides in database: ${rideCount}`);
    if (rideCount > 0) {
      const rides = await Ride.find().populate('driver', 'name email').populate('vehicle', 'make model').select('originName destinationName departureTime status').limit(5);
      console.log('Sample rides:', JSON.stringify(rides, null, 2));
    }
    
    // Check Bookings
    const bookingCount = await Booking.countDocuments();
    console.log(`\n🎫 Bookings in database: ${bookingCount}`);
    if (bookingCount > 0) {
      const bookings = await Booking.find().populate('user', 'name email').populate('ride', 'originName destinationName').limit(5);
      console.log('Sample bookings:', JSON.stringify(bookings, null, 2));
    }
    
    // Check Vehicles
    const vehicleCount = await Vehicle.countDocuments();
    console.log(`\n🚗 Vehicles in database: ${vehicleCount}`);
    if (vehicleCount > 0) {
      const vehicles = await Vehicle.find().populate('owner', 'name email').limit(5);
      console.log('Sample vehicles:', JSON.stringify(vehicles, null, 2));
    }
    
    console.log('\n✅ Database verification completed!');
  } catch (error) {
    console.error('❌ Error verifying database:', error.message);
  } finally {
    mongoose.connection.close();
  }
}

// Run verification
verifyDatabase();