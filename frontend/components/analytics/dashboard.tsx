'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Leaf, 
  DollarSign, 
  Car, 
  Users, 
  TrendingUp, 
  TreePine,
  Fuel,
  Globe
} from 'lucide-react';

// Mock data for the dashboard
const analyticsData = {
  monthlyStats: {
    co2Saved: 45.2,
    moneySaved: 234,
    ridesCompleted: 23,
    distanceShared: 456
  },
  yearlyStats: {
    co2Saved: 542.8,
    moneySaved: 2810,
    ridesCompleted: 276,
    distanceShared: 5472
  },
  environmentalImpact: {
    treesEquivalent: 2.1,
    fuelSaved: 18.3,
    carbonFootprintReduction: 15.2
  },
  monthlyTrends: [
    { month: 'Jan', co2: 38.2, money: 195, rides: 18 },
    { month: 'Feb', co2: 42.1, money: 218, rides: 21 },
    { month: 'Mar', co2: 45.2, money: 234, rides: 23 },
  ],
  achievements: [
    { title: 'Eco Warrior', description: 'Saved 500kg CO₂', icon: Leaf, earned: true },
    { title: 'Community Builder', description: 'Completed 100 rides', icon: Users, earned: true },
    { title: 'Green Commuter', description: '30 days streak', icon: Car, earned: false },
  ]
};

export default function AnalyticsDashboard() {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CO₂ Saved</CardTitle>
            <Leaf className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {analyticsData.monthlyStats.co2Saved} kg
            </div>
            <p className="text-xs text-muted-foreground">
              +12% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Money Saved</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              ${analyticsData.monthlyStats.moneySaved}
            </div>
            <p className="text-xs text-muted-foreground">
              +8% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rides Completed</CardTitle>
            <Car className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {analyticsData.monthlyStats.ridesCompleted}
            </div>
            <p className="text-xs text-muted-foreground">
              +3 from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Distance Shared</CardTitle>
            <Globe className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {analyticsData.monthlyStats.distanceShared} km
            </div>
            <p className="text-xs text-muted-foreground">
              +15% from last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Environmental Impact */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-green-600" />
              Environmental Impact
            </CardTitle>
            <CardDescription>Your contribution to a greener planet</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950 rounded-lg">
              <div className="flex items-center gap-3">
                <TreePine className="h-8 w-8 text-green-600" />
                <div>
                  <p className="font-semibold">Trees Equivalent</p>
                  <p className="text-sm text-muted-foreground">CO₂ absorption equivalent</p>
                </div>
              </div>
              <div className="text-2xl font-bold text-green-600">
                {analyticsData.environmentalImpact.treesEquivalent}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <div className="flex items-center gap-3">
                <Fuel className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="font-semibold">Fuel Saved</p>
                  <p className="text-sm text-muted-foreground">Liters not consumed</p>
                </div>
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {analyticsData.environmentalImpact.fuelSaved}L
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-950 rounded-lg">
              <div className="flex items-center gap-3">
                <Globe className="h-8 w-8 text-purple-600" />
                <div>
                  <p className="font-semibold">Carbon Footprint</p>
                  <p className="text-sm text-muted-foreground">Reduction percentage</p>
                </div>
              </div>
              <div className="text-2xl font-bold text-purple-600">
                -{analyticsData.environmentalImpact.carbonFootprintReduction}%
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Monthly Trends
            </CardTitle>
            <CardDescription>Your carpooling activity over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analyticsData.monthlyTrends.map((month, index) => (
                <div key={month.month} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="font-medium">{month.month}</div>
                  <div className="flex gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                      <span>{month.co2}kg CO₂</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-primary rounded-full"></div>
                      <span>${month.money}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                      <span>{month.rides} rides</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Achievements */}
      <Card>
        <CardHeader>
          <CardTitle>Achievements</CardTitle>
          <CardDescription>Unlock badges as you contribute to sustainable transportation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {analyticsData.achievements.map((achievement, index) => (
              <div
                key={index}
                className={`p-4 border rounded-lg transition-all ${
                  achievement.earned 
                    ? 'bg-primary/5 border-primary/20' 
                    : 'bg-muted/50 border-muted opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${
                    achievement.earned ? 'bg-primary/10' : 'bg-muted'
                  }`}>
                    <achievement.icon className={`h-6 w-6 ${
                      achievement.earned ? 'text-primary' : 'text-muted-foreground'
                    }`} />
                  </div>
                  <div>
                    <h4 className="font-semibold">{achievement.title}</h4>
                    <p className="text-sm text-muted-foreground">{achievement.description}</p>
                  </div>
                </div>
                {achievement.earned && (
                  <Badge className="mt-2" variant="secondary">
                    Earned
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Yearly Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Yearly Impact Summary</CardTitle>
          <CardDescription>Your total contribution this year</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 dark:bg-green-950 rounded-lg">
              <div className="text-3xl font-bold text-green-600">
                {analyticsData.yearlyStats.co2Saved}kg
              </div>
              <p className="text-sm text-muted-foreground">CO₂ Saved</p>
            </div>
            <div className="text-center p-4 bg-primary/5 rounded-lg">
              <div className="text-3xl font-bold text-primary">
                ${analyticsData.yearlyStats.moneySaved}
              </div>
              <p className="text-sm text-muted-foreground">Money Saved</p>
            </div>
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <div className="text-3xl font-bold text-blue-600">
                {analyticsData.yearlyStats.ridesCompleted}
              </div>
              <p className="text-sm text-muted-foreground">Rides</p>
            </div>
            <div className="text-center p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
              <div className="text-3xl font-bold text-purple-600">
                {analyticsData.yearlyStats.distanceShared}km
              </div>
              <p className="text-sm text-muted-foreground">Distance</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
