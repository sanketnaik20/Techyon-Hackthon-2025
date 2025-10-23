// models/Verification.js
const mongoose = require('mongoose');

const verificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  documentType: {
    type: String,
    enum: ['govt_id', 'license', 'address_proof'],
    required: true
  },
  documentFront: {
    type: String, // URL to uploaded document
    required: true
  },
  documentBack: {
    type: String, // URL to uploaded document
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  verifiedAt: {
    type: Date,
    default: null
  },
  rejectionReason: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
});

module.exports = mongoose.model('Verification', verificationSchema);