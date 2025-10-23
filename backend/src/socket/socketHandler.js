// socket/socketHandler.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store active connections
const activeConnections = new Map();

// Socket authentication middleware
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return next(new Error('User not found'));
    }

    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
};

// Initialize socket handlers
const initializeSocket = (io) => {
  // Authentication middleware
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.name} connected: ${socket.id}`);
    
    // Store connection
    activeConnections.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      lastSeen: new Date()
    });

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Handle ride-related events
    handleRideEvents(socket, io);
    
    // Handle chat events
    handleChatEvents(socket, io);
    
    // Handle tracking events
    handleTrackingEvents(socket, io);
    
    // Handle notification events
    handleNotificationEvents(socket, io);

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User ${socket.user.name} disconnected: ${socket.id}`);
      activeConnections.delete(socket.userId);
    });
  });
};

// Handle ride-related real-time events
const handleRideEvents = (socket, io) => {
  // Join ride room when booking
  socket.on('join_ride', (rideId) => {
    socket.join(`ride_${rideId}`);
    console.log(`User ${socket.user.name} joined ride room: ${rideId}`);
  });

  // Leave ride room
  socket.on('leave_ride', (rideId) => {
    socket.leave(`ride_${rideId}`);
    console.log(`User ${socket.user.name} left ride room: ${rideId}`);
  });

  // Ride status updates
  socket.on('ride_status_update', (data) => {
    const { rideId, status, message } = data;
    
    // Broadcast to all users in the ride
    io.to(`ride_${rideId}`).emit('ride_status_changed', {
      rideId,
      status,
      message,
      timestamp: new Date(),
      updatedBy: socket.user.name
    });
  });

  // New booking notification
  socket.on('new_booking', (data) => {
    const { rideId, driverId, passengerInfo } = data;
    
    // Notify driver
    io.to(`user_${driverId}`).emit('booking_received', {
      rideId,
      passenger: passengerInfo,
      timestamp: new Date()
    });
  });
};

// Handle chat events
const handleChatEvents = (socket, io) => {
  // Join chat room
  socket.on('join_chat', (chatId) => {
    socket.join(`chat_${chatId}`);
    console.log(`User ${socket.user.name} joined chat: ${chatId}`);
  });

  // Send message
  socket.on('send_message', (data) => {
    const { chatId, message, recipientId } = data;
    
    const messageData = {
      id: Date.now().toString(),
      senderId: socket.userId,
      senderName: socket.user.name,
      content: message,
      timestamp: new Date(),
      type: 'text'
    };

    // Send to chat room
    io.to(`chat_${chatId}`).emit('new_message', messageData);
    
    // Send push notification to recipient if offline
    const recipientConnection = activeConnections.get(recipientId);
    if (!recipientConnection) {
      // In production, send push notification
      console.log(`Sending push notification to ${recipientId}`);
    }
  });

  // Typing indicator
  socket.on('typing_start', (data) => {
    const { chatId, recipientId } = data;
    socket.to(`chat_${chatId}`).emit('user_typing', {
      userId: socket.userId,
      userName: socket.user.name,
      isTyping: true
    });
  });

  socket.on('typing_stop', (data) => {
    const { chatId } = data;
    socket.to(`chat_${chatId}`).emit('user_typing', {
      userId: socket.userId,
      userName: socket.user.name,
      isTyping: false
    });
  });
};

// Handle location tracking events
const handleTrackingEvents = (socket, io) => {
  // Start tracking
  socket.on('start_tracking', (rideId) => {
    socket.join(`tracking_${rideId}`);
    console.log(`Started tracking for ride: ${rideId}`);
  });

  // Location update
  socket.on('location_update', (data) => {
    const { rideId, location, estimatedArrival } = data;
    
    // Broadcast to all passengers in the ride
    socket.to(`tracking_${rideId}`).emit('driver_location_update', {
      driverId: socket.userId,
      driverName: socket.user.name,
      location,
      estimatedArrival,
      timestamp: new Date()
    });
  });

  // Emergency alert
  socket.on('emergency_alert', (data) => {
    const { rideId, location, message } = data;
    
    // Broadcast emergency to all users in ride
    io.to(`ride_${rideId}`).emit('emergency_alert', {
      userId: socket.userId,
      userName: socket.user.name,
      location,
      message,
      timestamp: new Date()
    });

    // In production, notify emergency services
    console.log(`EMERGENCY ALERT from ${socket.user.name}: ${message}`);
  });
};

// Handle notification events
const handleNotificationEvents = (socket, io) => {
  // Send notification to specific user
  socket.on('send_notification', (data) => {
    const { recipientId, title, message, type, data: notificationData } = data;
    
    io.to(`user_${recipientId}`).emit('notification', {
      id: Date.now().toString(),
      title,
      message,
      type,
      data: notificationData,
      timestamp: new Date(),
      read: false
    });
  });

  // Mark notification as read
  socket.on('mark_notification_read', (notificationId) => {
    // In production, update database
    console.log(`Notification ${notificationId} marked as read by ${socket.user.name}`);
  });
};

// Utility functions
const sendToUser = (userId, event, data) => {
  const connection = activeConnections.get(userId);
  if (connection) {
    io.to(`user_${userId}`).emit(event, data);
    return true;
  }
  return false;
};

const sendToRide = (rideId, event, data) => {
  io.to(`ride_${rideId}`).emit(event, data);
};

const getActiveUsers = () => {
  return Array.from(activeConnections.values()).map(conn => ({
    userId: conn.user._id,
    name: conn.user.name,
    lastSeen: conn.lastSeen
  }));
};

module.exports = {
  initializeSocket,
  sendToUser,
  sendToRide,
  getActiveUsers
};
