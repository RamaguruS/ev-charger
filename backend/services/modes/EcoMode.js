/**
 * Energy Efficient Mode (Eco Mode)
 * 
 * Objective: Minimize energy consumption
 * 
 * Strategy:
 * - Prefer flatter routes (less elevation change)
 * - Avoid high-speed highways when possible
 * - Minimize stop-and-go traffic
 * - Allow longer travel time for energy savings
 * - Charge to optimal levels (not too fast, which wastes energy)
 * - Prefer moderate charging speeds (more efficient)
 */

const routingService = require('../routingService');
const feasibilityAnalyzer = require('../feasibilityAnalyzer');

class EcoMode {
  constructor() {
    this.modeName = 'Energy Efficient';
    this.priority = 'energy_conservation';
    this.OPTIMAL_CHARGE_LEVEL = 0.80; // 80% charging is most efficient
    this.ECO_RANGE_FACTOR = 0.90; // Can use 90% of range in eco mode
  }

  /**
   * Optimize route for energy efficiency
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility analysis result
   * @param {Array} chargingStations - Available charging stations
   * @param {Object} baseRoute - Base route from start to end
   * @returns {Object} Optimized route with charging stops
   */
  async optimize(tripData, feasibility, chargingStations, baseRoute) {
    console.log('\n=== ECO MODE OPTIMIZATION ===');

    // Calculate energy consumption for direct route
    const directEnergy = feasibilityAnalyzer.calculateEnergyConsumption(
      baseRoute.distance,
      tripData.vehicleEfficiency
    );

    if (!feasibility.chargingRequired) {
      return {
        mode: 'eco',
        route: baseRoute,
        totalDistance: baseRoute.distance,
        totalTime: baseRoute.duration * 1.15, // Eco driving adds ~15% time
        drivingTime: baseRoute.duration * 1.15,
        chargingTime: 0,
        waitingTime: 0,
        chargingStops: [],
        energyConsumed: directEnergy * 0.90, // Eco driving saves ~10% energy
        riskLevel: 'low',
        reason: 'Eco-optimized direct route - moderate speed for efficiency'
      };
    }

    // Select energy-efficient charging stations
    const ecoStops = this.selectEcoStations(
      tripData,
      feasibility,
      chargingStations,
      baseRoute
    );

    if (ecoStops.length === 0) {
      throw new Error('No suitable charging stations found for eco route');
    }

    // Calculate route with eco-optimized stops
    const startCoords = {
      latitude: baseRoute.geometry.coordinates[0][1],
      longitude: baseRoute.geometry.coordinates[0][0]
    };
    const endCoords = {
      latitude: baseRoute.geometry.coordinates[baseRoute.geometry.coordinates.length - 1][1],
      longitude: baseRoute.geometry.coordinates[baseRoute.geometry.coordinates.length - 1][0]
    };

    const waypoints = ecoStops.map(stop => ({
      latitude: stop.latitude,
      longitude: stop.longitude
    }));

    const optimizedRoute = await routingService.calculateRoute(
      startCoords,
      endCoords,
      waypoints
    );

    // Calculate total time (eco mode is slower)
    const ecoSpeedFactor = 1.20; // 20% longer due to moderate speeds
    const chargingTime = ecoStops.reduce((sum, stop) => sum + stop.chargingTime, 0);
    const waitingTime = ecoStops.length * 5;
    const totalTime = (optimizedRoute.duration * ecoSpeedFactor) + chargingTime + waitingTime;

    // Calculate energy savings
    const baseEnergy = feasibilityAnalyzer.calculateEnergyConsumption(
      optimizedRoute.distance,
      tripData.vehicleEfficiency
    );
    const ecoEnergy = baseEnergy * 0.88; // ~12% energy savings in eco mode

    return {
      mode: 'eco',
      route: optimizedRoute,
      totalDistance: optimizedRoute.distance,
      totalTime: totalTime,
      drivingTime: optimizedRoute.duration * ecoSpeedFactor,
      chargingTime: chargingTime,
      waitingTime: waitingTime,
      chargingStops: ecoStops,
      energyConsumed: ecoEnergy,
      energySaved: baseEnergy - ecoEnergy,
      riskLevel: 'low',
      reason: `Eco-optimized with ${ecoStops.length} efficient charging stop(s), ${Math.round(((baseEnergy - ecoEnergy) / baseEnergy) * 100)}% energy savings`
    };
  }

  /**
   * Select energy-efficient charging stations
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility result
   * @param {Array} stations - Available stations
   * @param {Object} baseRoute - Base route
   * @returns {Array} Selected eco-friendly charging stops
   */
  selectEcoStations(tripData, feasibility, stations, baseRoute) {
    const { vehicleEfficiency, batteryCapacityKWh = 60, batteryPercentage, preferredAmenities = [] } = tripData;
    
    // Prefer moderate-speed chargers (more energy efficient)
    // AC chargers and lower-power DC chargers are more efficient
    let ecoChargers = stations.filter(s => 
      s.availability === 'Available' &&
      (s.chargerType === 'AC' || 
       (s.chargerType === 'DC Fast' && s.powerKW <= 100))
    );

    // If no moderate chargers, use what's available
    if (ecoChargers.length === 0) {
      ecoChargers = stations.filter(s => s.availability === 'Available');
    }

    // Sort by efficiency (lower power often means better efficiency) AND amenities
    ecoChargers.forEach(station => {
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
      station.efficiencyScore = this.calculateEfficiencyScore(station);
      // Boost efficiency score dramatically if amenities match
      station.computedScore = station.efficiencyScore + (amenityScore * 20);
      station.matchedAmenities = matchedAmenities;
    });

    ecoChargers.sort((a, b) => b.computedScore - a.computedScore);

    const currentBatteryKWh = (batteryPercentage / 100) * batteryCapacityKWh;
    const maxRange = currentBatteryKWh * vehicleEfficiency;
    
    // Eco mode can use more of the range (smoother driving = more predictable)
    const ecoRange = maxRange * this.ECO_RANGE_FACTOR;

    const stops = [];
    let distanceCovered = 0;
    let currentBattery = currentBatteryKWh;

    // Plan charging stops at efficient intervals
    while (distanceCovered + ecoRange < baseRoute.distance) {
      const targetDistance = distanceCovered + ecoRange;
      
      // Rotate through eco chargers
      const station = ecoChargers[stops.length % ecoChargers.length];
      
      if (!station) break;

      // Calculate optimal charging (to 80% - most efficient)
      const energyToNextStop = ecoRange / vehicleEfficiency;
      const targetCharge = batteryCapacityKWh * this.OPTIMAL_CHARGE_LEVEL;
      const energyNeeded = Math.min(
        targetCharge,
        energyToNextStop + (batteryCapacityKWh * 0.15)
      ) - currentBattery;

      const chargingTime = feasibilityAnalyzer.calculateChargingTime(
        energyNeeded,
        station.powerKW
      );

      // Calculate energy efficiency score
      const efficiencyScore = station.efficiencyScore || this.calculateEfficiencyScore(station);

      let reasonText = `Efficient charging (${station.powerKW}kW, ${efficiencyScore}% efficient)`;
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
        efficiencyScore: efficiencyScore,
        reason: reasonText
      });

      distanceCovered = targetDistance;
      currentBattery = targetCharge;
    }

    console.log(`Selected ${stops.length} eco-friendly stop(s)`);
    
    return stops;
  }

  /**
   * Calculate energy efficiency score for a charger
   * @param {Object} station - Charging station
   * @returns {Number} Efficiency score (0-100)
   */
  calculateEfficiencyScore(station) {
    // Lower power chargers are generally more efficient
    // AC: 95%, DC Fast (50-100kW): 90%, DC Fast (>100kW): 85%, Ultra Fast: 80%
    
    if (station.chargerType === 'AC') return 95;
    if (station.chargerType === 'DC Fast') {
      if (station.powerKW <= 100) return 90;
      return 85;
    }
    if (station.chargerType === 'DC Ultra Fast') return 80;
    if (station.chargerType === 'Tesla Supercharger') return 82;
    
    return 85; // Default
  }

  /**
   * Estimate energy savings for eco driving
   * @param {Number} baseEnergy - Standard energy consumption
   * @param {Number} distance - Trip distance
   * @returns {Number} Energy saved in kWh
   */
  estimateEnergySavings(baseEnergy, distance) {
    // Eco driving typically saves 10-15% energy
    // Factors: moderate speed, smooth acceleration, regenerative braking
    const savingsPercent = 0.12; // 12% average savings
    return baseEnergy * savingsPercent;
  }

  /**
   * Calculate eco-driving time penalty
   * @param {Number} baseTime - Standard driving time
   * @returns {Number} Additional time needed for eco driving
   */
  calculateEcoTimePenalty(baseTime) {
    // Eco driving adds 15-20% to trip time
    return baseTime * 0.18; // 18% average increase
  }
}

module.exports = new EcoMode();
