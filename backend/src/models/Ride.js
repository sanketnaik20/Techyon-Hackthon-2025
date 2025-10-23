// models/Ride.js
const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  origin: {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
  },
  destination: {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
  },
  originName: {
    type: String,
    required: true,
    trim: true,
  },
  destinationName: {
    type: String,
    required: true,
    trim: true,
  },
  departureTime: {
    type: Date,
    required: true,
  },
  arrivalTime: {
    type: Date,
    required: true,
  },
  availableSeats: {
    type: Number,
    required: true,
    min: 1,
  },
  pricePerSeat: {
    type: Number,
    required: true,
    min: 0,
  },
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'in_progress', 'completed', 'cancelled'],
    default: 'available',
  },
  bookedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
}, {
  timestamps: true,
});

// Index for geospatial queries
rideSchema.index({ origin: '2dsphere' });
rideSchema.index({ destination: '2dsphere' });

// Index for departure time
rideSchema.index({ departureTime: 1 });

module.exports = mongoose.model('Ride', rideSchema);