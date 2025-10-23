'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Users, 
  Car, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  DollarSign,
  Leaf,
  Globe,
  Shield,
  MessageSquare,
  BarChart3,
  Activity
} from 'lucide-react';

// Mock data for admin dashboard
const adminData = {
  stats: {
    totalUsers: 12543,
    activeRides: 234,
    totalRides: 45678,
    revenue: 234567,
    co2Saved: 12345,
    verificationsPending: 23
  },
  recentActivity: [
    { id: '1', type: 'user_registration', user: 'John Doe', timestamp: new Date(Date.now() - 300000) },
    { id: '2', type: 'ride_completed', user: 'Jane Smith', timestamp: new Date(Date.now() - 600000) },
    { id: '3', type: 'safety_report', user: 'Mike Johnson', timestamp: new Date(Date.now() - 900000) },
    { id: '4', type: 'verification_submitted', user: 'Sarah Wilson', timestamp: new Date(Date.now() - 1200000) }
  ],
  pendingVerifications: [
    { id: '1', user: 'Alice Brown', type: 'driver_license', submittedAt: new Date(Date.now() - 86400000) },
    { id: '2', user: 'Bob Davis', type: 'govt_id', submittedAt: new Date(Date.now() - 172800000) },
    { id: '3', user: 'Carol White', type: 'address_proof', submittedAt: new Date(Date.now() - 259200000) }
  ],
  safetyReports: [
    { id: '1', reporter: 'User123', type: 'speeding', status: 'investigating', priority: 'high' },
    { id: '2', reporter: 'User456', type: 'harassment', status: 'resolved', priority: 'high' },
    { id: '3', reporter: 'User789', type: 'vehicle_condition', status: 'pending', priority: 'medium' }
  ]
};

export default function AdminDashboard() {
  const [selectedTimeframe, setSelectedTimeframe] = useState('7d');

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_registration': return <Users className="h-4 w-4 text-blue-600" />;
      case 'ride_completed': return <Car className="h-4 w-4 text-green-600" />;
      case 'safety_report': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'verification_submitted': return <Shield className="h-4 w-4 text-purple-600" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const getActivityText = (activity: any) => {
    switch (activity.type) {
      case 'user_registration': return `${activity.user} registered as a new user`;
      case 'ride_completed': return `${activity.user} completed a ride`;
      case 'safety_report': return `${activity.user} submitted a safety report`;
      case 'verification_submitted': return `${activity.user} submitted verification documents`;
      default: return 'Unknown activity';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-muted-foreground">EcoRide Platform Management</p>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={selectedTimeframe}
                onChange={(e) => setSelectedTimeframe(e.target.value)}
                className="px-3 py-2 border rounded-md"
              >
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminData.stats.totalUsers.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">+12% from last month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Rides</CardTitle>
              <Car className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminData.stats.activeRides}</div>
              <p className="text-xs text-muted-foreground">Currently in progress</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Rides</CardTitle>
              <BarChart3 className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminData.stats.totalRides.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">+8% from last month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${adminData.stats.revenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">+15% from last month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">CO₂ Saved</CardTitle>
              <Leaf className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminData.stats.co2Saved.toLocaleString()}kg</div>
              <p className="text-xs text-muted-foreground">Environmental impact</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminData.stats.verificationsPending}</div>
              <p className="text-xs text-muted-foreground">Require attention</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>Latest platform activities and events</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {adminData.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    {getActivityIcon(activity.type)}
                    <div className="flex-1">
                      <p className="text-sm">{getActivityText(activity)}</p>
                      <p className="text-xs text-muted-foreground">{formatTimeAgo(activity.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Pending Verifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Pending Verifications
              </CardTitle>
              <CardDescription>User verification requests awaiting review</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {adminData.pendingVerifications.map((verification) => (
                  <div key={verification.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{verification.user[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{verification.user}</p>
                        <p className="text-sm text-muted-foreground">{verification.type}</p>
                        <p className="text-xs text-muted-foreground">
                          Submitted {formatTimeAgo(verification.submittedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <XCircle className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Safety Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Safety Reports
            </CardTitle>
            <CardDescription>Recent safety reports and their resolution status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {adminData.safetyReports.map((report) => (
                <div key={report.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className={`h-4 w-4 ${
                        report.priority === 'high' ? 'text-red-600' : 
                        report.priority === 'medium' ? 'text-orange-600' : 'text-yellow-600'
                      }`} />
                      <Badge variant={
                        report.priority === 'high' ? 'destructive' : 
                        report.priority === 'medium' ? 'default' : 'secondary'
                      }>
                        {report.priority}
                      </Badge>
                    </div>
                    <div>
                      <p className="font-medium capitalize">{report.type.replace('_', ' ')}</p>
                      <p className="text-sm text-muted-foreground">Reported by {report.reporter}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={
                      report.status === 'resolved' ? 'default' :
                      report.status === 'investigating' ? 'secondary' : 'outline'
                    }>
                      {report.status}
                    </Badge>
                    <Button size="sm" variant="outline">
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* System Health */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">System Health</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">API Response Time</span>
                  <Badge variant="default">Good</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Database Performance</span>
                  <Badge variant="default">Excellent</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">WebSocket Connections</span>
                  <Badge variant="secondary">Stable</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Platform Usage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Peak Hours</span>
                  <span className="text-sm font-medium">8-10 AM, 5-7 PM</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Most Popular Routes</span>
                  <span className="text-sm font-medium">Downtown ↔ Airport</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Average Rating</span>
                  <span className="text-sm font-medium">4.7/5.0</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Send Platform Announcement
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Globe className="h-4 w-4 mr-2" />
                  View System Logs
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Generate Reports
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
