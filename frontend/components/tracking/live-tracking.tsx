'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  MapPin, 
  Navigation, 
  Clock, 
  Phone, 
  MessageCircle,
  Car,
  User,
  AlertTriangle,
  CheckCircle,
  Circle
} from 'lucide-react';

interface TrackingData {
  rideId: string;
  status: 'waiting' | 'picked_up' | 'in_transit' | 'completed';
  driver: {
    id: string;
    name: string;
    avatar?: string;
    phone: string;
    vehicle: {
      make: string;
      model: string;
      color: string;
      licensePlate: string;
    };
  };
  currentLocation: {
    lat: number;
    lng: number;
    address: string;
  };
  estimatedArrival: Date;
  route: {
    pickup: { lat: number; lng: number; address: string };
    destination: { lat: number; lng: number; address: string };
    distance: string;
    duration: string;
  };
}

export default function LiveTracking() {
  const [trackingData, setTrackingData] = useState<TrackingData>({
    rideId: 'ride_123',
    status: 'in_transit',
    driver: {
      id: 'driver_1',
      name: 'John Smith',
      phone: '+1 (555) 123-4567',
      vehicle: {
        make: 'Honda',
        model: 'Civic',
        color: 'Blue',
        licensePlate: 'ABC-123'
      }
    },
    currentLocation: {
      lat: 37.7749,
      lng: -122.4194,
      address: '123 Market St, San Francisco, CA'
    },
    estimatedArrival: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes from now
    route: {
      pickup: {
        lat: 37.7849,
        lng: -122.4094,
        address: 'Downtown Station, San Francisco, CA'
      },
      destination: {
        lat: 37.6213,
        lng: -122.3790,
        address: 'San Francisco Airport, CA'
      },
      distance: '18.5 km',
      duration: '25 min'
    }
  });

  const [isEmergency, setIsEmergency] = useState(false);

  useEffect(() => {
    // Simulate real-time location updates
    const interval = setInterval(() => {
      setTrackingData(prev => ({
        ...prev,
        currentLocation: {
          ...prev.currentLocation,
          lat: prev.currentLocation.lat + (Math.random() - 0.5) * 0.001,
          lng: prev.currentLocation.lng + (Math.random() - 0.5) * 0.001,
        },
        estimatedArrival: new Date(prev.estimatedArrival.getTime() - 30000) // Reduce by 30 seconds
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting': return 'bg-yellow-500';
      case 'picked_up': return 'bg-blue-500';
      case 'in_transit': return 'bg-green-500';
      case 'completed': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'waiting': return 'Driver on the way';
      case 'picked_up': return 'Picked up';
      case 'in_transit': return 'In transit';
      case 'completed': return 'Ride completed';
      default: return 'Unknown';
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleEmergency = () => {
    setIsEmergency(true);
    // In real implementation, this would trigger emergency protocols
    console.log('Emergency activated!');
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Live Tracking</CardTitle>
            <Badge variant="secondary" className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${getStatusColor(trackingData.status)}`} />
              {getStatusText(trackingData.status)}
            </Badge>
          </div>
          <CardDescription>Ride ID: {trackingData.rideId}</CardDescription>
        </CardHeader>
      </Card>

      {/* Driver Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your Driver</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={trackingData.driver.avatar} />
                <AvatarFallback>
                  <Car className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div>
                <h4 className="font-semibold">{trackingData.driver.name}</h4>
                <p className="text-sm text-muted-foreground">
                  {trackingData.driver.vehicle.color} {trackingData.driver.vehicle.make} {trackingData.driver.vehicle.model}
                </p>
                <p className="text-sm text-muted-foreground">
                  {trackingData.driver.vehicle.licensePlate}
                </p>
              </div>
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
        </CardContent>
      </Card>

      {/* Current Location */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Navigation className="h-5 w-5" />
            Current Location
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">Driver is currently at:</p>
                <p className="text-sm text-muted-foreground">
                  {trackingData.currentLocation.address}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Estimated arrival:</p>
                <p className="text-sm text-muted-foreground">
                  {formatTime(trackingData.estimatedArrival)}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Route Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Route Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Pickup */}
            <div className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div className="w-px h-8 bg-green-600"></div>
              </div>
              <div>
                <p className="font-medium text-green-600">Pickup Complete</p>
                <p className="text-sm text-muted-foreground">
                  {trackingData.route.pickup.address}
                </p>
              </div>
            </div>

            {/* Current */}
            <div className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <Circle className="h-5 w-5 text-primary fill-primary" />
                <div className="w-px h-8 bg-muted"></div>
              </div>
              <div>
                <p className="font-medium text-primary">In Transit</p>
                <p className="text-sm text-muted-foreground">
                  {trackingData.route.distance} • {trackingData.route.duration} remaining
                </p>
              </div>
            </div>

            {/* Destination */}
            <div className="flex items-start gap-3">
              <Circle className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-muted-foreground">Destination</p>
                <p className="text-sm text-muted-foreground">
                  {trackingData.route.destination.address}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Button */}
      <Card className="border-red-200 dark:border-red-800">
        <CardContent className="pt-6">
          <Button
            variant={isEmergency ? "destructive" : "outline"}
            className="w-full"
            onClick={handleEmergency}
            disabled={isEmergency}
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            {isEmergency ? "Emergency Activated" : "Emergency SOS"}
          </Button>
          {isEmergency && (
            <p className="text-sm text-red-600 mt-2 text-center">
              Emergency services have been notified. Help is on the way.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Map Placeholder */}
      <Card>
        <CardContent className="pt-6">
          <div className="h-48 bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center">
              <MapPin className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Interactive map would be displayed here
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                (Google Maps / Mapbox integration)
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
