'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/store';
import { usersAPI } from '@/lib/api';
import { Car, Users, Shield, Phone, Mail, User, Loader2 } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [isDriver, setIsDriver] = useState(user?.isDriver || false);
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    licenseNumber: '',
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth');
    }
  }, [isAuthenticated, router]);

  const handleUpdateRole = async (driverStatus: boolean) => {
    try {
      setIsLoading(true);
      
      await usersAPI.updateDriverStatus(
        driverStatus, 
        driverStatus ? profileData.licenseNumber : undefined
      );
      
      setIsDriver(driverStatus);
      updateUser({ isDriver: driverStatus });
      
      alert(`Successfully updated! You are now a ${driverStatus ? 'driver' : 'passenger'}.`);
      
      // Redirect to carpooling page
      setTimeout(() => {
        router.push('/carpooling');
      }, 1000);
    } catch (error: any) {
      console.error('Error updating role:', error);
      alert(error.response?.data?.message || 'Failed to update role');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      setIsLoading(true);
      
      await usersAPI.updateProfile({
        name: profileData.name,
        phone: profileData.phone,
      });
      
      updateUser({ 
        name: profileData.name, 
        phone: profileData.phone 
      });
      
      alert('Profile updated successfully!');
    } catch (error: any) {
      console.error('Error updating profile:', error);
      alert(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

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
            <Button variant="outline" onClick={() => router.push('/carpooling')}>
              Back to App
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Welcome Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-6 w-6" />
                Welcome, {user?.name}!
              </CardTitle>
              <CardDescription>
                Choose your role and manage your profile
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Role Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Choose Your Role</CardTitle>
              <CardDescription>
                You can be both a driver and a passenger. Select your primary role to get started.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Passenger Card */}
                <Card 
                  className={`cursor-pointer transition-all hover:shadow-lg ${
                    !isDriver ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => !isLoading && handleUpdateRole(false)}
                >
                  <CardContent className="p-6 text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="p-4 rounded-full bg-blue-100 dark:bg-blue-900">
                        <Users className="h-12 w-12 text-blue-600 dark:text-blue-400" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-2">Passenger</h3>
                      <p className="text-sm text-muted-foreground">
                        Find and book rides with verified drivers
                      </p>
                    </div>
                    {!isDriver && (
                      <Badge variant="default">Current Role</Badge>
                    )}
                    <Button 
                      variant={!isDriver ? "default" : "outline"}
                      className="w-full"
                      disabled={isLoading}
                    >
                      {!isDriver ? 'Selected' : 'Select Passenger'}
                    </Button>
                  </CardContent>
                </Card>

                {/* Driver Card */}
                <Card 
                  className={`cursor-pointer transition-all hover:shadow-lg ${
                    isDriver ? 'ring-2 ring-primary' : ''
                  }`}
                >
                  <CardContent className="p-6 text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="p-4 rounded-full bg-green-100 dark:bg-green-900">
                        <Car className="h-12 w-12 text-green-600 dark:text-green-400" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-2">Driver</h3>
                      <p className="text-sm text-muted-foreground">
                        Offer rides and earn while helping the environment
                      </p>
                    </div>
                    {isDriver && (
                      <Badge variant="default">Current Role</Badge>
                    )}
                    
                    {!isDriver && (
                      <div className="space-y-2">
                        <Label htmlFor="license">Driver's License Number</Label>
                        <Input
                          id="license"
                          placeholder="Enter license number"
                          value={profileData.licenseNumber}
                          onChange={(e) => setProfileData({
                            ...profileData, 
                            licenseNumber: e.target.value
                          })}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    )}
                    
                    <Button 
                      variant={isDriver ? "default" : "outline"}
                      className="w-full"
                      disabled={isLoading || (!isDriver && !profileData.licenseNumber)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUpdateRole(true);
                      }}
                    >
                      {isLoading ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</>
                      ) : (
                        isDriver ? 'Selected' : 'Become a Driver'
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
                <Shield className="h-5 w-5 text-primary" />
                <p className="text-sm text-muted-foreground">
                  Driver verification is required for safety. Your license will be verified within 24 hours.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Profile Information */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your personal details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    placeholder="Your name"
                    className="pl-10"
                    value={profileData.name}
                    onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    className="pl-10"
                    value={profileData.email}
                    disabled
                  />
                </div>
                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 234 567 8900"
                    className="pl-10"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                  />
                </div>
              </div>

              <Button 
                onClick={handleUpdateProfile}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Updating...</>
                ) : (
                  'Update Profile'
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => router.push('/carpooling')}
              >
                <Car className="mr-2 h-4 w-4" />
                Go to Carpooling
              </Button>
              {isDriver && (
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => {
                    router.push('/carpooling');
                    // Set active tab to "offer" - you'll need to implement this
                  }}
                >
                  <Car className="mr-2 h-4 w-4" />
                  Offer a Ride
                </Button>
              )}
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => {
                  router.push('/carpooling');
                  // Set active tab to "search" - you'll need to implement this
                }}
              >
                <Users className="mr-2 h-4 w-4" />
                Find a Ride
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
