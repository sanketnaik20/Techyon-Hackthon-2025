// api/vehicles/routes.js
const express = require('express');
const { 
  createVehicle, 
  getVehicles, 
  getVehicleById, 
  updateVehicle, 
  deleteVehicle,
  getAllVehicles,
  verifyVehicle
} = require('./controller');
const { protect } = require('../../middleware/auth');

const router = express.Router();

// Regular vehicle routes (for drivers)
router.route('/')
  .post(protect, createVehicle)
  .get(protect, getVehicles);

router.route('/:id')
  .get(protect, getVehicleById)
  .put(protect, updateVehicle)
  .delete(protect, deleteVehicle);

// Admin routes (for managing all vehicles)
router.route('/admin/vehicles')
  .get(protect, getAllVehicles);

router.route('/admin/vehicles/:id/verify')
  .put(protect, verifyVehicle);

module.exports = router;