// api/vehicles/controller.js
const Vehicle = require('../../models/Vehicle');
const User = require('../../models/User');

// @desc    Create a new vehicle
// @route   POST /api/vehicles
// @access  Private
const createVehicle = async (req, res) => {
  try {
    const { make, model, year, color, licensePlate, capacity } = req.body;

    // Verify that the user is a driver
    if (!req.user.isDriver) {
      return res.status(403).json({ message: 'Only drivers can register vehicles' });
    }

    // Check if vehicle with this license plate already exists
    const existingVehicle = await Vehicle.findOne({ licensePlate: licensePlate.toUpperCase() });
    if (existingVehicle) {
      return res.status(400).json({ message: 'Vehicle with this license plate already exists' });
    }

    const vehicle = new Vehicle({
      owner: req.user._id,
      make,
      model,
      year,
      color,
      licensePlate: licensePlate.toUpperCase(),
      capacity
    });

    const createdVehicle = await vehicle.save();
    res.status(201).json(createdVehicle);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while creating vehicle' });
  }
};

// @desc    Get user's vehicles
// @route   GET /api/vehicles
// @access  Private
const getVehicles = async (req, res) => {
  try {
    const { isVerified } = req.query;

    let query = { owner: req.user._id };
    if (isVerified !== undefined) {
      query.isVerified = isVerified === 'true';
    }

    const vehicles = await Vehicle.find(query).sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching vehicles' });
  }
};

// @desc    Get vehicle by ID
// @route   GET /api/vehicles/:id
// @access  Private
const getVehicleById = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Check if the user owns this vehicle
    if (vehicle.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this vehicle' });
    }

    res.json(vehicle);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching vehicle' });
  }
};

// @desc    Update vehicle
// @route   PUT /api/vehicles/:id
// @access  Private
const updateVehicle = async (req, res) => {
  try {
    const { make, model, year, color, licensePlate, capacity } = req.body;

    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Check if the user owns this vehicle
    if (vehicle.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this vehicle' });
    }

    // Update fields if provided
    if (make) vehicle.make = make;
    if (model) vehicle.model = model;
    if (year) vehicle.year = year;
    if (color) vehicle.color = color;
    if (licensePlate) vehicle.licensePlate = licensePlate.toUpperCase();
    if (capacity) vehicle.capacity = capacity;

    const updatedVehicle = await vehicle.save();
    res.json(updatedVehicle);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating vehicle' });
  }
};

// @desc    Delete vehicle
// @route   DELETE /api/vehicles/:id
// @access  Private
const deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Check if the user owns this vehicle
    if (vehicle.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this vehicle' });
    }

    // Check if the vehicle is associated with any ongoing rides
    const Ride = require('../../models/Ride');
    const rides = await Ride.find({
      vehicle: vehicle._id,
      status: { $in: ['available', 'in_progress'] }
    });

    if (rides.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete vehicle associated with active rides' 
      });
    }

    await Vehicle.deleteOne({ _id: req.params.id });
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while deleting vehicle' });
  }
};

// @desc    Get all vehicles (for admin/driver)
// @route   GET /api/admin/vehicles
// @access  Private/Admin
const getAllVehicles = async (req, res) => {
  try {
    // For now, just checking if user is a driver (in a real app, you'd have role-based access)
    if (!req.user.isDriver) {
      return res.status(403).json({ message: 'Not authorized to view all vehicles' });
    }

    const { isVerified, page = 1, limit = 10 } = req.query;

    let query = {};
    if (isVerified !== undefined) {
      query.isVerified = isVerified === 'true';
    }

    const vehicles = await Vehicle.find(query)
      .populate('owner', 'name email')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Vehicle.countDocuments(query);

    res.json({
      vehicles,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while fetching vehicles' });
  }
};

// @desc    Update vehicle verification status (for admin)
// @route   PUT /api/admin/vehicles/:id/verify
// @access  Private/Admin
const verifyVehicle = async (req, res) => {
  try {
    const { isVerified } = req.body;

    const vehicle = await Vehicle.findById(req.params.id);
    
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // For now, just checking if user is a driver (in a real app, you'd have role-based access)
    if (!req.user.isDriver) {
      return res.status(403).json({ message: 'Not authorized to verify vehicles' });
    }

    vehicle.isVerified = isVerified;
    const updatedVehicle = await vehicle.save();

    res.json({
      message: isVerified ? 'Vehicle verified successfully' : 'Vehicle unverified successfully',
      vehicle: updatedVehicle
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating vehicle verification' });
  }
};

module.exports = {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
  getAllVehicles,
  verifyVehicle
};