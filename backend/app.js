const express = require('express');
const cors = require('cors');

// Import routes
const authRoutes = require('./src/api/auth/routes');
const userRoutes = require('./src/api/users/routes');
const rideRoutes = require('./src/api/rides/routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rides', rideRoutes);

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Carpooling App Backend API is running!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

module.exports = app;