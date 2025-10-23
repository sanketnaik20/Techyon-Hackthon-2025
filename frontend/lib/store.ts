import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types
interface User {
  id: string;
  name: string;
  email: string;
  isDriver: boolean;
  rating?: number;
  totalRides?: number;
  preferences?: {
    smoking: boolean;
    music: boolean;
    pets: boolean;
    conversation: boolean;
  };
}

interface Ride {
  id: string;
  driver: User;
  origin: { lat: number; lng: number; address: string };
  destination: { lat: number; lng: number; address: string };
  departureTime: string;
  availableSeats: number;
  pricePerSeat: number;
  vehicle: {
    make: string;
    model: string;
    color: string;
    licensePlate: string;
  };
  matchScore?: number;
  compatibility?: string;
}

interface Booking {
  id: string;
  ride: Ride;
  numberOfSeats: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  type: 'text' | 'location' | 'system';
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
  read: boolean;
}

// Auth Store
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      updateUser: (updates) => {
        const currentUser = get().user;
        if (currentUser) {
          set({ user: { ...currentUser, ...updates } });
        }
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);

// Rides Store
interface RidesState {
  rides: Ride[];
  searchResults: Ride[];
  myRides: Ride[];
  isLoading: boolean;
  searchFilters: {
    origin: string;
    destination: string;
    date: string;
    passengers: number;
    maxPrice?: number;
    preferences?: string[];
  };
  setRides: (rides: Ride[]) => void;
  setSearchResults: (results: Ride[]) => void;
  setMyRides: (rides: Ride[]) => void;
  setLoading: (loading: boolean) => void;
  updateSearchFilters: (filters: Partial<RidesState['searchFilters']>) => void;
  addRide: (ride: Ride) => void;
  updateRide: (rideId: string, updates: Partial<Ride>) => void;
}

export const useRidesStore = create<RidesState>((set, get) => ({
  rides: [],
  searchResults: [],
  myRides: [],
  isLoading: false,
  searchFilters: {
    origin: '',
    destination: '',
    date: '',
    passengers: 1,
  },
  setRides: (rides) => set({ rides }),
  setSearchResults: (searchResults) => set({ searchResults }),
  setMyRides: (myRides) => set({ myRides }),
  setLoading: (isLoading) => set({ isLoading }),
  updateSearchFilters: (filters) => set((state) => ({
    searchFilters: { ...state.searchFilters, ...filters }
  })),
  addRide: (ride) => set((state) => ({
    rides: [...state.rides, ride],
    myRides: [...state.myRides, ride]
  })),
  updateRide: (rideId, updates) => set((state) => ({
    rides: state.rides.map(ride => 
      ride.id === rideId ? { ...ride, ...updates } : ride
    ),
    myRides: state.myRides.map(ride => 
      ride.id === rideId ? { ...ride, ...updates } : ride
    )
  })),
}));

// Bookings Store
interface BookingsState {
  bookings: Booking[];
  activeBooking: Booking | null;
  isLoading: boolean;
  setBookings: (bookings: Booking[]) => void;
  setActiveBooking: (booking: Booking | null) => void;
  setLoading: (loading: boolean) => void;
  addBooking: (booking: Booking) => void;
  updateBooking: (bookingId: string, updates: Partial<Booking>) => void;
  cancelBooking: (bookingId: string) => void;
}

export const useBookingsStore = create<BookingsState>((set, get) => ({
  bookings: [],
  activeBooking: null,
  isLoading: false,
  setBookings: (bookings) => set({ bookings }),
  setActiveBooking: (activeBooking) => set({ activeBooking }),
  setLoading: (isLoading) => set({ isLoading }),
  addBooking: (booking) => set((state) => ({
    bookings: [...state.bookings, booking]
  })),
  updateBooking: (bookingId, updates) => set((state) => ({
    bookings: state.bookings.map(booking => 
      booking.id === bookingId ? { ...booking, ...updates } : booking
    ),
    activeBooking: state.activeBooking?.id === bookingId 
      ? { ...state.activeBooking, ...updates } 
      : state.activeBooking
  })),
  cancelBooking: (bookingId) => set((state) => ({
    bookings: state.bookings.map(booking => 
      booking.id === bookingId 
        ? { ...booking, status: 'cancelled' as const } 
        : booking
    )
  })),
}));

// Chat Store
interface ChatState {
  conversations: { [key: string]: Message[] };
  activeConversation: string | null;
  isTyping: { [userId: string]: boolean };
  setConversation: (conversationId: string, messages: Message[]) => void;
  addMessage: (conversationId: string, message: Message) => void;
  setActiveConversation: (conversationId: string | null) => void;
  setTyping: (userId: string, isTyping: boolean) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: {},
  activeConversation: null,
  isTyping: {},
  setConversation: (conversationId, messages) => set((state) => ({
    conversations: { ...state.conversations, [conversationId]: messages }
  })),
  addMessage: (conversationId, message) => set((state) => ({
    conversations: {
      ...state.conversations,
      [conversationId]: [...(state.conversations[conversationId] || []), message]
    }
  })),
  setActiveConversation: (activeConversation) => set({ activeConversation }),
  setTyping: (userId, isTyping) => set((state) => ({
    isTyping: { ...state.isTyping, [userId]: isTyping }
  })),
}));

// Notifications Store
interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  removeNotification: (notificationId: string) => void;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  addNotification: (notification) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false,
    };
    set((state) => ({
      notifications: [newNotification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },
  markAsRead: (notificationId) => set((state) => ({
    notifications: state.notifications.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    ),
    unreadCount: Math.max(0, state.unreadCount - 1),
  })),
  markAllAsRead: () => set((state) => ({
    notifications: state.notifications.map(n => ({ ...n, read: true })),
    unreadCount: 0,
  })),
  removeNotification: (notificationId) => set((state) => ({
    notifications: state.notifications.filter(n => n.id !== notificationId),
    unreadCount: state.notifications.find(n => n.id === notificationId && !n.read) 
      ? state.unreadCount - 1 
      : state.unreadCount,
  })),
}));

// Analytics Store
interface AnalyticsState {
  stats: {
    co2Saved: number;
    moneySaved: number;
    ridesCompleted: number;
    distanceShared: number;
  };
  monthlyTrends: Array<{
    month: string;
    co2: number;
    money: number;
    rides: number;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    earned: boolean;
    earnedAt?: Date;
  }>;
  updateStats: (stats: Partial<AnalyticsState['stats']>) => void;
  addAchievement: (achievement: Omit<AnalyticsState['achievements'][0], 'id' | 'earnedAt'>) => void;
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
  stats: {
    co2Saved: 0,
    moneySaved: 0,
    ridesCompleted: 0,
    distanceShared: 0,
  },
  monthlyTrends: [],
  achievements: [],
  updateStats: (newStats) => set((state) => ({
    stats: { ...state.stats, ...newStats }
  })),
  addAchievement: (achievement) => set((state) => ({
    achievements: [...state.achievements, {
      ...achievement,
      id: Date.now().toString(),
      earned: true,
      earnedAt: new Date(),
    }]
  })),
}));

// UI Store
interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  activeTab: string;
  modals: {
    [key: string]: boolean;
  };
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: UIState['theme']) => void;
  setActiveTab: (tab: string) => void;
  openModal: (modalId: string) => void;
  closeModal: (modalId: string) => void;
  toggleModal: (modalId: string) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      sidebarOpen: false,
      theme: 'system',
      activeTab: 'search',
      modals: {},
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setTheme: (theme) => set({ theme }),
      setActiveTab: (activeTab) => set({ activeTab }),
      openModal: (modalId) => set((state) => ({
        modals: { ...state.modals, [modalId]: true }
      })),
      closeModal: (modalId) => set((state) => ({
        modals: { ...state.modals, [modalId]: false }
      })),
      toggleModal: (modalId) => set((state) => ({
        modals: { ...state.modals, [modalId]: !state.modals[modalId] }
      })),
    }),
    {
      name: 'ui-storage',
    }
  )
);

// Location Store
interface LocationState {
  currentLocation: { lat: number; lng: number; address: string } | null;
  isTracking: boolean;
  trackingPermission: 'granted' | 'denied' | 'prompt' | null;
  setCurrentLocation: (location: LocationState['currentLocation']) => void;
  setTracking: (tracking: boolean) => void;
  setTrackingPermission: (permission: LocationState['trackingPermission']) => void;
  requestLocation: () => Promise<void>;
}

export const useLocationStore = create<LocationState>((set, get) => ({
  currentLocation: null,
  isTracking: false,
  trackingPermission: null,
  setCurrentLocation: (currentLocation) => set({ currentLocation }),
  setTracking: (isTracking) => set({ isTracking }),
  setTrackingPermission: (trackingPermission) => set({ trackingPermission }),
  requestLocation: async () => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported');
      return;
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const { latitude, longitude } = position.coords;
      
      // In production, use reverse geocoding API to get address
      const address = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      
      set({
        currentLocation: { lat: latitude, lng: longitude, address },
        trackingPermission: 'granted',
      });
    } catch (error) {
      console.error('Error getting location:', error);
      set({ trackingPermission: 'denied' });
    }
  },
}));
