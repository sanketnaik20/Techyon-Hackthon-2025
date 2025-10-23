import io, { Socket } from 'socket.io-client';
import { useAuthStore } from './store';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect() {
    const { token } = useAuthStore.getState();
    
    if (!token) {
      console.warn('No auth token available for socket connection');
      return;
    }

    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:8080';

    this.socket = io(SOCKET_URL, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true
    });

    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, try to reconnect
        this.handleReconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.handleReconnect();
    });

    // Ride events
    this.socket.on('ride_status_changed', (data) => {
      console.log('Ride status changed:', data);
      // Update ride status in store
      this.handleRideStatusChange(data);
    });

    this.socket.on('booking_received', (data) => {
      console.log('New booking received:', data);
      // Show notification for new booking
      this.handleNewBooking(data);
    });

    // Chat events
    this.socket.on('new_message', (data) => {
      console.log('New message received:', data);
      this.handleNewMessage(data);
    });

    this.socket.on('user_typing', (data) => {
      console.log('User typing:', data);
      this.handleUserTyping(data);
    });

    // Tracking events
    this.socket.on('driver_location_update', (data) => {
      console.log('Driver location update:', data);
      this.handleLocationUpdate(data);
    });

    this.socket.on('emergency_alert', (data) => {
      console.log('Emergency alert:', data);
      this.handleEmergencyAlert(data);
    });

    // Notification events
    this.socket.on('notification', (data) => {
      console.log('New notification:', data);
      this.handleNotification(data);
    });
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
      
      setTimeout(() => {
        this.connect();
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  private handleRideStatusChange(data: any) {
    // Import stores dynamically to avoid circular dependencies
    import('./store').then(({ useRidesStore, useNotificationsStore }) => {
      const { updateRide } = useRidesStore.getState();
      const { addNotification } = useNotificationsStore.getState();

      updateRide(data.rideId, { status: data.status });
      
      addNotification({
        title: 'Ride Status Update',
        message: data.message || `Ride status changed to ${data.status}`,
        type: 'info',
        read: false
      });
    });
  }

  private handleNewBooking(data: any) {
    import('./store').then(({ useNotificationsStore }) => {
      const { addNotification } = useNotificationsStore.getState();
      
      addNotification({
        title: 'New Booking',
        message: `${data.passenger.name} booked your ride`,
        type: 'success',
        read: false
      });
    });
  }

  private handleNewMessage(data: any) {
    import('./store').then(({ useChatStore, useNotificationsStore }) => {
      const { addMessage } = useChatStore.getState();
      const { addNotification } = useNotificationsStore.getState();

      // Add message to chat store
      addMessage(data.chatId || 'default', {
        id: data.id,
        senderId: data.senderId,
        senderName: data.senderName,
        content: data.content,
        timestamp: new Date(data.timestamp),
        type: data.type || 'text'
      });

      // Show notification if not in active chat
      addNotification({
        title: `New message from ${data.senderName}`,
        message: data.content,
        type: 'info',
        read: false
      });
    });
  }

  private handleUserTyping(data: any) {
    import('./store').then(({ useChatStore }) => {
      const { setTyping } = useChatStore.getState();
      setTyping(data.userId, data.isTyping);
    });
  }

  private handleLocationUpdate(data: any) {
    // Handle real-time location updates for tracking
    console.log('Location update received:', data);
    
    // Dispatch custom event for tracking components
    window.dispatchEvent(new CustomEvent('locationUpdate', { detail: data }));
  }

  private handleEmergencyAlert(data: any) {
    import('./store').then(({ useNotificationsStore }) => {
      const { addNotification } = useNotificationsStore.getState();
      
      addNotification({
        title: 'EMERGENCY ALERT',
        message: `Emergency reported by ${data.userName}: ${data.message}`,
        type: 'error',
        read: false
      });
    });

    // Show browser notification if permission granted
    if (Notification.permission === 'granted') {
      new Notification('EMERGENCY ALERT', {
        body: `Emergency reported by ${data.userName}`,
        icon: '/emergency-icon.png',
        tag: 'emergency'
      });
    }
  }

  private handleNotification(data: any) {
    import('./store').then(({ useNotificationsStore }) => {
      const { addNotification } = useNotificationsStore.getState();
      
      addNotification({
        title: data.title,
        message: data.message,
        type: data.type || 'info',
        read: false
      });
    });
  }

  // Public methods for emitting events
  joinRide(rideId: string) {
    this.socket?.emit('join_ride', rideId);
  }

  leaveRide(rideId: string) {
    this.socket?.emit('leave_ride', rideId);
  }

  updateRideStatus(rideId: string, status: string, message?: string) {
    this.socket?.emit('ride_status_update', { rideId, status, message });
  }

  joinChat(chatId: string) {
    this.socket?.emit('join_chat', chatId);
  }

  sendMessage(chatId: string, message: string, recipientId: string) {
    this.socket?.emit('send_message', { chatId, message, recipientId });
  }

  startTyping(chatId: string, recipientId: string) {
    this.socket?.emit('typing_start', { chatId, recipientId });
  }

  stopTyping(chatId: string, recipientId: string) {
    this.socket?.emit('typing_stop', { chatId, recipientId });
  }

  startTracking(rideId: string) {
    this.socket?.emit('start_tracking', rideId);
  }

  updateLocation(rideId: string, location: { lat: number; lng: number }, estimatedArrival?: Date) {
    this.socket?.emit('location_update', { rideId, location, estimatedArrival });
  }

  sendEmergencyAlert(rideId: string, location: { lat: number; lng: number }, message: string) {
    this.socket?.emit('emergency_alert', { rideId, location, message });
  }

  sendNotification(recipientId: string, title: string, message: string, type: string = 'info', data?: any) {
    this.socket?.emit('send_notification', { recipientId, title, message, type, data });
  }

  markNotificationRead(notificationId: string) {
    this.socket?.emit('mark_notification_read', notificationId);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getSocketId(): string | undefined {
    return this.socket?.id;
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;

// React hook for using socket service
export const useSocket = () => {
  return {
    connect: () => socketService.connect(),
    disconnect: () => socketService.disconnect(),
    isConnected: () => socketService.isConnected(),
    joinRide: (rideId: string) => socketService.joinRide(rideId),
    leaveRide: (rideId: string) => socketService.leaveRide(rideId),
    updateRideStatus: (rideId: string, status: string, message?: string) => 
      socketService.updateRideStatus(rideId, status, message),
    joinChat: (chatId: string) => socketService.joinChat(chatId),
    sendMessage: (chatId: string, message: string, recipientId: string) => 
      socketService.sendMessage(chatId, message, recipientId),
    startTyping: (chatId: string, recipientId: string) => 
      socketService.startTyping(chatId, recipientId),
    stopTyping: (chatId: string, recipientId: string) => 
      socketService.stopTyping(chatId, recipientId),
    startTracking: (rideId: string) => socketService.startTracking(rideId),
    updateLocation: (rideId: string, location: { lat: number; lng: number }, estimatedArrival?: Date) => 
      socketService.updateLocation(rideId, location, estimatedArrival),
    sendEmergencyAlert: (rideId: string, location: { lat: number; lng: number }, message: string) => 
      socketService.sendEmergencyAlert(rideId, location, message),
    sendNotification: (recipientId: string, title: string, message: string, type?: string, data?: any) => 
      socketService.sendNotification(recipientId, title, message, type, data),
    markNotificationRead: (notificationId: string) => 
      socketService.markNotificationRead(notificationId),
  };
};

// Auto-connect when authenticated
// Auto-connect when authenticated (client-side only)
if (typeof window !== 'undefined') {
  queueMicrotask(() => {
    const authStore = useAuthStore.getState();

    // Initial connection if already authenticated
    if (authStore.isAuthenticated) {
      socketService.connect();
    }

    // Subscribe to auth state changes safely
    const unsubscribe = useAuthStore.subscribe(
      (state) => {
        if (state.isAuthenticated && !socketService.isConnected()) {
          socketService.connect();
        } else if (!state.isAuthenticated && socketService.isConnected()) {
          socketService.disconnect();
        }
      }
    );

    // Optional cleanup (if needed in hot reload)
    if (import.meta && import.meta.hot) {
      import.meta.hot.dispose(() => unsubscribe());
    }
  });
}

