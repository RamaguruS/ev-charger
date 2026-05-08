/**
 * Infrastructure-Aware Mode
 * 
 * Objective: Balance charging load across network
 * 
 * Strategy:
 * - Predict station crowding/availability
 * - Avoid overloaded stations
 * - Prefer underutilized stations
 * - Balance demand across charging network
 * - Consider time-of-day usage patterns
 * - Optimize for overall network efficiency
 */

const routingService = require('../routingService');
const feasibilityAnalyzer = require('../feasibilityAnalyzer');

class InfrastructureMode {
  constructor() {
    this.modeName = 'Infrastructure-Aware';
    this.priority = 'network_optimization';
    
    // Peak usage hours (simulated)
    this.PEAK_HOURS = [
      { start: 7, end: 9 },   // Morning rush
      { start: 17, end: 20 }  // Evening rush
    ];
  }

  /**
   * Optimize route considering infrastructure load
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility analysis result
   * @param {Array} chargingStations - Available charging stations
   * @param {Object} baseRoute - Base route from start to end
   * @returns {Object} Infrastructure-optimized route
   */
  async optimize(tripData, feasibility, chargingStations, baseRoute) {
    console.log('\n=== INFRASTRUCTURE-AWARE MODE OPTIMIZATION ===');

    if (!feasibility.chargingRequired) {
      return {
        mode: 'infrastructure',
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
        networkLoad: 'optimal',
        reason: 'Direct route - no charging required, zero network impact'
      };
    }

    // Select stations based on predicted load
    const balancedStops = this.selectBalancedStations(
      tripData,
      feasibility,
      chargingStations,
      baseRoute
    );

    if (balancedStops.length === 0) {
      throw new Error('No suitable charging stations found for infrastructure-aware route');
    }

    // Calculate route with load-balanced stops
    const startCoords = {
      latitude: baseRoute.geometry.coordinates[0][1],
      longitude: baseRoute.geometry.coordinates[0][0]
    };
    const endCoords = {
      latitude: baseRoute.geometry.coordinates[baseRoute.geometry.coordinates.length - 1][1],
      longitude: baseRoute.geometry.coordinates[baseRoute.geometry.coordinates.length - 1][0]
    };

    const waypoints = balancedStops.map(stop => ({
      latitude: stop.latitude,
      longitude: stop.longitude
    }));

    const optimizedRoute = await routingService.calculateRoute(
      startCoords,
      endCoords,
      waypoints
    );

    // Calculate total time including predicted waiting
    const chargingTime = balancedStops.reduce((sum, stop) => sum + stop.chargingTime, 0);
    const waitingTime = balancedStops.reduce((sum, stop) => sum + stop.predictedWaitTime, 0);
    const totalTime = optimizedRoute.duration + chargingTime + waitingTime;

    // Calculate network load impact
    const networkLoad = this.assessNetworkLoad(balancedStops);

    return {
      mode: 'infrastructure',
      route: optimizedRoute,
      totalDistance: optimizedRoute.distance,
      totalTime: totalTime,
      drivingTime: optimizedRoute.duration,
      chargingTime: chargingTime,
      waitingTime: waitingTime,
      chargingStops: balancedStops,
      energyConsumed: feasibilityAnalyzer.calculateEnergyConsumption(
        optimizedRoute.distance,
        tripData.vehicleEfficiency
      ),
      riskLevel: 'low',
      networkLoad: networkLoad,
      reason: `Network-optimized with ${balancedStops.length} load-balanced stop(s), reducing grid strain`
    };
  }

  /**
   * Select charging stations to balance network load
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility result
   * @param {Array} stations - Available stations
   * @param {Object} baseRoute - Base route
   * @returns {Array} Load-balanced charging stops
   */
  selectBalancedStations(tripData, feasibility, stations, baseRoute) {
    const { vehicleEfficiency, batteryCapacityKWh = 60, batteryPercentage } = tripData;
    
    // Calculate predicted load for each station
    const stationsWithLoad = stations.map(station => ({
      ...station,
      predictedLoad: this.predictStationLoad(station),
      utilizationScore: this.calculateUtilizationScore(station)
    }));

    // Filter available stations, prefer underutilized ones
    let balancedStations = stationsWithLoad
      .filter(s => s.availability === 'Available')
      .sort((a, b) => a.predictedLoad - b.predictedLoad); // Prefer lower load

    if (balancedStations.length === 0) {
      balancedStations = stationsWithLoad.filter(s => s.availability !== 'Out of Service');
    }

    const currentBatteryKWh = (batteryPercentage / 100) * batteryCapacityKWh;
    const maxRange = currentBatteryKWh * vehicleEfficiency;
    const usableRange = maxRange * 0.85;

    const stops = [];
    let distanceCovered = 0;
    let currentBattery = currentBatteryKWh;

    // Select stations to balance load
    while (distanceCovered + usableRange < baseRoute.distance) {
      const targetDistance = distanceCovered + usableRange;
      
      // Select station with lowest predicted load
      const station = balancedStations[stops.length % balancedStations.length];
      
      if (!station) break;

      // Calculate charging needs
      const energyToNextStop = usableRange / vehicleEfficiency;
      const energyNeeded = Math.min(
        batteryCapacityKWh * 0.85,
        energyToNextStop + (batteryCapacityKWh * 0.20)
      ) - currentBattery;

      const chargingTime = feasibilityAnalyzer.calculateChargingTime(
        energyNeeded,
        station.powerKW
      );

      // Predict waiting time based on load
      const predictedWaitTime = this.predictWaitingTime(station);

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
        predictedLoad: station.predictedLoad,
        predictedWaitTime: predictedWaitTime,
        utilizationScore: station.utilizationScore,
        reason: `Low network load (${station.predictedLoad}% utilization), ${predictedWaitTime}min wait`
      });

      distanceCovered = targetDistance;
      currentBattery = batteryCapacityKWh * 0.85;
    }

    console.log(`Selected ${stops.length} load-balanced station(s)`);
    
    return stops;
  }

  /**
   * Predict current load at a charging station
   * @param {Object} station - Charging station
   * @returns {Number} Predicted load percentage (0-100)
   */
  predictStationLoad(station) {
    // Simulate load prediction based on:
    // 1. Time of day
    // 2. Station location/type
    // 3. Historical patterns (simulated)

    const currentHour = new Date().getHours();
    let baseLoad = 30; // Base 30% utilization

    // Check if peak hours
    const isPeakHour = this.PEAK_HOURS.some(
      peak => currentHour >= peak.start && currentHour <= peak.end
    );

    if (isPeakHour) {
      baseLoad += 30; // Add 30% during peak
    }

    // High-power stations typically busier
    if (station.chargerType === 'DC Ultra Fast' || station.chargerType === 'Tesla Supercharger') {
      baseLoad += 15;
    }

    // Urban locations busier
    const urbanCities = ['Bengaluru', 'Chennai', 'Mumbai', 'Delhi', 'Hyderabad'];
    if (urbanCities.includes(station.city)) {
      baseLoad += 10;
    }

    // Add some randomness to simulate real-world variation
    const randomFactor = Math.random() * 20 - 10; // -10 to +10
    
    return Math.min(100, Math.max(0, baseLoad + randomFactor));
  }

  /**
   * Calculate utilization score (prefer moderate utilization)
   * @param {Object} station - Charging station
   * @returns {Number} Utilization score (higher is better)
   */
  calculateUtilizationScore(station) {
    // Optimal utilization is 40-60%
    // Too low (under-utilized infrastructure) or too high (overcrowded) is suboptimal
    
    const load = this.predictStationLoad(station);
    const optimalLoad = 50;
    const deviation = Math.abs(load - optimalLoad);
    
    return Math.max(0, 100 - deviation * 2);
  }

  /**
   * Predict waiting time at a station
   * @param {Object} station - Charging station
   * @returns {Number} Predicted waiting time in minutes
   */
  predictWaitingTime(station) {
    const load = station.predictedLoad || this.predictStationLoad(station);
    
    // Calculate waiting time based on load
    if (load < 30) return 0;
    if (load < 50) return 5;
    if (load < 70) return 10;
    if (load < 85) return 20;
    return 30; // High congestion
  }

  /**
   * Assess overall network load impact
   * @param {Array} stops - Selected charging stops
   * @returns {String} Network load assessment
   */
  assessNetworkLoad(stops) {
    if (stops.length === 0) return 'optimal';

    const avgLoad = stops.reduce((sum, s) => sum + s.predictedLoad, 0) / stops.length;

    if (avgLoad < 40) return 'optimal';
    if (avgLoad < 60) return 'balanced';
    if (avgLoad < 75) return 'moderate';
    return 'high';
  }

  /**
   * Get off-peak charging recommendations
   * @param {Number} currentHour - Current hour of day
   * @returns {Object} Off-peak recommendation
   */
  getOffPeakRecommendation(currentHour) {
    const isPeak = this.PEAK_HOURS.some(
      peak => currentHour >= peak.start && currentHour <= peak.end
    );

    if (isPeak) {
      return {
        isPeakHour: true,
        message: 'Currently peak hours - expect higher wait times',
        nextOffPeak: this.getNextOffPeakTime(currentHour)
      };
    }

    return {
      isPeakHour: false,
      message: 'Currently off-peak - optimal charging time',
      advantage: 'Lower wait times and reduced grid strain'
    };
  }

  /**
   * Calculate next off-peak time
   * @param {Number} currentHour - Current hour
   * @returns {String} Next off-peak time
   */
  getNextOffPeakTime(currentHour) {
    for (const peak of this.PEAK_HOURS) {
      if (currentHour >= peak.start && currentHour <= peak.end) {
        return `${peak.end}:00`;
      }
    }
    return 'Now';
  }
}

module.exports = new InfrastructureMode();
