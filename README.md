# EV Charging Station Locator & Trip Feasibility Analyzer

A comprehensive MERN stack application for planning electric vehicle trips with real-time route optimization, charging station location, and multi-mode trip analysis.

## 🎯 Project Overview

This application provides intelligent EV trip planning with:
- Real-world map routing using OpenStreetMap and Leaflet
- Trip feasibility analysis based on battery and efficiency
- Multiple optimization modes (Fastest, Safety, Eco, Emergency, Infrastructure-Aware)
- Charging station identification and route visualization
- Modular, extensible architecture for easy mode addition

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React.js, Leaflet.js, OpenStreetMap, Axios
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Routing**: OpenRouteService API

### System Design Principles
- Strict separation of concerns
- Strategy pattern for trip modes
- Independent feasibility analyzer
- Modular mode implementations
- Extensible architecture

## 📁 Project Structure

```
ev-trip-planner/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   ├── ChargingStation.js
│   │   └── Trip.js
│   ├── services/
│   │   ├── feasibilityAnalyzer.js
│   │   ├── routingService.js
│   │   └── modes/
│   │       ├── FastestMode.js
│   │       ├── SafetyMode.js
│   │       ├── EcoMode.js
│   │       ├── EmergencyMode.js
│   │       └── InfrastructureMode.js
│   ├── routes/
│   │   └── tripRoutes.js
│   ├── data/
│   │   └── chargingStations.json
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── HomePage.jsx
│   │   │   ├── TripDetailsForm.jsx
│   │   │   ├── FeasibilityCheck.jsx
│   │   │   ├── MapView.jsx
│   │   │   ├── ModeComparison.jsx
│   │   │   ├── ConfirmDispatch.jsx
│   │   │   └── TripModeSelector.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.js
│   └── package.json
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- OpenRouteService API key (free tier available)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ev-trip-planner
OPENROUTE_API_KEY=your_api_key_here
```

4. Seed the database with charging stations:
```bash
npm run seed
```

5. Start the backend server:
```bash
npm start
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm start
```

The application will open at `http://localhost:3000`

## 🔑 Getting OpenRouteService API Key

1. Visit https://openrouteservice.org/dev/#/signup
2. Sign up for a free account
3. Generate an API key from the dashboard
4. Add it to your backend `.env` file

## 📊 Features

### Trip Modes

1. **Fastest Trip Mode**
   - Minimizes total travel time
   - Prefers DC fast chargers
   - Optimizes charging duration

2. **Maximum Safety Mode**
   - Maintains battery buffer
   - Prefers routes with more stations
   - Avoids isolated stretches

3. **Energy Efficient Mode**
   - Minimizes energy consumption
   - Prefers flatter routes
   - Optimizes for eco-friendly travel

4. **Emergency Mode**
   - Reaches nearest charging station
   - Ignores time/comfort constraints
   - Immediate rerouting

5. **Infrastructure-Aware Mode**
   - Balances charging load
   - Predicts station crowding
   - Optimizes network utilization

## 🧪 Testing

### Test the Feasibility Analyzer
```bash
# In backend directory
npm test
```

### Sample Trip
- From: Bengaluru
- To: Chennai
- Battery: 65%
- Efficiency: 6 km/kWh

## 🔧 Adding New Trip Modes

1. Create new mode file in `backend/services/modes/NewMode.js`
2. Implement the `optimize()` method
3. Add route in `backend/routes/tripRoutes.js`
4. Add UI option in `frontend/src/components/TripModeSelector.jsx`

Example:
```javascript
class NewMode {
  async optimize(tripData, chargingStations) {
    // Your optimization logic
    return optimizedRoute;
  }
}
```

## 📝 API Endpoints

- `POST /api/trip/feasibility` - Check trip feasibility
- `POST /api/trip/fastest` - Get fastest route
- `POST /api/trip/eco` - Get eco-friendly route
- `POST /api/trip/safety` - Get safest route
- `POST /api/trip/emergency` - Get emergency route
- `POST /api/trip/infrastructure` - Get infrastructure-aware route
- `GET /api/stations` - Get all charging stations

## 🎨 UI Flow

1. **Home Screen**: Enter trip details and select mode
2. **Trip Details**: Validate and store parameters
3. **Feasibility Check**: Analyze if trip is possible
4. **Map View**: Visualize route and charging stations
5. **Mode Comparison**: Compare different route options
6. **Confirm & Dispatch**: Final confirmation

## 📦 Dependencies

### Backend
- express
- mongoose
- axios
- cors
- dotenv
- node-cache

### Frontend
- react
- react-router-dom
- leaflet
- react-leaflet
- axios

## 🤝 Contributing

This is an academic project demonstrating modular architecture and extensibility principles.

## 📄 License

Academic use only.
