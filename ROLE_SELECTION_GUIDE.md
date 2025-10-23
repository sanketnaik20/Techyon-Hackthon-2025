# 👤 Driver/Passenger Role Selection Guide

## ✅ New Profile Page Created!

I've created a dedicated **Profile Page** at `/profile` where users can:
- Choose to be a **Driver** or **Passenger** (or both!)
- Update their profile information
- Manage their role preferences

## 🎯 How It Works

### **Flow:**
1. **Register/Login** → `/auth`
2. **Choose Role** → `/profile` (automatically redirected)
3. **Start Using App** → `/carpooling`

### **Access Profile Page:**
```
http://localhost:3000/profile
```

## 🚗 Driver vs Passenger

### **Passenger Role:**
- Search for available rides
- Book rides with drivers
- View booking history
- Rate drivers after trips

### **Driver Role:**
- Offer rides to passengers
- Set your own prices
- Manage your vehicle
- Earn money while reducing emissions
- **Requires:** Driver's license number for verification

## 📋 Features on Profile Page

### **1. Role Selection Cards**
- **Passenger Card**: Click to become a passenger (no verification needed)
- **Driver Card**: Enter license number and click to become a driver

### **2. Profile Information**
- Update name
- Update phone number
- Email (read-only)

### **3. Quick Actions**
- Go to Carpooling
- Offer a Ride (drivers only)
- Find a Ride

## 🔄 Updated Flow

### **After Registration:**
```
Register → Profile Page → Choose Role → Carpooling App
```

### **After Login:**
```
Login → Profile Page → (Role already set) → Carpooling App
```

## 🎨 What the Profile Page Looks Like

```
┌─────────────────────────────────────┐
│  Welcome, [User Name]!              │
│  Choose your role                   │
└─────────────────────────────────────┘

┌──────────────┐  ┌──────────────┐
│  PASSENGER   │  │   DRIVER     │
│   [Icon]     │  │   [Icon]     │
│              │  │              │
│ Find & Book  │  │ Offer Rides  │
│   Rides      │  │ & Earn       │
│              │  │              │
│ [Select]     │  │ [License #]  │
│              │  │ [Become]     │
└──────────────┘  └──────────────┘

┌─────────────────────────────────────┐
│  Profile Information                │
│  - Name: [Input]                    │
│  - Email: [Read-only]               │
│  - Phone: [Input]                   │
│  [Update Profile]                   │
└─────────────────────────────────────┘
```

## 🔐 Role Switching

Users can **switch roles anytime** by:
1. Going to `/profile`
2. Clicking on the other role card
3. Confirming the change

**Note:** Becoming a driver requires license verification.

## 🚀 Testing the Flow

1. **Start servers:**
   ```bash
   # Backend
   cd backend && PORT=8080 node server.js
   
   # Frontend
   cd frontend && npm run dev
   ```

2. **Register new user:**
   - Visit: http://localhost:3000/auth
   - Create account
   - You'll be redirected to `/profile`

3. **Choose role:**
   - Click "Passenger" for immediate access
   - OR
   - Enter license number and click "Become a Driver"

4. **Start carpooling:**
   - Click "Go to Carpooling" or "Back to App"
   - Use the app based on your role!

## 📱 Navigation

### **From Anywhere:**
- Direct URL: `http://localhost:3000/profile`

### **Add to Navbar** (optional):
You can add a "Profile" link to your navbar to make it easily accessible.

## ✨ Key Features

✅ Visual role selection with cards
✅ Driver license verification requirement
✅ Profile management
✅ Quick actions for common tasks
✅ Responsive design
✅ Loading states and error handling
✅ Automatic redirect after role selection

## 🎯 Next Steps

The profile page is now integrated! Users will:
1. Register/Login at `/auth`
2. Be redirected to `/profile` to choose their role
3. Then access `/carpooling` to start using the app

Enjoy your new role selection feature! 🚗💚
