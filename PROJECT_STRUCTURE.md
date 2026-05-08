# EV Trip Planner - Complete Project Structure

## 📁 Directory Tree

```
ev-trip-planner/
│
├── README.md                          # Project overview and quick start
├── SETUP_GUIDE.md                     # Detailed setup instructions
├── PROJECT_STRUCTURE.md               # This file
├── quick-setup.sh                     # Automated setup script
│
├── backend/                           # Node.js/Express backend
│   ├── package.json                   # Backend dependencies
│   ├── .env.example                   # Environment variables template
│   ├── server.js                      # Main Express server
│   │
│   ├── config/                        # Configuration files
│   │   └── database.js                # MongoDB connection setup
│   │
│   ├── models/                        # Mongoose data models
│   │   ├── ChargingStation.js         # Charging station schema
│   │   └── Trip.js                    # Trip history schema
│   │
│   ├── services/                      # Business logic layer
│   │   ├── feasibilityAnalyzer.js     # Core trip feasibility logic
│   │   ├── routingService.js          # OpenRouteService integration
│   │   │
│   │   └── modes/                     # Trip optimization strategies
│   │       ├── FastestMode.js         # Time-optimized routing
│   │       ├── SafetyMode.js          # Reliability-focused routing
│   │       ├── EcoMode.js             # Energy-efficient routing
│   │       ├── EmergencyMode.js       # Nearest station routing
│   │       └── InfrastructureMode.js  # Network load balancing
│   │
│   ├── routes/                        # API route definitions
│   │   └── tripRoutes.js              # All trip-related endpoints
│   │
│   ├── data/                          # Seed and static data
│   │   └── chargingStations.json      # Initial station data
│   │
│   └── scripts/                       # Utility scripts
│       └── seedStations.js            # Database seeding script
│
└── frontend/                          # React frontend
    ├── package.json                   # Frontend dependencies
    ├── .env.example                   # Environment variables template
    │
    ├── public/                        # Static assets
    │   └── index.html                 # HTML template
    │
    └── src/                           # React source code
        ├── index.js                   # React entry point
        ├── App.jsx                    # Main app component with routing
        ├── App.css                    # Global styles
        │
        ├── components/                # React components
        │   ├── HomePage.jsx           # Trip planning form
        │   ├── HomePage.css           # Home page styles
        │   │
        │   ├── TripModeSelector.jsx   # Trip mode selector widget
        │   ├── TripModeSelector.css   # Mode selector styles
        │   │
        │   ├── FeasibilityCheck.jsx   # Trip feasibility display
        │   ├── FeasibilityCheck.css   # Feasibility styles
        │   │
        │   ├── MapView.jsx            # Interactive map with route
        │   ├── MapView.css            # Map view styles
        │   │
        │   ├── ConfirmDispatch.jsx    # Final confirmation page
        │   └── ConfirmDispatch.css    # Confirmation styles
        │
        └── services/                  # Frontend services
            └── api.js                 # Backend API client
```

## 📋 File Descriptions

### Root Level

| File | Purpose |
|------|---------|
| README.md | Project overview, features, tech stack |
| SETUP_GUIDE.md | Comprehensive setup and troubleshooting |
| PROJECT_STRUCTURE.md | This file - complete architecture guide |
| quick-setup.sh | Automated installation script |

### Backend Files

#### Configuration & Entry Point

| File | Purpose | Key Features |
|------|---------|--------------|
| server.js | Express server entry point | CORS, middleware, error handling |
| config/database.js | MongoDB connection | Connection pooling, error handling |
| .env.example | Environment variables template | PORT, MongoDB URI, API keys |

#### Data Models

| File | Schema Fields | Indexes |
|------|---------------|---------|
| models/ChargingStation.js | name, lat/lng, chargerType, powerKW, availability, reliability | 2dsphere for geospatial queries |
| models/Trip.js | from/to cities, battery, efficiency, mode, route, charging stops | timestamps |

#### Core Services

| File | Responsibility | Exported Methods |
|------|----------------|------------------|
| services/feasibilityAnalyzer.js | Independent trip validation | analyze(), validateTripData(), calculateChargingTime() |
| services/routingService.js | External API integration | geocode(), calculateRoute(), haversineDistance() |

#### Trip Mode Strategies

Each mode implements the Strategy Pattern with an `optimize()` method:

| File | Objective | Key Strategy |
|------|-----------|--------------|
| FastestMode.js | Minimize time | DC fast chargers, minimal charging |
| SafetyMode.js | Maximize reliability | Battery buffer, high-reliability stations |
| EcoMode.js | Minimize energy | Moderate speeds, efficient charging |
| EmergencyMode.js | Reach station ASAP | Nearest available station |
| InfrastructureMode.js | Balance network load | Predict congestion, prefer underutilized |

#### API Routes

| File | Endpoints | Methods |
|------|-----------|---------|
| routes/tripRoutes.js | /feasibility, /fastest, /safety, /eco, /emergency, /infrastructure, /stations | POST, GET |

### Frontend Files

#### Core React Files

| File | Purpose | Key Features |
|------|---------|--------------|
| index.js | React entry point | Renders App into DOM |
| App.jsx | Main routing component | React Router setup, route definitions |
| App.css | Global styles | CSS resets, utility classes, animations |

#### Page Components

| Component | Route | Purpose | State Management |
|-----------|-------|---------|------------------|
| HomePage | / | Trip planning form | Local state, sessionStorage |
| FeasibilityCheck | /feasibility | Display feasibility results | API call, loading states |
| MapView | /map | Interactive map with route | Leaflet integration, route display |
| ConfirmDispatch | /confirm | Final confirmation | Success animation, trip code |

#### Widget Components

| Component | Used In | Purpose |
|-----------|---------|---------|
| TripModeSelector | HomePage | Selectable trip mode options |

#### Services

| File | Purpose | Key Functions |
|------|---------|---------------|
| services/api.js | Backend communication | Axios instance, API methods, interceptors |

## 🔄 Data Flow

### 1. Trip Planning Flow

```
User → HomePage (Input) → SessionStorage
                                ↓
                         API: /feasibility
                                ↓
                      FeasibilityCheck (Display)
                                ↓
                         API: /fastest (or other mode)
                                ↓
                      MapView (Route Display)
                                ↓
                         ConfirmDispatch
```

### 2. Backend Processing Flow

```
API Request → Express Router → Route Handler
                                      ↓
                              Feasibility Analyzer
                                      ↓
                              Routing Service (OpenRouteService)
                                      ↓
                              Mode Strategy (optimize)
                                      ↓
                              Database (save trip)
                                      ↓
                              Response to Frontend
```

### 3. Mode Strategy Flow

```
Trip Data → Base Route Calculation
                ↓
         Feasibility Check
                ↓
         Find Charging Stations
                ↓
         Mode-Specific Optimization
         ├─ Fastest: Min time
         ├─ Safety: Max reliability
         ├─ Eco: Min energy
         ├─ Emergency: Nearest station
         └─ Infrastructure: Balance load
                ↓
         Calculate Optimized Route
                ↓
         Return Result
```

## 🏗️ Architecture Principles

### 1. Separation of Concerns

- **Presentation Layer** (React Components): UI only
- **Service Layer** (API calls): Backend communication
- **Business Logic** (Backend Services): Trip optimization
- **Data Layer** (MongoDB Models): Data persistence

### 2. Strategy Pattern

Each trip mode is an independent strategy:
```javascript
class ModeStrategy {
  async optimize(tripData, feasibility, stations, baseRoute) {
    // Mode-specific logic
    return optimizedRoute;
  }
}
```

Benefits:
- Easy to add new modes
- Each mode is testable independently
- No modification to existing code (Open/Closed Principle)

### 3. Independent Feasibility Analyzer

The feasibility analyzer:
- Runs BEFORE any mode optimization
- Is reusable across all modes
- Has no dependencies on specific modes
- Provides consistent validation

### 4. Modular Frontend

Components are:
- Self-contained with their styles
- Communicate via props and session storage
- Can be tested independently
- Reusable across different contexts

## 📊 Database Schema

### ChargingStation Collection

```javascript
{
  _id: ObjectId,
  name: String,
  latitude: Number,
  longitude: Number,
  location: {
    type: "Point",
    coordinates: [longitude, latitude]
  },
  chargerType: "AC" | "DC Fast" | "DC Ultra Fast" | "Tesla Supercharger",
  powerKW: Number,
  availability: "Available" | "Occupied" | "Out of Service",
  reliability: Number (0-100),
  city: String,
  state: String,
  pricePerKWh: Number,
  amenities: [String],
  operatingHours: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Trip Collection

```javascript
{
  _id: ObjectId,
  fromCity: String,
  toCity: String,
  batteryPercentage: Number,
  vehicleEfficiency: Number,
  batteryCapacityKWh: Number,
  mode: "fastest" | "safety" | "eco" | "emergency" | "infrastructure",
  feasible: Boolean,
  totalDistance: Number,
  totalTime: Number,
  energyConsumed: Number,
  chargingStops: [{
    stationId: ObjectId,
    stationName: String,
    latitude: Number,
    longitude: Number,
    distanceFromStart: Number,
    chargingTime: Number,
    energyToCharge: Number
  }],
  route: Object,
  riskLevel: "low" | "medium" | "high",
  createdAt: Date,
  updatedAt: Date
}
```

## 🔌 API Endpoints

### Trip Management

| Endpoint | Method | Purpose | Request Body |
|----------|--------|---------|--------------|
| /api/health | GET | Health check | None |
| /api/trip/feasibility | POST | Check trip feasibility | Trip parameters |
| /api/trip/fastest | POST | Get fastest route | Trip parameters |
| /api/trip/safety | POST | Get safest route | Trip parameters |
| /api/trip/eco | POST | Get eco route | Trip parameters |
| /api/trip/emergency | POST | Get emergency route | Trip parameters |
| /api/trip/infrastructure | POST | Get infrastructure-aware route | Trip parameters |
| /api/trip/stations | GET | Get all stations | None |
| /api/trip/stations/near | GET | Get nearby stations | Query params: lat, lng, maxDistance |

### Request/Response Format

**Request Example:**
```json
{
  "fromCity": "Bengaluru",
  "toCity": "Chennai",
  "batteryPercentage": 65,
  "vehicleEfficiency": 6,
  "batteryCapacityKWh": 60
}
```

**Response Example:**
```json
{
  "success": true,
  "trip": {
    "mode": "fastest",
    "totalDistance": 347.5,
    "totalTime": 290,
    "drivingTime": 270,
    "chargingTime": 20,
    "waitingTime": 5,
    "chargingStops": [...],
    "energyConsumed": 57.9,
    "riskLevel": "low",
    "reason": "Optimized for speed with 1 fast charging stop(s)"
  },
  "startCoords": { "latitude": 12.9716, "longitude": 77.5946 },
  "endCoords": { "latitude": 13.0827, "longitude": 80.2707 }
}
```

## 🎨 UI Component Tree

```
App
├── HomePage
│   ├── Header
│   ├── TripModeSelector
│   └── TripForm
│
├── FeasibilityCheck
│   ├── Header
│   ├── TripSummary
│   └── ResultCard
│       ├── SuccessResult
│       └── FailureResult
│
├── MapView
│   ├── Header
│   ├── RouteSidebar
│   │   ├── ModeTabs
│   │   ├── RouteDetails
│   │   └── ChargingStops
│   └── LeafletMap
│       ├── Markers (Start, End, Charging)
│       └── Polyline (Route)
│
└── ConfirmDispatch
    ├── Header
    ├── ConfirmCard
    │   ├── TripSummary
    │   └── ActionButtons
    └── SuccessAnimation
```

## 🧪 Testing Strategy

### Backend Testing

```bash
# Test feasibility endpoint
curl -X POST http://localhost:5000/api/trip/feasibility \
  -H "Content-Type: application/json" \
  -d '{"fromCity":"Bengaluru","toCity":"Chennai","batteryPercentage":65,"vehicleEfficiency":6}'

# Test fastest mode
curl -X POST http://localhost:5000/api/trip/fastest \
  -H "Content-Type: application/json" \
  -d '{"fromCity":"Bengaluru","toCity":"Chennai","batteryPercentage":65,"vehicleEfficiency":6}'

# Get stations
curl http://localhost:5000/api/trip/stations
```

### Frontend Testing

1. **Happy Path Test:**
   - Enter: Bengaluru → Chennai, 65% battery, 6 km/kWh
   - Select: Fastest mode
   - Verify: Feasible, charging at ~180km
   - Check: Map displays route with charging stop

2. **Infeasible Trip Test:**
   - Enter: Bengaluru → Mumbai, 20% battery, 4 km/kWh
   - Verify: Trip not feasible message
   - Check: Suggestions displayed

3. **Mode Comparison:**
   - Complete feasible trip
   - Switch between Fastest, Safety, Eco tabs
   - Verify: Different routes and times

## 🚀 Deployment Considerations

### Backend Deployment

**Environment Variables:**
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/ev-trip-planner
OPENROUTE_API_KEY=your_production_key
```

**Recommended Platforms:**
- Heroku (easy)
- AWS EC2 (scalable)
- DigitalOcean (affordable)
- Railway (modern)

### Frontend Deployment

**Build:**
```bash
npm run build
```

**Recommended Platforms:**
- Netlify (automatic)
- Vercel (fast)
- AWS S3 + CloudFront (scalable)
- GitHub Pages (free)

## 📈 Future Enhancements

### Potential Features

1. **User Authentication**
   - Save trip history
   - Favorite routes
   - Vehicle profiles

2. **Real-time Data**
   - Live station availability
   - Traffic integration
   - Weather conditions

3. **Advanced Modes**
   - Scenic route mode
   - Cost-optimized mode
   - Multi-stop planning

4. **Social Features**
   - Share routes
   - Community ratings
   - Station reviews

5. **Mobile App**
   - React Native version
   - Turn-by-turn navigation
   - Offline mode

## 📝 Code Quality Standards

### Backend

- **Linting:** ESLint with Airbnb config
- **Formatting:** Prettier
- **Testing:** Jest + Supertest
- **Documentation:** JSDoc comments

### Frontend

- **Linting:** ESLint with React config
- **Formatting:** Prettier
- **Testing:** React Testing Library
- **Accessibility:** WCAG 2.1 AA standards

## 🔐 Security Considerations

1. **API Key Protection:** Never commit .env files
2. **Input Validation:** Validate all user inputs
3. **Rate Limiting:** Prevent API abuse
4. **HTTPS:** Use in production
5. **CORS:** Configure properly for production domains

## 📚 Additional Resources

- [React Documentation](https://react.dev/)
- [Express Documentation](https://expressjs.com/)
- [MongoDB Documentation](https://www.mongodb.com/docs/)
- [Leaflet Documentation](https://leafletjs.com/)
- [OpenRouteService API](https://openrouteservice.org/dev/#/api-docs)

## 📄 License

Academic use only. Not for commercial use.
