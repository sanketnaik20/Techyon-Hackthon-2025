# 🚀 Quick Start Guide - EcoRide

## Prerequisites
- Node.js installed
- MongoDB running (or MongoDB Atlas connection)
- Two terminal windows

## Step 1: Configure Environment

### Backend (.env file already exists)
Check `/backend/.env` has:
```env
PORT=8080
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

### Frontend (Create .env.local)
```bash
cd frontend
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:8080
```

## Step 2: Start Backend

**Terminal 1:**
```bash
cd backend
npm install  # First time only
PORT=8080 node server.js
```

You should see:
```
✓ MongoDB connected
✓ Server running on port 8080
```

## Step 3: Start Frontend

**Terminal 2:**
```bash
cd frontend
npm install  # First time only
npm run dev
```

You should see:
```
✓ Ready in 1292ms
Local: http://localhost:3000
```

## Step 4: Test the Application

### 1. Open Browser
Visit: **http://localhost:3000/auth**

### 2. Create Account
- Click "Register" tab
- Fill in:
  - Name: Test User
  - Email: test@example.com
  - Password: password123
- Click "Create Account"

### 3. Offer a Ride
- You'll be redirected to `/carpooling`
- Click "Offer Ride" tab
- Fill in:
  - From: San Francisco
  - To: Los Angeles
  - Date: (tomorrow's date)
  - Time: 10:00 AM
  - Seats: 3
  - Price: 25
- Click "Publish Ride"

### 4. Search for Rides
- Open new incognito window (or logout and create another account)
- Go to "Find Rides" tab
- Fill in:
  - From: San Francisco
  - To: Los Angeles
- Click "Search Rides"
- You should see the ride you created!

### 5. Book a Ride
- Click "Book Ride" on any available ride
- Go to "My Rides" tab
- See your booking!

## 🎯 Available Pages

- **Landing**: http://localhost:3000
- **Auth**: http://localhost:3000/auth
- **Carpooling**: http://localhost:3000/carpooling
- **Admin**: http://localhost:3000/admin

## 🔍 Backend API Health Check

Visit: http://localhost:8080

Should return:
```json
{
  "message": "Carpooling App Backend API is running!"
}
```

## 🐛 Common Issues

### Port 3000 already in use
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Port 8080 already in use
```bash
# Kill process on port 8080
lsof -ti:8080 | xargs kill -9
```

### MongoDB connection error
- Check MongoDB is running
- Verify MONGODB_URI in backend/.env
- Try: `mongosh` to test connection

### Cannot find module errors
```bash
# Frontend
cd frontend && npm install

# Backend
cd backend && npm install
```

## 📊 What's Working

✅ User registration and login
✅ JWT authentication
✅ Create rides
✅ Search rides
✅ Book rides
✅ View bookings
✅ Real-time Socket.IO connection
✅ API integration complete

## 🎉 You're All Set!

The application is fully integrated and ready to use. All hardcoded data has been replaced with real backend API calls.

Enjoy testing EcoRide! 🚗💚
