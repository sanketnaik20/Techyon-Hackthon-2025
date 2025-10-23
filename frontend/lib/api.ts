import axios, { AxiosInstance, AxiosResponse } from 'axios';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('auth-token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Types
interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

interface RideSearchParams {
  origin: string;
  destination: string;
  date?: string;
  passengers?: number;
  maxDistance?: number;
  sortBy?: 'relevance' | 'price' | 'time' | 'rating';
  preferences?: Record<string, any>;
}

interface CreateRideData {
  origin: { coordinates: [number, number] };
  destination: { coordinates: [number, number] };
  originName: string;
  destinationName: string;
  departureTime: string;
  arrivalTime: string;
  availableSeats: number;
  pricePerSeat: number;
  vehicleId?: string;
  preferences?: string[];
}

interface BookRideData {
  numberOfSeats: number;
}

interface VehicleData {
  make: string;
  model: string;
  year: number;
  color: string;
  licensePlate: string;
  capacity: number;
}

// Auth API
export const authAPI = {
  login: async (credentials: LoginCredentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  register: async (userData: RegisterData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, password: string) => {
    const response = await api.post('/auth/reset-password', { token, password });
    return response.data;
  },
};

// Users API
export const usersAPI = {
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  updateProfile: async (userData: Partial<RegisterData>) => {
    const response = await api.put('/users/profile', userData);
    return response.data;
  },

  updateDriverStatus: async (isDriver: boolean, licenseNumber?: string) => {
    const response = await api.put('/users/driver-status', { isDriver, licenseNumber });
    return response.data;
  },

  updatePreferences: async (preferences: Record<string, any>) => {
    const response = await api.put('/users/preferences', { preferences });
    return response.data;
  },

  getUserById: async (userId: string) => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },
};

// Rides API
export const ridesAPI = {
  searchRides: async (params: RideSearchParams) => {
    const response = await api.get('/rides', { params });
    return response.data;
  },

  createRide: async (rideData: CreateRideData) => {
    const response = await api.post('/rides', rideData);
    return response.data;
  },

  getRideById: async (rideId: string) => {
    const response = await api.get(`/rides/${rideId}`);
    return response.data;
  },

  updateRide: async (rideId: string, updates: Partial<CreateRideData>) => {
    const response = await api.put(`/rides/${rideId}`, updates);
    return response.data;
  },

  cancelRide: async (rideId: string) => {
    const response = await api.put(`/rides/${rideId}/cancel`);
    return response.data;
  },

  getMyRides: async () => {
    const response = await api.get('/rides/my-rides');
    return response.data;
  },

  getMyBookedRides: async () => {
    const response = await api.get('/rides/my-booked-rides');
    return response.data;
  },

  bookRide: async (rideId: string, bookingData: BookRideData) => {
    const response = await api.post(`/rides/${rideId}/book`, bookingData);
    return response.data;
  },

  getRideBookings: async (rideId: string) => {
    const response = await api.get(`/rides/${rideId}/bookings`);
    return response.data;
  },
};

// Bookings API
export const bookingsAPI = {
  getMyBookings: async () => {
    const response = await api.get('/bookings');
    return response.data;
  },

  getBookingById: async (bookingId: string) => {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  },

  updateBookingStatus: async (bookingId: string, status: string) => {
    const response = await api.put(`/bookings/${bookingId}/status`, { status });
    return response.data;
  },

  updatePaymentStatus: async (bookingId: string, paymentStatus: string, paymentId?: string) => {
    const response = await api.put(`/bookings/${bookingId}/payment`, { paymentStatus, paymentId });
    return response.data;
  },

  getAllBookings: async (params?: { page?: number; limit?: number; status?: string; userId?: string }) => {
    const response = await api.get('/bookings/admin', { params });
    return response.data;
  },
};

// Vehicles API
export const vehiclesAPI = {
  getMyVehicles: async () => {
    const response = await api.get('/vehicles');
    return response.data;
  },

  createVehicle: async (vehicleData: VehicleData) => {
    const response = await api.post('/vehicles', vehicleData);
    return response.data;
  },

  updateVehicle: async (vehicleId: string, updates: Partial<VehicleData>) => {
    const response = await api.put(`/vehicles/${vehicleId}`, updates);
    return response.data;
  },

  deleteVehicle: async (vehicleId: string) => {
    const response = await api.delete(`/vehicles/${vehicleId}`);
    return response.data;
  },

  getVehicleById: async (vehicleId: string) => {
    const response = await api.get(`/vehicles/${vehicleId}`);
    return response.data;
  },
};

// Matching API
export const matchingAPI = {
  findMatchingRides: async (params: RideSearchParams) => {
    const response = await api.get('/matching/rides', { params });
    return response.data;
  },

  getPersonalizedRecommendations: async () => {
    const response = await api.get('/matching/recommendations');
    return response.data;
  },

  optimizeRoute: async (waypoints: Array<{ lat: number; lng: number; address: string }>) => {
    const response = await api.post('/matching/optimize-route', { waypoints });
    return response.data;
  },
};

// Trust API
export const trustAPI = {
  submitVerification: async (verificationData: {
    documentType: string;
    documentFront: string;
    documentBack?: string;
  }) => {
    const response = await api.post('/trust/verify', verificationData);
    return response.data;
  },

  getVerificationStatus: async () => {
    const response = await api.get('/trust/verify');
    return response.data;
  },

  getVerificationRequests: async (params?: { status?: string; page?: number; limit?: number }) => {
    const response = await api.get('/trust/verifications', { params });
    return response.data;
  },

  verifyUser: async (verificationId: string) => {
    const response = await api.put(`/trust/verifications/${verificationId}/verify`);
    return response.data;
  },

  rejectVerification: async (verificationId: string, reason: string) => {
    const response = await api.put(`/trust/verifications/${verificationId}/reject`, { reason });
    return response.data;
  },

  getUserRating: async (userId: string) => {
    const response = await api.get(`/trust/rating/${userId}`);
    return response.data;
  },

  getRideTrustScores: async (rideId: string) => {
    const response = await api.get(`/trust/ride/${rideId}`);
    return response.data;
  },
};

// Tracking API
export const trackingAPI = {
  startTracking: async (rideId: string) => {
    const response = await api.post('/tracking/start', { rideId });
    return response.data;
  },

  updateLocation: async (rideId: string, location: { lat: number; lng: number }) => {
    const response = await api.post('/tracking/location', { rideId, location });
    return response.data;
  },

  getRideTracking: async (rideId: string) => {
    const response = await api.get(`/tracking/ride/${rideId}`);
    return response.data;
  },

  stopTracking: async (rideId: string) => {
    const response = await api.post('/tracking/stop', { rideId });
    return response.data;
  },
};

// Wallet API
export const walletAPI = {
  getWallet: async () => {
    const response = await api.get('/wallet');
    return response.data;
  },

  addFunds: async (amount: number, paymentMethod: string) => {
    const response = await api.post('/wallet/add-funds', { amount, paymentMethod });
    return response.data;
  },

  getTransactions: async (params?: { page?: number; limit?: number; type?: string }) => {
    const response = await api.get('/wallet/transactions', { params });
    return response.data;
  },

  processPayment: async (bookingId: string, amount: number) => {
    const response = await api.post('/wallet/pay', { bookingId, amount });
    return response.data;
  },
};

// Analytics API
export const analyticsAPI = {
  getUserStats: async () => {
    const response = await api.get('/analytics/user-stats');
    return response.data;
  },

  getEnvironmentalImpact: async () => {
    const response = await api.get('/analytics/environmental-impact');
    return response.data;
  },

  getSystemStats: async () => {
    const response = await api.get('/analytics/system-stats');
    return response.data;
  },
};

// Utility functions
export const uploadFile = async (file: File, type: 'avatar' | 'document' | 'vehicle') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const geocodeAddress = async (address: string) => {
  // In production, use Google Maps Geocoding API or similar
  // For now, return mock coordinates
  return {
    lat: 37.7749 + (Math.random() - 0.5) * 0.1,
    lng: -122.4194 + (Math.random() - 0.5) * 0.1,
    address: address,
  };
};

export const reverseGeocode = async (lat: number, lng: number) => {
  // In production, use Google Maps Reverse Geocoding API
  // For now, return mock address
  return {
    address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    city: 'San Francisco',
    state: 'CA',
    country: 'USA',
  };
};

export default api;
