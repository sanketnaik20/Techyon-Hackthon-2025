const express = require('express');
const cors = require('cors');

// Import routes
const authRoutes = require('./src/api/auth/routes');
const userRoutes = require('./src/api/users/routes');
const rideRoutes = require('./src/api/rides/routes');
const vehicleRoutes = require('./src/api/vehicles/routes');
const bookingRoutes = require('./src/api/bookings/routes');
const matchingRoutes = require('./src/api/matching/routes');
const trustRoutes = require('./src/api/trust/routes');
const trackingRoutes = require('./src/api/tracking/routes');
const walletRoutes = require('./src/api/wallet/routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/matching', matchingRoutes);
app.use('/api/trust', trustRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/wallet', walletRoutes);

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Carpooling App Backend API is running!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

module.exports = app;