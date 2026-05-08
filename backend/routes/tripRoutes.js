/**
 * Trip Routes
 * 
 * API endpoints for trip planning and optimization
 */

const express = require('express');
const router = express.Router();
const ChargingStation = require('../models/ChargingStation');
const Trip = require('../models/Trip');
const feasibilityAnalyzer = require('../services/feasibilityAnalyzer');
const routingService = require('../services/routingService');
const weatherService = require('../services/weatherService');
const elevationService = require('../services/elevationService');

// Import all trip modes
const FastestMode = require('../services/modes/FastestMode');
const SafetyMode = require('../services/modes/SafetyMode');
const EcoMode = require('../services/modes/EcoMode');
const EmergencyMode = require('../services/modes/EmergencyMode');
const InfrastructureMode = require('../services/modes/InfrastructureMode');

/**
 * POST /api/trip/feasibility
 * Check if a trip is feasible
 */
router.post('/feasibility', async (req, res) => {
  try {
    const tripData = req.body;
    console.log('\n=== FEASIBILITY CHECK ===');
    console.log('From:', tripData.fromCity);
    console.log('To:', tripData.toCity);
    console.log('Battery:', tripData.batteryPercentage + '%');
    console.log('Efficiency:', tripData.vehicleEfficiency, 'km/kWh');

    // Validate input
    const validation = feasibilityAnalyzer.validateTripData(tripData);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        errors: validation.errors
      });
    }

    // Geocode cities
    const startCoords = await routingService.geocode(tripData.fromCity);
    const endCoords = await routingService.geocode(tripData.toCity);

    // Calculate base route
    const baseRoute = await routingService.calculateRoute(startCoords, endCoords);
    console.log(`Route distance: ${baseRoute.distance.toFixed(2)} km`);

    // Get all charging stations
    const chargingStations = await ChargingStation.find();
    console.log(`Found ${chargingStations.length} charging stations`);

    // Fetch Environmental Data (Weather & Elevation)
    const weatherData = await weatherService.getRouteWeather(startCoords, endCoords);
    const elevationData = await elevationService.getElevationProfile(startCoords, endCoords, baseRoute.distance);
    
    // Calculate total environmental impact factor
    const weatherImpact = weatherService.calculateEfficiencyFactor(weatherData);

    const environment = {
      weather: weatherData,
      weatherImpact: weatherImpact,
      elevation: elevationData
    };

    // Run feasibility analysis with environmental data
    const feasibility = feasibilityAnalyzer.analyze(
      tripData,
      chargingStations,
      baseRoute.distance,
      environment
    );

    res.json({
      success: true,
      feasibility: {
        feasible: feasibility.feasible,
        reason: feasibility.reason,
        message: feasibility.message,
        distance: baseRoute.distance,
        estimatedTime: baseRoute.duration,
        chargingRequired: feasibility.chargingRequired,
        chargeNeededAt: feasibility.chargeNeededAt,
        availableStations: feasibility.candidateStations.length,
        maxRange: feasibility.maxRange,
        usableRange: feasibility.usableRange
      },
      route: {
        distance: baseRoute.distance,
        duration: baseRoute.duration,
        geometry: baseRoute.geometry
      },
      startCoords,
      endCoords
    });

  } catch (error) {
    console.error('Feasibility check error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/trip/fastest
 * Get fastest route optimization
 */
router.post('/fastest', async (req, res) => {
  try {
    const result = await optimizeTrip(req.body, FastestMode);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Fastest mode error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/trip/safety
 * Get safety-optimized route
 */
router.post('/safety', async (req, res) => {
  try {
    const result = await optimizeTrip(req.body, SafetyMode);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Safety mode error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/trip/eco
 * Get eco-friendly route
 */
router.post('/eco', async (req, res) => {
  try {
    const result = await optimizeTrip(req.body, EcoMode);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Eco mode error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/trip/emergency
 * Get emergency route (nearest station)
 */
router.post('/emergency', async (req, res) => {
  try {
    const result = await optimizeTrip(req.body, EmergencyMode);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Emergency mode error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/trip/infrastructure
 * Get infrastructure-aware route
 */
router.post('/infrastructure', async (req, res) => {
  try {
    const result = await optimizeTrip(req.body, InfrastructureMode);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Infrastructure mode error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/stations
 * Get all charging stations
 */
router.get('/stations', async (req, res) => {
  try {
    const stations = await ChargingStation.find();
    res.json({
      success: true,
      count: stations.length,
      stations
    });
  } catch (error) {
    console.error('Get stations error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/stations/near
 * Get charging stations near a location
 */
router.get('/stations/near', async (req, res) => {
  try {
    const { latitude, longitude, maxDistance = 50 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Latitude and longitude are required'
      });
    }

    const stations = await ChargingStation.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: maxDistance * 1000 // Convert km to meters
        }
      }
    });

    res.json({
      success: true,
      count: stations.length,
      stations
    });
  } catch (error) {
    console.error('Get nearby stations error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Helper function to optimize trip with any mode
 */
async function optimizeTrip(tripData, modeStrategy) {
  // Validate input
  const validation = feasibilityAnalyzer.validateTripData(tripData);
  if (!validation.valid) {
    throw new Error(validation.errors.join(', '));
  }

  // Geocode cities
  const startCoords = await routingService.geocode(tripData.fromCity);
  const endCoords = await routingService.geocode(tripData.toCity);

  // Calculate base route
  const baseRoute = await routingService.calculateRoute(startCoords, endCoords);

  // Get all charging stations
  const chargingStations = await ChargingStation.find();

  // Fetch Environmental Data (Weather & Elevation)
  const weatherData = await weatherService.getRouteWeather(startCoords, endCoords);
  const elevationData = await elevationService.getElevationProfile(startCoords, endCoords, baseRoute.distance);
  
  const weatherImpact = weatherService.calculateEfficiencyFactor(weatherData);

  const environment = {
    weather: weatherData,
    weatherImpact: weatherImpact,
    elevation: elevationData
  };

  // Run feasibility analysis
  const feasibility = feasibilityAnalyzer.analyze(
    tripData,
    chargingStations,
    baseRoute.distance,
    environment
  );

  if (!feasibility.feasible) {
    throw new Error('Trip is not feasible with current battery level');
  }

  // Optimize using selected mode strategy
  const optimizedResult = await modeStrategy.optimize(
    tripData,
    feasibility,
    chargingStations,
    baseRoute
  );

  // Save trip to database
  const trip = new Trip({
    fromCity: tripData.fromCity,
    toCity: tripData.toCity,
    batteryPercentage: tripData.batteryPercentage,
    vehicleEfficiency: tripData.vehicleEfficiency,
    batteryCapacityKWh: tripData.batteryCapacityKWh || 60,
    mode: optimizedResult.mode,
    feasible: true,
    totalDistance: optimizedResult.totalDistance,
    totalTime: optimizedResult.totalTime,
    energyConsumed: optimizedResult.energyConsumed,
    chargingStops: optimizedResult.chargingStops,
    route: optimizedResult.route,
    riskLevel: optimizedResult.riskLevel
  });

  await trip.save();

  return {
    trip: optimizedResult,
    startCoords,
    endCoords,
    tripId: trip._id
  };
}

module.exports = router;
