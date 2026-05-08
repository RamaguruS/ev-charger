/**
 * API Service
 * 
 * Handles all communication with the backend API
 */

import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/**
 * Check trip feasibility
 */
export const checkFeasibility = async (tripData) => {
  const response = await api.post('/trip/feasibility', tripData);
  return response.data;
};

/**
 * Get fastest route
 */
export const getFastestRoute = async (tripData) => {
  const response = await api.post('/trip/fastest', tripData);
  return response.data;
};

/**
 * Get safety route
 */
export const getSafetyRoute = async (tripData) => {
  const response = await api.post('/trip/safety', tripData);
  return response.data;
};

/**
 * Get eco route
 */
export const getEcoRoute = async (tripData) => {
  const response = await api.post('/trip/eco', tripData);
  return response.data;
};

/**
 * Get emergency route
 */
export const getEmergencyRoute = async (tripData) => {
  const response = await api.post('/trip/emergency', tripData);
  return response.data;
};

/**
 * Get infrastructure-aware route
 */
export const getInfrastructureRoute = async (tripData) => {
  const response = await api.post('/trip/infrastructure', tripData);
  return response.data;
};

/**
 * Get all charging stations
 */
export const getAllStations = async () => {
  const response = await api.get('/trip/stations');
  return response.data;
};

/**
 * Get nearby charging stations
 */
export const getNearbyStations = async (latitude, longitude, maxDistance = 50) => {
  const response = await api.get('/trip/stations/near', {
    params: { latitude, longitude, maxDistance }
  });
  return response.data;
};

/**
 * Get route by mode
 */
export const getRouteByMode = async (tripData, mode) => {
  switch (mode) {
    case 'fastest':
      return getFastestRoute(tripData);
    case 'safety':
      return getSafetyRoute(tripData);
    case 'eco':
      return getEcoRoute(tripData);
    case 'emergency':
      return getEmergencyRoute(tripData);
    case 'infrastructure':
      return getInfrastructureRoute(tripData);
    default:
      return getFastestRoute(tripData);
  }
};

export default api;
