/**
 * EV Trip Planner Backend Server
 * 
 * Main Express application with REST API endpoints
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const tripRoutes = require('./routes/tripRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// API Routes
app.use('/api/trip', tripRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'EV Trip Planner API is running',
    timestamp: new Date().toISOString()
  });
});

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to EV Trip Planner API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      feasibility: 'POST /api/trip/feasibility',
      fastest: 'POST /api/trip/fastest',
      safety: 'POST /api/trip/safety',
      eco: 'POST /api/trip/eco',
      emergency: 'POST /api/trip/emergency',
      infrastructure: 'POST /api/trip/infrastructure',
      stations: 'GET /api/trip/stations',
      nearbyStations: 'GET /api/trip/stations/near'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log('=================================');
  console.log('EV TRIP PLANNER API');
  console.log('=================================');
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('=================================');
});

module.exports = app;
