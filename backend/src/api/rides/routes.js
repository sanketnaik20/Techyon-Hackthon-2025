// api/rides/routes.js
const express = require('express');
const { createRide, getRides, getRideById, bookRide } = require('./controller');
const { protect } = require('../../middleware/auth');

const router = express.Router();

router.route('/').post(protect, createRide).get(getRides);
router.route('/:id').get(getRideById);
router.route('/:id/book').post(protect, bookRide);

module.exports = router;