'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import AnalyticsDashboard from '@/components/analytics/dashboard';
import SafetyCenter from '@/components/safety/safety-center';
import { 
  Car, 
  MapPin, 
  Clock, 
  Users, 
  Star, 
  Shield, 
  Leaf,
  MessageCircle,
  Phone,
  Navigation,
  Calendar,
  DollarSign,
  Loader2
} from 'lucide-react';
// Assuming these are real API calls (as requested)
import { ridesAPI, bookingsAPI, geocodeAddress } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

// Helper to safely format numbers or return a default string
const safeFixed = (value: number | undefined, decimals: number = 1, fallback: string = '—'): string => {
  // Ensure we check for both undefined/null and NaN
  return (value !== undefined && value !== null && !isNaN(value)) ? value.toFixed(decimals) : fallback;
}

export default function CarpoolingApp() {
  const [activeTab, setActiveTab] = useState('search');
  // Authentication/User data from backend via useAuthStore
  const { user, isAuthenticated } = useAuthStore();
  
  // Search state
  const [searchParams, setSearchParams] = useState({
    from: '',
    to: '',
    date: '',
    time: '',
    passengers: 1
  });
  // Available rides data fetched from backend
  const [availableRides, setAvailableRides] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Offer ride state
  const [offerRideData, setOfferRideData] = useState({
    from: '',
    to: '',
    date: '',
    time: '',
    seats: 3,
    price: '',
    preferences: [] as string[]
  });
  const [isCreatingRide, setIsCreatingRide] = useState(false);
  
  // Bookings state (fetched from backend)
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [myOfferedRides, setMyOfferedRides] = useState<any[]>([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  
  // Fetch user's bookings and offered rides on tab change/mount
  useEffect(() => {
    if (isAuthenticated && activeTab === 'bookings') {
      fetchMyBookings();
      fetchMyOfferedRides();
    }
  }, [isAuthenticated, activeTab]);
  
  const fetchMyBookings = async () => {
    try {
      setIsLoadingBookings(true);
      // Fetches user's bookings from the backend
      const response = await bookingsAPI.getMyBookings();
      setMyBookings(response.bookings || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setIsLoadingBookings(false);
    }
  };
  
  const fetchMyOfferedRides = async () => {
    try {
      // Fetches rides the user has offered from the backend
      const response = await ridesAPI.getMyRides();
      setMyOfferedRides(response.rides || []);
    } catch (error) {
      console.error('Error fetching offered rides:', error);
    }
  };
  
  const handleSearchRides = async () => {
    if (!searchParams.from || !searchParams.to) {
      alert('Please enter both pickup and destination locations');
      return;
    }
    
    try {
      setIsSearching(true);
      // Calls backend API to search for rides
      const response = await ridesAPI.searchRides({
        origin: searchParams.from,
        destination: searchParams.to,
        date: searchParams.date,
        // searchParams.passengers is guaranteed to be a valid number >= 1 due to the input handler
        passengers: searchParams.passengers 
      });
      setAvailableRides(response.rides || []);
    } catch (error) {
      console.error('Error searching rides:', error);
      alert('Failed to search rides. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };
  
  const handleBookRide = async (rideId: string) => {
    if (!isAuthenticated) {
      alert('Please login to book a ride');
      return;
    }
    
    try {
      // Calls backend API to book a ride
      await ridesAPI.bookRide(rideId, { numberOfSeats: searchParams.passengers });
      alert('Ride booked successfully!');
      handleSearchRides(); // Refresh rides
      fetchMyBookings(); // Refresh bookings list
    } catch (error: any) {
      console.error('Error booking ride:', error);
      alert(error.response?.data?.message || 'Failed to book ride');
    }
  };

  const togglePreference = (pref: string) => {
    setOfferRideData(prev => ({
        ...prev,
        preferences: prev.preferences.includes(pref)
            ? prev.preferences.filter(p => p !== pref)
            : [...prev.preferences, pref]
    }));
  };
  
  const handleOfferRide = async () => {
    if (!isAuthenticated) {
      alert('Please login to offer a ride');
      return;
    }
    
    if (!offerRideData.from || !offerRideData.to || !offerRideData.date || !offerRideData.time) {
      alert('Please fill in all required fields');
      return;
    }
    
    try {
      setIsCreatingRide(true);
      
      // Geocode addresses via API
      const originCoords = await geocodeAddress(offerRideData.from);
      const destCoords = await geocodeAddress(offerRideData.to);
      
      const departureDateTime = new Date(`${offerRideData.date}T${offerRideData.time}`);
      
      // Calls backend API to create a ride
      await ridesAPI.createRide({
        origin: { coordinates: [originCoords.lng, originCoords.lat] },
        destination: { coordinates: [destCoords.lng, destCoords.lat] },
        originName: offerRideData.from,
        destinationName: offerRideData.to,
        departureTime: departureDateTime.toISOString(),
        arrivalTime: new Date(departureDateTime.getTime() + 3600000).toISOString(), // +1 hour example
        availableSeats: offerRideData.seats,
        pricePerSeat: parseFloat(offerRideData.price) || 0,
        preferences: offerRideData.preferences // Passes selected preferences to the backend
      });
      
      alert('Ride offered successfully!');
      // Reset form
      setOfferRideData({
        from: '',
        to: '',
        date: '',
        time: '',
        seats: 3,
        price: '',
        preferences: []
      });
      fetchMyOfferedRides(); // Refresh offered rides list
    } catch (error: any) {
      console.error('Error creating ride:', error);
      alert(error.response?.data?.message || 'Failed to create ride');
    } finally {
      setIsCreatingRide(false);
    }
  };

  const getPreferenceVariant = (pref: string) => 
    offerRideData.preferences.includes(pref) ? 'default' : 'outline';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Car className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold">EcoRide</h1>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm">
                <MessageCircle className="h-4 w-4 mr-2" />
                Messages
              </Button>
              <Avatar>
                {/* Using user data from the backend store */}
                {/* <AvatarImage src={user?.avatarUrl || "/placeholder-avatar.jpg"} />  */}
                <AvatarFallback>{user?.name?.charAt(0) || 'U'}</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="search">Find Rides</TabsTrigger>
            <TabsTrigger value="offer">Offer Ride</TabsTrigger>
            <TabsTrigger value="bookings">My Rides</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="safety">Safety</TabsTrigger>
          </TabsList>

          {/* Search Rides Tab */}
          <TabsContent value="search" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Navigation className="h-5 w-5" />
                  Find Your Perfect Ride
                </CardTitle>
                <CardDescription>
                  Search for available rides and connect with fellow commuters
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="from">From</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="from" 
                        placeholder="Enter pickup location" 
                        className="pl-10"
                        value={searchParams.from}
                        onChange={(e) => setSearchParams({...searchParams, from: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="to">To</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="to" 
                        placeholder="Enter destination" 
                        className="pl-10"
                        value={searchParams.to}
                        onChange={(e) => setSearchParams({...searchParams, to: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="date" 
                        type="date" 
                        className="pl-10"
                        value={searchParams.date}
                        onChange={(e) => setSearchParams({...searchParams, date: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="time">Time</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="time" 
                        type="time" 
                        className="pl-10"
                        value={searchParams.time}
                        onChange={(e) => setSearchParams({...searchParams, time: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="passengers">Passengers</Label>
                    <div className="relative">
                      <Users className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="passengers" 
                        type="number" 
                        min="1" 
                        max="4" 
                        className="pl-10"
                        value={searchParams.passengers}
                        onChange={(e) => setSearchParams({...searchParams, passengers: parseInt(e.target.value) || 1})}
                      />
                    </div>
                  </div>
                </div>
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleSearchRides}
                  disabled={isSearching}
                >
                  {isSearching ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Searching...</>
                  ) : (
                    <><Navigation className="mr-2 h-4 w-4" />Search Rides</>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Available Rides (dynamically rendered from API response) */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Available Rides</h3>
              {isSearching ? (
                <Card>
                  <CardContent className="p-6 text-center text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching for rides...
                  </CardContent>
                </Card>
              ) : availableRides.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center text-muted-foreground">
                    No rides found. Try adjusting your search criteria.
                  </CardContent>
                </Card>
              ) : (
                availableRides.map((ride) => (
                <Card key={ride._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={ride.driver?.avatar} />
                          <AvatarFallback>{ride.driver?.name?.charAt(0) || 'D'}</AvatarFallback>
                        </Avatar>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{ride.driver?.name || 'Driver'}</h4>
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="text-sm">{safeFixed(ride.driver?.rating)}</span> 
                            </div>
                            {ride.driver?.isVerified && (
                              <Badge variant="secondary" className="text-xs">
                                <Shield className="h-3 w-3 mr-1" />
                                Verified
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {ride.originName} → {ride.destinationName}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {new Date(ride.departureTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            <div className="flex items-center gap-1">
                              <Users className="h-4 w-4" />
                              {ride.availableSeats} seats left
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Displaying preferences from backend data */}
                            {ride.preferences?.includes('non-smoking') && <Badge variant="outline">Non-smoking</Badge>}
                            {ride.preferences?.includes('music-ok') && <Badge variant="outline">Music OK</Badge>}
                            {ride.preferences?.includes('pet-friendly') && <Badge variant="outline">Pet-friendly</Badge>}
                          </div>
                        </div>
                      </div>
                      <div className="text-right space-y-2">
                        {/* Displaying actual price */}
                        <div className="text-2xl font-bold text-primary">${safeFixed(ride.pricePerSeat, 2, '0.00')}</div>
                        <div className="flex items-center gap-1 text-sm text-green-600">
                          <Leaf className="h-4 w-4" />
                          {/* Displaying actual environmental impact data */}
                          {safeFixed(ride.environmentalImpact?.co2Saved, 1, '0.0')}kg CO₂ saved
                        </div>
                        <Button size="sm" onClick={() => handleBookRide(ride._id)} disabled={ride.availableSeats === 0}>
                          {ride.availableSeats === 0 ? 'Fully Booked' : 'Book Ride'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
              )}
            </div>
          </TabsContent>

          {/* Offer Ride Tab */}
          <TabsContent value="offer" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Car className="h-5 w-5" />
                  Offer a Ride
                </CardTitle>
                <CardDescription>
                  Share your journey and help reduce carbon emissions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="offer-from">From</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="offer-from" 
                        placeholder="Enter pickup location" 
                        className="pl-10"
                        value={offerRideData.from}
                        onChange={(e) => setOfferRideData({...offerRideData, from: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="offer-to">To</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="offer-to" 
                        placeholder="Enter destination" 
                        className="pl-10"
                        value={offerRideData.to}
                        onChange={(e) => setOfferRideData({...offerRideData, to: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="offer-date">Date</Label>
                    <Input 
                      id="offer-date" 
                      type="date"
                      value={offerRideData.date}
                      onChange={(e) => setOfferRideData({...offerRideData, date: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="offer-time">Time</Label>
                    <Input 
                      id="offer-time" 
                      type="time"
                      value={offerRideData.time}
                      onChange={(e) => setOfferRideData({...offerRideData, time: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="offer-seats">Available Seats</Label>
                    <Input 
                      id="offer-seats" 
                      type="number" 
                      min="1" 
                      max="4"
                      value={offerRideData.seats}
                      onChange={(e) => setOfferRideData({...offerRideData, seats: parseInt(e.target.value) || 3})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="offer-price">Price per Seat</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="offer-price" 
                        type="number" 
                        placeholder="0.00" 
                        className="pl-10"
                        value={offerRideData.price}
                        onChange={(e) => setOfferRideData({...offerRideData, price: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Preferences</Label>
                  <div className="flex flex-wrap gap-2">
                    {/* Preferences connected to state and sent to backend on submit */}
                    <Badge 
                      variant={getPreferenceVariant('non-smoking')} 
                      onClick={() => togglePreference('non-smoking')}
                      className="cursor-pointer hover:bg-primary/90 transition-colors"
                    >
                      Non-smoking
                    </Badge>
                    <Badge 
                      variant={getPreferenceVariant('music-ok')} 
                      onClick={() => togglePreference('music-ok')}
                      className="cursor-pointer hover:bg-primary/90 transition-colors"
                    >
                      Music OK
                    </Badge>
                    <Badge 
                      variant={getPreferenceVariant('pet-friendly')} 
                      onClick={() => togglePreference('pet-friendly')}
                      className="cursor-pointer hover:bg-primary/90 transition-colors"
                    >
                      Pet-friendly
                    </Badge>
                    <Badge 
                      variant={getPreferenceVariant('quiet-ride')} 
                      onClick={() => togglePreference('quiet-ride')}
                      className="cursor-pointer hover:bg-primary/90 transition-colors"
                    >
                      Quiet ride
                    </Badge>
                  </div>
                </div>
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleOfferRide}
                  disabled={isCreatingRide}
                >
                  {isCreatingRide ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating...</>
                  ) : (
                    <><Car className="mr-2 h-4 w-4" />Publish Ride</>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* My Rides Tab (dynamically rendered from API response) */}
          <TabsContent value="bookings" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Upcoming Rides (Booked)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoadingBookings ? (
                    <div className="text-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    </div>
                  ) : myBookings.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No upcoming rides booked.
                    </div>
                  ) : (
                    myBookings.map((booking) => (
                      <div key={booking._id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary">Passenger</Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(booking.ride?.departureTime).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{booking.ride?.originName} → {booking.ride?.destinationName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback>{booking.ride?.driver?.name?.charAt(0) || 'D'}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{booking.ride?.driver?.name || 'Driver'}</span>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Phone className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t">
                          <span className="text-sm font-medium">${safeFixed(booking.totalPrice, 2, '0.00')}</span> 
                          <Badge variant={booking.status === 'confirmed' ? 'default' : 'secondary'}>
                            {booking.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Rides You're Offering</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoadingBookings ? (
                    <div className="text-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    </div>
                  ) : myOfferedRides.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No rides offered yet.
                    </div>
                  ) : (
                    myOfferedRides.map((ride) => (
                      <div key={ride._id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge>Driver</Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(ride.departureTime).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{ride.originName} → {ride.destinationName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">
                            {/* Using actual booked seats count */}
                            {ride.bookedSeats || 0}/{ride.availableSeats + (ride.bookedSeats || 0)} seats booked
                          </span>
                          <Button size="sm" variant="outline">
                            View Details
                          </Button>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t">
                          {/* Displaying actual price */}
                          <span className="text-sm font-medium">${safeFixed(ride.pricePerSeat, 2, '0.00')}/seat</span>
                          <Badge variant={ride.status === 'active' ? 'default' : 'secondary'}>
                            {ride.status || 'Active'}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab (unchanged) */}
          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsDashboard />
          </TabsContent>

          {/* Safety Tab (unchanged) */}
          <TabsContent value="safety" className="space-y-6">
            <SafetyCenter />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}