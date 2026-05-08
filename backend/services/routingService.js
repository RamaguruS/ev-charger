/**
 * Routing Service
 * 
 * Handles communication with OpenRouteService API for:
 * - Geocoding (converting city names to coordinates)
 * - Route calculation
 * - Distance and duration estimation
 */

const axios = require('axios');
const NodeCache = require('node-cache');

class RoutingService {
  constructor() {
    this.apiKey = process.env.OPENROUTE_API_KEY;
    this.baseUrl = 'https://api.openrouteservice.org';
    
    // Cache for geocoding results (24 hour TTL)
    this.geocodeCache = new NodeCache({ stdTTL: 86400 });
    
    // Cache for routes (1 hour TTL)
    this.routeCache = new NodeCache({ stdTTL: 3600 });
  }

  /**
   * Geocode a city name to coordinates
   * @param {String} cityName - City name
   * @returns {Object} Coordinates {latitude, longitude}
   */
  async geocode(cityName) {
    // Check cache first
    const cached = this.geocodeCache.get(cityName);
    if (cached) {
      console.log(`Geocode cache hit for: ${cityName}`);
      return cached;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/geocode/search`, {
        params: {
          api_key: this.apiKey,
          text: cityName,
          size: 1
        }
      });

      if (response.data.features && response.data.features.length > 0) {
        const [longitude, latitude] = response.data.features[0].geometry.coordinates;
        const result = { latitude, longitude };
        
        // Cache the result
        this.geocodeCache.set(cityName, result);
        
        return result;
      }

      throw new Error(`Could not geocode city: ${cityName}`);
    } catch (error) {
      console.error('Geocoding error:', error.message);
      
      // Fallback to hardcoded coordinates for common Indian cities
      const fallbackCoords = this.getFallbackCoordinates(cityName);
      if (fallbackCoords) {
        this.geocodeCache.set(cityName, fallbackCoords);
        return fallbackCoords;
      }
      
      throw error;
    }
  }

  /**
   * Calculate route between two points
   * @param {Object} start - Start coordinates {latitude, longitude}
   * @param {Object} end - End coordinates {latitude, longitude}
   * @param {Array} waypoints - Optional waypoints (charging stations)
   * @returns {Object} Route information
   */
  async calculateRoute(start, end, waypoints = []) {
    const cacheKey = `${start.latitude},${start.longitude}-${end.latitude},${end.longitude}`;
    
    // Check cache
    const cached = this.routeCache.get(cacheKey);
    if (cached && waypoints.length === 0) {
      console.log(`Route cache hit`);
      return cached;
    }

    try {
      // Build coordinates array: [start, ...waypoints, end]
      const coordinates = [
        [start.longitude, start.latitude],
        ...waypoints.map(wp => [wp.longitude, wp.latitude]),
        [end.longitude, end.latitude]
      ];

      const response = await axios.post(
        `${this.baseUrl}/v2/directions/driving-car`,
        {
          coordinates,
          instructions: false,
          geometry: true
        },
        {
          headers: {
            'Authorization': this.apiKey,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.routes && response.data.routes.length > 0) {
        const route = response.data.routes[0];
        
        const result = {
          distance: route.summary.distance / 1000, // Convert to km
          duration: route.summary.duration / 60, // Convert to minutes
          geometry: route.geometry,
          segments: route.segments || []
        };

        // Cache only if no waypoints
        if (waypoints.length === 0) {
          this.routeCache.set(cacheKey, result);
        }

        return result;
      }

      throw new Error('No route found');
    } catch (error) {
      console.error('Routing error:', error.message);
      
      // Fallback to straight-line distance estimation
      return this.estimateRoute(start, end, waypoints);
    }
  }

  /**
   * Fallback method: estimate route using Haversine formula
   * @param {Object} start - Start coordinates
   * @param {Object} end - End coordinates
   * @param {Array} waypoints - Optional waypoints
   * @returns {Object} Estimated route
   */
  estimateRoute(start, end, waypoints = []) {
    console.log('Using fallback route estimation');
    
    let totalDistance = 0;
    let points = [start, ...waypoints, end];

    for (let i = 0; i < points.length - 1; i++) {
      totalDistance += this.haversineDistance(points[i], points[i + 1]);
    }

    // Estimate duration (assuming 60 km/h average speed)
    const duration = (totalDistance / 60) * 60; // in minutes

    // Create simple geometry (straight lines)
    const coordinates = points.map(p => [p.longitude, p.latitude]);

    return {
      distance: totalDistance,
      duration: duration,
      geometry: {
        coordinates,
        type: 'LineString'
      },
      segments: [],
      estimated: true
    };
  }

  /**
   * Calculate distance between two points using Haversine formula
   * @param {Object} point1 - {latitude, longitude}
   * @param {Object} point2 - {latitude, longitude}
   * @returns {Number} Distance in km
   */
  haversineDistance(point1, point2) {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRadians(point2.latitude - point1.latitude);
    const dLon = this.toRadians(point2.longitude - point1.longitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(point1.latitude)) *
              Math.cos(this.toRadians(point2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get fallback coordinates for common cities
   * @param {String} cityName - City name
   * @returns {Object|null} Coordinates or null
   */
  getFallbackCoordinates(cityName) {
    const coords = {
      'Bengaluru': { latitude: 12.9716, longitude: 77.5946 },
      'Bangalore': { latitude: 12.9716, longitude: 77.5946 },
      'Chennai': { latitude: 13.0827, longitude: 80.2707 },
      'Mumbai': { latitude: 19.0760, longitude: 72.8777 },
      'Delhi': { latitude: 28.7041, longitude: 77.1025 },
      'Hyderabad': { latitude: 17.3850, longitude: 78.4867 },
      'Pune': { latitude: 18.5204, longitude: 73.8567 },
      'Kolkata': { latitude: 22.5726, longitude: 88.3639 },
      'Kochi': { latitude: 9.9312, longitude: 76.2673 },
      'Mysuru': { latitude: 12.2958, longitude: 76.6394 },
      'Mysore': { latitude: 12.2958, longitude: 76.6394 },
      'Coimbatore': { latitude: 11.0168, longitude: 76.9558 },
      'Madurai': { latitude: 9.9252, longitude: 78.1198 },
      'Tiruchirappalli': { latitude: 10.7905, longitude: 78.7047 },
      'Trichy': { latitude: 10.7905, longitude: 78.7047 }
    };

    return coords[cityName] || null;
  }

  /**
   * Find charging stations along a route
   * @param {Object} route - Route geometry
   * @param {Array} allStations - All charging stations
   * @param {Number} maxDeviationKm - Maximum deviation from route
   * @returns {Array} Stations near the route
   */
  findStationsAlongRoute(route, allStations, maxDeviationKm = 10) {
    // Simplified version: return stations between start and end
    // In production, this would check actual distance from route polyline
    return allStations.filter(station => {
      // This is a placeholder - would need proper route proximity check
      return true;
    });
  }
}

module.exports = new RoutingService();
