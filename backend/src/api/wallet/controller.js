const User = require('../../models/User');
const Wallet = require('../../models/Wallet');
const Booking = require('../../models/Booking');
const Ride = require('../../models/Ride');

// @desc    Get user wallet balance
// @route   GET /api/wallet/balance
// @access  Private
const getWalletBalance = async (req, res) => {
  try {
    const userId = req.user._id;

    let wallet = await Wallet.findOne({ user: userId });
    
    if (!wallet) {
      // Create wallet if it doesn't exist
      wallet = new Wallet({ user: userId, balance: 0 });
      await wallet.save();
    }

    res.json({
      success: true,
      balance: wallet.balance,
      currency: wallet.currency,
      walletId: wallet._id
    });
  } catch (error) {
    console.error('Error in getWalletBalance:', error);
    res.status(500).json({ 
      message: 'Server error while getting wallet balance', 
      error: error.message 
    });
  }
};

// @desc    Add money to wallet
// @route   POST /api/wallet/add-money
// @access  Private
const addMoneyToWallet = async (req, res) => {
  try {
    const { amount, paymentMethod, reference } = req.body;
    const userId = req.user._id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    let wallet = await Wallet.findOne({ user: userId });
    
    if (!wallet) {
      wallet = new Wallet({ user: userId, balance: 0 });
    }

    // In a real implementation, you would integrate with a payment gateway
    // Here we'll just add the money directly (for testing purposes)
    wallet.balance += amount;
    
    // Add transaction record
    wallet.transactions.push({
      type: 'credit',
      amount: amount,
      description: `Added money via ${paymentMethod || 'wallet'}`,
      reference: reference || null,
      status: 'completed'
    });

    await wallet.save();

    res.json({
      success: true,
      message: 'Money added to wallet successfully',
      balance: wallet.balance,
      transaction: wallet.transactions[wallet.transactions.length - 1]
    });
  } catch (error) {
    console.error('Error in addMoneyToWallet:', error);
    res.status(500).json({ 
      message: 'Server error while adding money to wallet', 
      error: error.message 
    });
  }
};

// @desc    Deduct money from wallet for booking
// @route   POST /api/wallet/deduct
// @access  Private
const deductFromWallet = async (req, res) => {
  try {
    const { amount, bookingId, description } = req.body;
    const userId = req.user._id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    const wallet = await Wallet.findOne({ user: userId });
    
    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found' });
    }

    if (wallet.balance < amount) {
      return res.status(400).json({ message: 'Insufficient balance in wallet' });
    }

    // Deduct amount
    wallet.balance -= amount;
    
    // Add transaction record
    wallet.transactions.push({
      type: 'debit',
      amount: amount,
      description: description || 'Ride booking payment',
      reference: bookingId || null,
      status: 'completed'
    });

    await wallet.save();

    // Update booking payment status
    if (bookingId) {
      await Booking.findByIdAndUpdate(bookingId, {
        paymentStatus: 'paid',
        paymentId: `wallet-${Date.now()}` // Generate a payment ID
      });
    }

    res.json({
      success: true,
      message: 'Amount deducted from wallet successfully',
      balance: wallet.balance,
      transaction: wallet.transactions[wallet.transactions.length - 1]
    });
  } catch (error) {
    console.error('Error in deductFromWallet:', error);
    res.status(500).json({ 
      message: 'Server error while deducting from wallet', 
      error: error.message 
    });
  }
};

// @desc    Process ride payment using wallet
// @route   POST /api/wallet/pay-ride
// @access  Private
const payForRide = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const userId = req.user._id;

    // Get the booking
    const booking = await Booking.findById(bookingId).populate('ride');
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Not authorized to pay for this booking' });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Booking already paid' });
    }

    const wallet = await Wallet.findOne({ user: userId });
    
    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found' });
    }

    if (wallet.balance < booking.totalPrice) {
      return res.status(400).json({ 
        message: 'Insufficient balance in wallet', 
        required: booking.totalPrice,
        available: wallet.balance
      });
    }

    // Deduct amount
    wallet.balance -= booking.totalPrice;
    
    // Add transaction record
    wallet.transactions.push({
      type: 'debit',
      amount: booking.totalPrice,
      description: `Payment for ride from ${booking.ride.originName} to ${booking.ride.destinationName}`,
      reference: bookingId,
      status: 'completed'
    });

    await wallet.save();

    // Update booking status
    booking.paymentStatus = 'paid';
    booking.paymentId = `wallet-${Date.now()}`;
    await booking.save();

    res.json({
      success: true,
      message: 'Ride payment successful',
      balance: wallet.balance,
      booking: {
        id: booking._id,
        paymentStatus: booking.paymentStatus,
        paymentId: booking.paymentId
      }
    });
  } catch (error) {
    console.error('Error in payForRide:', error);
    res.status(500).json({ 
      message: 'Server error while processing ride payment', 
      error: error.message 
    });
  }
};

// @desc    Get wallet transaction history
// @route   GET /api/wallet/transactions
// @access  Private
const getTransactionHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10, type, status } = req.query;

    const wallet = await Wallet.findOne({ user: userId });
    
    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found' });
    }

    let query = {};
    if (type) query.type = type;
    if (status) query.status = status;

    // Filter transactions based on query
    let transactions = wallet.transactions.filter(transaction => {
      let match = true;
      if (type && transaction.type !== type) match = false;
      if (status && transaction.status !== status) match = false;
      return match;
    });

    // Sort by date (newest first)
    transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedTransactions = transactions.slice(startIndex, endIndex);

    res.json({
      success: true,
      transactions: paginatedTransactions,
      totalPages: Math.ceil(transactions.length / limit),
      currentPage: page,
      total: transactions.length
    });
  } catch (error) {
    console.error('Error in getTransactionHistory:', error);
    res.status(500).json({ 
      message: 'Server error while getting transaction history', 
      error: error.message 
    });
  }
};

// @desc    Refund money to wallet
// @route   POST /api/wallet/refund
// @access  Private (admin or system)
const refundToWallet = async (req, res) => {
  try {
    const { userId, amount, reason, reference } = req.body;
    
    // In a real app, you might have admin auth, but for now we'll allow users to refund their own transactions
    const requestingUserId = req.user._id;
    if (requestingUserId.toString() !== userId.toString()) {
      // Add admin check here in production
      return res.status(403).json({ message: 'Not authorized to refund to this wallet' });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    const wallet = await Wallet.findOne({ user: userId });
    
    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found' });
    }

    // Add amount
    wallet.balance += amount;
    
    // Add transaction record
    wallet.transactions.push({
      type: 'credit',
      amount: amount,
      description: `Refund: ${reason}`,
      reference: reference || null,
      status: 'completed'
    });

    await wallet.save();

    res.json({
      success: true,
      message: 'Refund processed successfully',
      balance: wallet.balance,
      transaction: wallet.transactions[wallet.transactions.length - 1]
    });
  } catch (error) {
    console.error('Error in refundToWallet:', error);
    res.status(500).json({ 
      message: 'Server error while processing refund', 
      error: error.message 
    });
  }
};

module.exports = {
  getWalletBalance,
  addMoneyToWallet,
  deductFromWallet,
  payForRide,
  getTransactionHistory,
  refundToWallet
};