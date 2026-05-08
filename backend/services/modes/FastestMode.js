/**
 * Fastest Trip Mode
 * 
 * Objective: Minimize total travel time
 * 
 * Strategy:
 * - Minimize: total_time = driving_time + charging_time + waiting_time
 * - Prefer DC fast chargers (higher power = less charging time)
 * - Charge only minimum required energy
 * - Avoid crowded stations (if data available)
 * - Optimize for shortest total ETA
 */

const routingService = require('../routingService');
const feasibilityAnalyzer = require('../feasibilityAnalyzer');

class FastestMode {
  constructor() {
    this.modeName = 'Fastest Trip';
    this.priority = 'time';
  }

  /**
   * Optimize route for fastest travel time
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility analysis result
   * @param {Array} chargingStations - Available charging stations
   * @param {Object} baseRoute - Base route from start to end
   * @returns {Object} Optimized route with charging stops
   */
  async optimize(tripData, feasibility, chargingStations, baseRoute) {
    console.log('\n=== FASTEST MODE OPTIMIZATION ===');

    if (!feasibility.chargingRequired) {
      // No charging needed - direct route is fastest
      return {
        mode: 'fastest',
        route: baseRoute,
        totalDistance: baseRoute.distance,
        totalTime: baseRoute.duration,
        drivingTime: baseRoute.duration,
        chargingTime: 0,
        waitingTime: 0,
        chargingStops: [],
        energyConsumed: feasibilityAnalyzer.calculateEnergyConsumption(
          baseRoute.distance,
          tripData.vehicleEfficiency
        ),
        riskLevel: 'low',
        reason: 'Direct route - no charging required'
      };
    }

    // Find optimal charging stop(s)
    const optimizedStops = this.selectOptimalStations(
      tripData,
      feasibility,
      chargingStations,
      baseRoute
    );

    if (optimizedStops.length === 0) {
      throw new Error('No suitable charging stations found');
    }

    // Calculate route with charging stop(s)
    const startCoords = {
      latitude: baseRoute.geometry.coordinates[0][1],
      longitude: baseRoute.geometry.coordinates[0][0]
    };
    const endCoords = {
      latitude: baseRoute.geometry.coordinates[baseRoute.geometry.coordinates.length - 1][1],
      longitude: baseRoute.geometry.coordinates[baseRoute.geometry.coordinates.length - 1][0]
    };

    const waypoints = optimizedStops.map(stop => ({
      latitude: stop.latitude,
      longitude: stop.longitude
    }));

    const optimizedRoute = await routingService.calculateRoute(
      startCoords,
      endCoords,
      waypoints
    );

    // Calculate total time
    const chargingTime = optimizedStops.reduce((sum, stop) => sum + stop.chargingTime, 0);
    const waitingTime = optimizedStops.length * 5; // Assume 5 min per stop for parking/setup
    const totalTime = optimizedRoute.duration + chargingTime + waitingTime;

    return {
      mode: 'fastest',
      route: optimizedRoute,
      totalDistance: optimizedRoute.distance,
      totalTime: totalTime,
      drivingTime: optimizedRoute.duration,
      chargingTime: chargingTime,
      waitingTime: waitingTime,
      chargingStops: optimizedStops,
      energyConsumed: feasibilityAnalyzer.calculateEnergyConsumption(
        optimizedRoute.distance,
        tripData.vehicleEfficiency
      ),
      riskLevel: 'low',
      reason: `Optimized for speed with ${optimizedStops.length} fast charging stop(s)`
    };
  }

  /**
   * Select optimal charging stations for fastest trip
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility result
   * @param {Array} stations - Available stations
   * @param {Object} baseRoute - Base route
   * @returns {Array} Selected charging stops
   */
  selectOptimalStations(tripData, feasibility, stations, baseRoute) {
    const { vehicleEfficiency, batteryCapacityKWh = 60, batteryPercentage, preferredAmenities = [] } = tripData;
    
    // Filter for DC fast chargers (fastest charging)
    let fastChargers = stations.filter(s => 
      s.chargerType === 'DC Fast' || 
      s.chargerType === 'DC Ultra Fast' ||
      s.chargerType === 'Tesla Supercharger'
    );

    // If no fast chargers, use any available
    if (fastChargers.length === 0) {
      fastChargers = stations.filter(s => s.availability === 'Available');
    }

    // Score chargers based on power AND preferred amenities
    fastChargers.forEach(station => {
      let amenityScore = 0;
      let matchedAmenities = [];
      if (preferredAmenities.length > 0 && station.amenities) {
        preferredAmenities.forEach(pref => {
          if (station.amenities.includes(pref)) {
            amenityScore += 1;
            matchedAmenities.push(pref);
          }
        });
      }
      // Each amenity match counts as "+50kW" equivalence in scoring priorities
      station.computedScore = station.powerKW + (amenityScore * 50);
      station.matchedAmenities = matchedAmenities;
    });

    // Sort by computed score
    fastChargers.sort((a, b) => b.computedScore - a.computedScore);

    const currentBatteryKWh = (batteryPercentage / 100) * batteryCapacityKWh;
    const maxRange = currentBatteryKWh * vehicleEfficiency;
    const usableRange = maxRange * 0.85; // 85% to maintain buffer

    const stops = [];
    let distanceCovered = 0;
    let currentBattery = currentBatteryKWh;

    // Select stations at optimal intervals
    while (distanceCovered + usableRange < baseRoute.distance) {
      // Find station around optimal charging point
      const targetDistance = distanceCovered + usableRange;
      
      // Select the fastest charger
      const station = fastChargers[stops.length % fastChargers.length];
      
      if (!station) break;

      // Calculate charging needed
      const energyToNextStop = usableRange / vehicleEfficiency;
      const energyNeeded = Math.min(
        batteryCapacityKWh * 0.8, // Charge to 80% (fastest)
        energyToNextStop + (batteryCapacityKWh * 0.2) // Plus 20% buffer
      ) - currentBattery;

      const chargingTime = feasibilityAnalyzer.calculateChargingTime(
        energyNeeded,
        station.powerKW
      );

      let reasonText = `Fast charging (${station.powerKW}kW)`;
      if (station.matchedAmenities && station.matchedAmenities.length > 0) {
        reasonText += ` + Amenities: ${station.matchedAmenities.join(', ')}`;
      }

      stops.push({
        stationId: station._id,
        stationName: station.name,
        latitude: station.latitude,
        longitude: station.longitude,
        chargerType: station.chargerType,
        powerKW: station.powerKW,
        distanceFromStart: targetDistance,
        chargingTime: chargingTime,
        energyToCharge: energyNeeded,
        reason: reasonText
      });

      distanceCovered = targetDistance;
      currentBattery = energyNeeded;
    }

    console.log(`Selected ${stops.length} charging stop(s) for fastest route`);
    
    return stops;
  }

  /**
   * Estimate waiting time at a station
   * @param {Object} station - Charging station
   * @returns {Number} Estimated waiting time in minutes
   */
  estimateWaitingTime(station) {
    // In production, this would use real-time availability data
    // For now, return minimal waiting time for fast chargers
    if (station.chargerType === 'DC Ultra Fast') return 2;
    if (station.chargerType === 'DC Fast') return 5;
    return 10;
  }
}

module.exports = new FastestMode();
