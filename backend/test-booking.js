const axios = require('axios');

// Configuration
const BASE_URL = 'http://localhost:8080/api'; // Adjust port if needed

async function testBookingCreation() {
  console.log('🔍 Testing Booking Creation in Isolation...\n');
  
  // Step 1: Register a new user
  console.log('Step 1: Registering a new user...');
  const registerResponse = await axios.post(`${BASE_URL}/auth/register`, {
    name: 'Test Book User',
    email: `testbook${Date.now()}@example.com`,
    password: 'password123'
  });
  
  const authToken = registerResponse.data.token;
  const userId = registerResponse.data._id;
  console.log(`   ✅ User registered: ${registerResponse.data.name} (${registerResponse.data.email})`);
  
  // Step 2: Update user to driver
  console.log('\nStep 2: Updating user to driver status...');
  await axios.put(`${BASE_URL}/users/driver-status`, {
    isDriver: true,
    licenseNumber: 'DRV123456'
  }, {
    headers: { Authorization: `Bearer ${authToken}` }
  });
  console.log('   ✅ User updated to driver');
  
  // Step 3: Create a vehicle
  console.log('\nStep 3: Creating a vehicle...');
  const vehicleResponse = await axios.post(`${BASE_URL}/vehicles`, {
    make: 'TestMake',
    model: 'TestModel',
    year: 2022,
    color: 'TestColor',
    licensePlate: `TEST${Math.floor(Math.random() * 1000)}`,
    capacity: 4
  }, {
    headers: { Authorization: `Bearer ${authToken}` }
  });
  const vehicleId = vehicleResponse.data._id;
  console.log(`   ✅ Vehicle created: ${vehicleResponse.data.make} ${vehicleResponse.data.model}`);
  
  // Step 4: Create a ride with 3 seats available
  console.log('\nStep 4: Creating a ride with 3 available seats...');
  const rideResponse = await axios.post(`${BASE_URL}/rides`, {
    origin: {
      coordinates: [-122.4194, 37.7749] // San Francisco
    },
    destination: {
      coordinates: [-122.2711, 37.8044] // Berkeley
    },
    originName: 'San Francisco',
    destinationName: 'Berkeley',
    departureTime: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
    arrivalTime: new Date(Date.now() + 86400000 + 3600000).toISOString(), // 1 hour after departure
    availableSeats: 3,
    pricePerSeat: 15.50,
    vehicleId: vehicleId
  }, {
    headers: { Authorization: `Bearer ${authToken}` }
  });
  const rideId = rideResponse.data._id;
  console.log(`   ✅ Ride created from ${rideResponse.data.originName} to ${rideResponse.data.destinationName}`);
  console.log(`   Available seats: ${rideResponse.data.availableSeats}`);
  
  // Step 5: Create another user to book the ride
  console.log('\nStep 5: Creating passenger user...');
  const passengerResponse = await axios.post(`${BASE_URL}/auth/register`, {
    name: 'Test Passenger User',
    email: `passenger${Date.now()}@example.com`,
    password: 'password123'
  });
  const passengerToken = passengerResponse.data.token;
  console.log(`   ✅ Passenger registered: ${passengerResponse.data.name} (${passengerResponse.data.email})`);
  
  // Step 6: Book the ride with 1 seat
  console.log('\nStep 6: Booking the ride with 1 seat...');
  try {
    const bookingResponse = await axios.post(`${BASE_URL}/rides/${rideId}/book`, {
      numberOfSeats: 1
    }, {
      headers: { Authorization: `Bearer ${passengerToken}` }
    });
    
    console.log(`   ✅ Booking successful!`);
    console.log(`   Booking ID: ${bookingResponse.data.booking._id}`);
    console.log(`   Ride ID: ${bookingResponse.data.booking.ride}`);
    console.log(`   User ID: ${bookingResponse.data.booking.user}`);
    console.log(`   Number of seats: ${bookingResponse.data.booking.numberOfSeats}`);
    console.log(`   Total price: ${bookingResponse.data.booking.totalPrice}`);
    console.log(`   Booking status: ${bookingResponse.data.booking.status}`);
    console.log(`   Payment status: ${bookingResponse.data.booking.paymentStatus}`);
    
    // Step 7: Verify the booking exists by getting it back
    console.log('\nStep 7: Verifying booking exists...');
    const bookingDetails = await axios.get(`${BASE_URL}/bookings/${bookingResponse.data.booking._id}`, {
      headers: { Authorization: `Bearer ${passengerToken}` }
    });
    
    console.log(`   ✅ Booking verified: ${bookingDetails.data._id}`);
    
    // Step 8: Get user's bookings
    console.log('\nStep 8: Getting user\'s bookings...');
    const userBookings = await axios.get(`${BASE_URL}/bookings`, {
      headers: { Authorization: `Bearer ${passengerToken}` }
    });
    
    console.log(`   ✅ User has ${userBookings.data.length} booking(s)`);
    if (userBookings.data.length > 0) {
      console.log(`   First booking ID: ${userBookings.data[0]._id}`);
    }
    
    return true;
  } catch (error) {
    console.log(`   ❌ Booking failed:`, error.response?.data?.message || error.message);
    return false;
  }
}

// Run the test
testBookingCreation()
  .then(success => {
    if (success) {
      console.log('\n🎉 Booking creation test completed successfully!');
    } else {
      console.log('\n❌ Booking creation test failed!');
    }
  })
  .catch(error => {
    console.error('\n💥 Error in booking test:', error.message);
  });