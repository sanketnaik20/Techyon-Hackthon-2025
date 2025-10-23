'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { 
  Shield, 
  Phone, 
  AlertTriangle, 
  UserPlus, 
  MapPin, 
  Clock,
  FileText,
  CheckCircle,
  XCircle,
  Users,
  Share2
} from 'lucide-react';

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
}

interface SafetyReport {
  id: string;
  type: 'safety_concern' | 'incident' | 'emergency';
  title: string;
  description: string;
  rideId?: string;
  reportedAt: Date;
  status: 'pending' | 'investigating' | 'resolved';
}

export default function SafetyCenter() {
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([
    {
      id: '1',
      name: 'John Doe',
      phone: '+1 (555) 123-4567',
      relationship: 'Spouse',
      isPrimary: true
    },
    {
      id: '2',
      name: 'Jane Smith',
      phone: '+1 (555) 987-6543',
      relationship: 'Friend',
      isPrimary: false
    }
  ]);

  const [safetyReports, setSafetyReports] = useState<SafetyReport[]>([
    {
      id: '1',
      type: 'safety_concern',
      title: 'Driver speeding',
      description: 'Driver was consistently driving above speed limit',
      rideId: 'ride_123',
      reportedAt: new Date(Date.now() - 86400000),
      status: 'investigating'
    }
  ]);

  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relationship: '' });
  const [newReport, setNewReport] = useState({ type: 'safety_concern', title: '', description: '' });
  const [showAddContact, setShowAddContact] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);

  const handleEmergencyActivation = () => {
    setIsEmergencyActive(true);
    
    // In production, this would:
    // 1. Send location to emergency contacts
    // 2. Contact emergency services
    // 3. Notify platform support
    // 4. Start recording audio/video if permitted
    
    console.log('EMERGENCY ACTIVATED - Notifying contacts and authorities');
    
    // Auto-deactivate after 30 seconds for demo
    setTimeout(() => {
      setIsEmergencyActive(false);
    }, 30000);
  };

  const addEmergencyContact = () => {
    if (newContact.name && newContact.phone) {
      const contact: EmergencyContact = {
        id: Date.now().toString(),
        ...newContact,
        isPrimary: emergencyContacts.length === 0
      };
      
      setEmergencyContacts([...emergencyContacts, contact]);
      setNewContact({ name: '', phone: '', relationship: '' });
      setShowAddContact(false);
    }
  };

  const removeContact = (contactId: string) => {
    setEmergencyContacts(emergencyContacts.filter(c => c.id !== contactId));
  };

  const submitSafetyReport = () => {
    if (newReport.title && newReport.description) {
      const report: SafetyReport = {
        id: Date.now().toString(),
        ...newReport,
        type: newReport.type as SafetyReport['type'],
        reportedAt: new Date(),
        status: 'pending'
      };
      
      setSafetyReports([report, ...safetyReports]);
      setNewReport({ type: 'safety_concern', title: '', description: '' });
      setShowReportForm(false);
    }
  };

  const shareRideDetails = () => {
    // In production, this would share current ride details with emergency contacts
    console.log('Sharing ride details with emergency contacts');
  };

  return (
    <div className="space-y-6">
      {/* Emergency SOS */}
      <Card className={`border-2 ${isEmergencyActive ? 'border-red-500 bg-red-50 dark:bg-red-950' : 'border-red-200 dark:border-red-800'}`}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Emergency SOS
          </CardTitle>
          <CardDescription>
            {isEmergencyActive 
              ? 'Emergency activated! Help is on the way.' 
              : 'Press and hold for 3 seconds to activate emergency protocol'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant={isEmergencyActive ? "destructive" : "outline"}
            size="lg"
            className="w-full h-16 text-lg font-bold"
            onClick={handleEmergencyActivation}
            disabled={isEmergencyActive}
          >
            <AlertTriangle className="h-6 w-6 mr-2" />
            {isEmergencyActive ? "EMERGENCY ACTIVE" : "EMERGENCY SOS"}
          </Button>
          
          {isEmergencyActive && (
            <div className="mt-4 p-4 bg-red-100 dark:bg-red-900 rounded-lg">
              <div className="flex items-center gap-2 text-red-800 dark:text-red-200">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Emergency contacts notified</span>
              </div>
              <div className="flex items-center gap-2 text-red-800 dark:text-red-200 mt-1">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Location shared</span>
              </div>
              <div className="flex items-center gap-2 text-red-800 dark:text-red-200 mt-1">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Support team alerted</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Emergency Contacts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Emergency Contacts
              </CardTitle>
              <CardDescription>
                People who will be notified in case of emergency
              </CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowAddContact(true)}
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Add Contact
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {emergencyContacts.map((contact) => (
            <div key={contact.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback>
                    {contact.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium">{contact.name}</h4>
                    {contact.isPrimary && (
                      <Badge variant="secondary" className="text-xs">Primary</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{contact.phone}</p>
                  <p className="text-xs text-muted-foreground">{contact.relationship}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline">
                  <Phone className="h-4 w-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => removeContact(contact.id)}
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          {showAddContact && (
            <div className="p-4 border rounded-lg bg-muted/50">
              <div className="space-y-3">
                <div>
                  <Label htmlFor="contact-name">Name</Label>
                  <Input
                    id="contact-name"
                    value={newContact.name}
                    onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                    placeholder="Contact name"
                  />
                </div>
                <div>
                  <Label htmlFor="contact-phone">Phone</Label>
                  <Input
                    id="contact-phone"
                    value={newContact.phone}
                    onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div>
                  <Label htmlFor="contact-relationship">Relationship</Label>
                  <Input
                    id="contact-relationship"
                    value={newContact.relationship}
                    onChange={(e) => setNewContact({...newContact, relationship: e.target.value})}
                    placeholder="e.g., Spouse, Friend, Family"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={addEmergencyContact}>Add Contact</Button>
                  <Button variant="outline" onClick={() => setShowAddContact(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Safety Features */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Safety Features
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button variant="outline" className="h-auto p-4" onClick={shareRideDetails}>
              <div className="flex flex-col items-center gap-2">
                <Share2 className="h-6 w-6" />
                <div className="text-center">
                  <div className="font-medium">Share Ride Details</div>
                  <div className="text-xs text-muted-foreground">
                    Send current ride info to contacts
                  </div>
                </div>
              </div>
            </Button>

            <Button variant="outline" className="h-auto p-4">
              <div className="flex flex-col items-center gap-2">
                <MapPin className="h-6 w-6" />
                <div className="text-center">
                  <div className="font-medium">Live Location</div>
                  <div className="text-xs text-muted-foreground">
                    Share real-time location
                  </div>
                </div>
              </div>
            </Button>

            <Button variant="outline" className="h-auto p-4">
              <div className="flex flex-col items-center gap-2">
                <Clock className="h-6 w-6" />
                <div className="text-center">
                  <div className="font-medium">Check-in Timer</div>
                  <div className="text-xs text-muted-foreground">
                    Auto-alert if no check-in
                  </div>
                </div>
              </div>
            </Button>

            <Button 
              variant="outline" 
              className="h-auto p-4"
              onClick={() => setShowReportForm(true)}
            >
              <div className="flex flex-col items-center gap-2">
                <FileText className="h-6 w-6" />
                <div className="text-center">
                  <div className="font-medium">Report Issue</div>
                  <div className="text-xs text-muted-foreground">
                    Report safety concerns
                  </div>
                </div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Safety Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Safety Reports
          </CardTitle>
          <CardDescription>
            Your submitted safety reports and their status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {safetyReports.map((report) => (
            <div key={report.id} className="p-4 border rounded-lg">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium">{report.title}</h4>
                    <Badge 
                      variant={
                        report.status === 'resolved' ? 'default' :
                        report.status === 'investigating' ? 'secondary' : 'outline'
                      }
                    >
                      {report.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{report.description}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Reported: {report.reportedAt.toLocaleDateString()}</span>
                    {report.rideId && <span>Ride: {report.rideId}</span>}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {showReportForm && (
            <div className="p-4 border rounded-lg bg-muted/50">
              <div className="space-y-3">
                <div>
                  <Label htmlFor="report-type">Report Type</Label>
                  <select
                    id="report-type"
                    className="w-full p-2 border rounded-md"
                    value={newReport.type}
                    onChange={(e) => setNewReport({...newReport, type: e.target.value})}
                  >
                    <option value="safety_concern">Safety Concern</option>
                    <option value="incident">Incident</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="report-title">Title</Label>
                  <Input
                    id="report-title"
                    value={newReport.title}
                    onChange={(e) => setNewReport({...newReport, title: e.target.value})}
                    placeholder="Brief description of the issue"
                  />
                </div>
                <div>
                  <Label htmlFor="report-description">Description</Label>
                  <Textarea
                    id="report-description"
                    value={newReport.description}
                    onChange={(e) => setNewReport({...newReport, description: e.target.value})}
                    placeholder="Detailed description of what happened"
                    rows={4}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={submitSafetyReport}>Submit Report</Button>
                  <Button variant="outline" onClick={() => setShowReportForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
