# EV Trip Planner - Complete Setup Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Detailed Setup](#detailed-setup)
4. [Configuration](#configuration)
5. [Running the Application](#running-the-application)
6. [Testing](#testing)
7. [Troubleshooting](#troubleshooting)
8. [Architecture Overview](#architecture-overview)

## Prerequisites

### Required Software
- **Node.js**: v14.0.0 or higher ([Download](https://nodejs.org/))
- **MongoDB**: v4.4 or higher ([Download](https://www.mongodb.com/try/download/community))
- **Git**: For version control (optional)

### API Key
- **OpenRouteService API Key**: Free tier available
  1. Visit: https://openrouteservice.org/dev/#/signup
  2. Sign up for a free account
  3. Generate an API key from the dashboard
  4. Note: Free tier allows 2,000 requests/day

## Quick Start

### Option 1: Automated Setup (Recommended)

```bash
# Navigate to project directory
cd ev-trip-planner

# Run the setup script
chmod +x quick-setup.sh
./quick-setup.sh
```

The script will:
- Install all dependencies
- Set up environment variables
- Seed the database
- Start both backend and frontend

### Option 2: Manual Setup

Follow the [Detailed Setup](#detailed-setup) section below.

## Detailed Setup

### Step 1: Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env file with your settings
nano .env  # or use any text editor
```

**Configure .env:**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ev-trip-planner
OPENROUTE_API_KEY=your_actual_api_key_here
NODE_ENV=development
```

**Start MongoDB:**
```bash
# On macOS (using Homebrew)
brew services start mongodb-community

# On Linux (systemd)
sudo systemctl start mongod

# On Windows
net start MongoDB

# Verify MongoDB is running
mongosh  # Should connect successfully
```

**Seed the Database:**
```bash
npm run seed
```

Expected output:
```
Connected to MongoDB
Cleared existing charging stations
✓ Inserted 20 charging stations
```

**Start Backend Server:**
```bash
npm start
```

Expected output:
```
=================================
EV TRIP PLANNER API
=================================
Server running on port 5000
Environment: development
=================================
MongoDB Connected: localhost
```

### Step 2: Frontend Setup

**Open a new terminal** and:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env if needed (default should work)
nano .env
```

**Configure .env:**
```env
REACT_APP_API_URL=http://localhost:5000/api
```

**Start Frontend Development Server:**
```bash
npm start
```

The application will automatically open at `http://localhost:3000`

## Configuration

### Backend Configuration Options

**Database (config/database.js):**
- Modify connection string for remote MongoDB (Atlas)
- Add connection options for authentication

**Routing Service (services/routingService.js):**
- Adjust cache TTL values
- Add custom fallback coordinates
- Configure timeout settings

**Trip Modes (services/modes/):**
- Customize optimization parameters
- Adjust buffer percentages
- Modify scoring algorithms

### Frontend Configuration

**API Service (services/api.js):**
- Change timeout duration
- Add request/response interceptors
- Configure retry logic

**Map Settings (components/MapView.jsx):**
- Change default map center
- Adjust zoom levels
- Customize marker icons

## Running the Application

### Development Mode

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```

### Production Build

**Backend:**
```bash
cd backend
NODE_ENV=production npm start
```

**Frontend:**
```bash
cd frontend
npm run build

# Serve the build
npx serve -s build -p 3000
```

## Testing

### Test Backend API

**Health Check:**
```bash
curl http://localhost:5000/api/health
```

**Test Feasibility Endpoint:**
```bash
curl -X POST http://localhost:5000/api/trip/feasibility \
  -H "Content-Type: application/json" \
  -d '{
    "fromCity": "Bengaluru",
    "toCity": "Chennai",
    "batteryPercentage": 65,
    "vehicleEfficiency": 6
  }'
```

**Get All Stations:**
```bash
curl http://localhost:5000/api/trip/stations
```

### Test Frontend

1. Open browser to `http://localhost:3000`
2. Fill in trip details:
   - From: Bengaluru
   - To: Chennai
   - Battery: 65%
   - Efficiency: 6 km/kWh
3. Select a trip mode
4. Click "Next"
5. Verify feasibility check
6. View map with route
7. Confirm and dispatch

## Troubleshooting

### Common Issues

#### 1. MongoDB Connection Failed

**Error:** `MongooseServerSelectionError: connect ECONNREFUSED`

**Solutions:**
```bash
# Check if MongoDB is running
mongosh

# Start MongoDB if not running
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
net start MongoDB

# Check MongoDB status
# macOS
brew services list | grep mongodb

# Linux
sudo systemctl status mongod
```

#### 2. Port Already in Use

**Error:** `EADDRINUSE: address already in use :::5000`

**Solutions:**
```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>

# Or use different port in .env
PORT=5001
```

#### 3. OpenRouteService API Errors

**Error:** `401 Unauthorized` or `403 Forbidden`

**Solutions:**
- Verify API key is correct in `.env`
- Check API key hasn't expired
- Verify API quota hasn't been exceeded
- Wait a few seconds and retry

**Fallback:**
The routing service includes fallback coordinates for major Indian cities and uses Haversine distance calculation when API is unavailable.

#### 4. Missing Dependencies

**Error:** `Cannot find module 'xyz'`

**Solutions:**
```bash
# Backend
cd backend
rm -rf node_modules package-lock.json
npm install

# Frontend
cd frontend
rm -rf node_modules package-lock.json
npm install
```

#### 5. CORS Errors

**Error:** `Access-Control-Allow-Origin`

**Solutions:**
- Verify backend is running on port 5000
- Check REACT_APP_API_URL in frontend .env
- Ensure cors middleware is enabled in server.js

#### 6. Map Not Loading

**Issue:** Blank map or tiles not showing

**Solutions:**
- Check internet connection (needs OpenStreetMap tiles)
- Clear browser cache
- Verify Leaflet CSS is loaded
- Check browser console for errors

### Debug Mode

**Enable Verbose Logging:**

Backend:
```javascript
// In server.js, add:
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});
```

Frontend:
```javascript
// In api.js, already has logging enabled
// Check browser console for API calls
```

### Performance Issues

**Slow Route Calculation:**
- Check OpenRouteService API response times
- Verify network connection
- Consider caching results
- Use fallback estimation for testing

**Map Performance:**
- Reduce number of markers displayed
- Simplify polyline geometry
- Use marker clustering for many stations

## Architecture Overview

### Backend Architecture

```
backend/
├── config/          # Database configuration
├── models/          # MongoDB schemas
├── services/        # Business logic
│   ├── modes/      # Trip optimization strategies
│   ├── feasibilityAnalyzer.js
│   └── routingService.js
├── routes/          # API endpoints
├── data/            # Seed data
└── server.js        # Entry point
```

**Key Concepts:**
1. **Feasibility Analyzer**: Independent module that validates trips
2. **Strategy Pattern**: Each trip mode is a separate strategy
3. **Routing Service**: Abstracts external API calls
4. **Caching**: Reduces API calls and improves performance

### Frontend Architecture

```
frontend/src/
├── components/      # React components
│   ├── HomePage.jsx
│   ├── FeasibilityCheck.jsx
│   ├── MapView.jsx
│   ├── ConfirmDispatch.jsx
│   └── TripModeSelector.jsx
├── services/        # API integration
└── App.jsx          # Main router
```

**Flow:**
1. **Home** → User enters trip details
2. **Feasibility** → Backend checks if trip is possible
3. **Map** → Shows optimized route with stations
4. **Confirm** → Final confirmation and dispatch

### Data Flow

```
User Input → HomePage → SessionStorage → FeasibilityCheck
                                            ↓
                                     Backend API
                                            ↓
                                    Feasibility Analyzer
                                            ↓
                                     Trip Mode Strategy
                                            ↓
                                     Optimized Route
                                            ↓
                                       MapView → ConfirmDispatch
```

## API Documentation

### Endpoints

#### POST /api/trip/feasibility
Check if trip is feasible

**Request:**
```json
{
  "fromCity": "Bengaluru",
  "toCity": "Chennai",
  "batteryPercentage": 65,
  "vehicleEfficiency": 6,
  "batteryCapacityKWh": 60
}
```

**Response:**
```json
{
  "success": true,
  "feasibility": {
    "feasible": true,
    "reason": "charging_available",
    "distance": 347.5,
    "chargingRequired": true,
    "chargeNeededAt": 180.2
  }
}
```

#### POST /api/trip/fastest
Get fastest route optimization

**Request:** Same as feasibility

**Response:**
```json
{
  "success": true,
  "trip": {
    "mode": "fastest",
    "totalDistance": 347.5,
    "totalTime": 290,
    "chargingStops": [...]
  }
}
```

### Mode-Specific Endpoints

- `/api/trip/fastest` - Time-optimized route
- `/api/trip/safety` - Reliability-focused route
- `/api/trip/eco` - Energy-efficient route
- `/api/trip/emergency` - Nearest charging station
- `/api/trip/infrastructure` - Network load-balanced route

## Adding New Features

### Add a New Trip Mode

1. Create mode file:
```bash
touch backend/services/modes/NewMode.js
```

2. Implement the strategy:
```javascript
class NewMode {
  async optimize(tripData, feasibility, stations, baseRoute) {
    // Your optimization logic
    return optimizedRoute;
  }
}
module.exports = new NewMode();
```

3. Add route:
```javascript
// In tripRoutes.js
const NewMode = require('../services/modes/NewMode');

router.post('/newmode', async (req, res) => {
  const result = await optimizeTrip(req.body, NewMode);
  res.json({ success: true, ...result });
});
```

4. Add to frontend:
```javascript
// In TripModeSelector.jsx
{
  id: 'newmode',
  name: 'New Mode',
  icon: '🆕',
  description: 'Your description'
}
```

## Deployment

### Production Deployment

**Backend (Node.js hosting):**
- Heroku, AWS EC2, DigitalOcean, Railway
- Use MongoDB Atlas for database
- Set environment variables
- Enable HTTPS

**Frontend (Static hosting):**
- Netlify, Vercel, AWS S3 + CloudFront
- Build: `npm run build`
- Deploy `build/` directory
- Configure environment variables

## Support

For issues or questions:
1. Check this guide thoroughly
2. Review console logs (browser & terminal)
3. Verify all prerequisites are installed
4. Test with sample data provided

## License

Academic use only.
