const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const {
  getWalletBalance,
  addMoneyToWallet,
  deductFromWallet,
  payForRide,
  getTransactionHistory,
  refundToWallet
} = require('./controller');

// Wallet endpoints
router.get('/balance', protect, getWalletBalance);
router.get('/transactions', protect, getTransactionHistory);

router.post('/add-money', protect, addMoneyToWallet);
router.post('/deduct', protect, deductFromWallet);
router.post('/pay-ride', protect, payForRide);
router.post('/refund', protect, refundToWallet); // In a real app, this would require admin auth

module.exports = router;