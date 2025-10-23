// api/users/routes.js
const express = require('express');
const { getMe, updateMe } = require('./controller');
const { protect } = require('../../middleware/auth');

const router = express.Router();

router.route('/me').get(protect, getMe).put(protect, updateMe);

module.exports = router;