/**
 * Emergency Mode (Low Battery Mode)
 * 
 * Objective: Reach nearest charging station ASAP
 * 
 * Strategy:
 * - Ignore cost, time, comfort considerations
 * - Select nearest reachable charging station
 * - Immediate rerouting to closest station
 * - Maximum range extension techniques
 * - Direct route to nearest station
 * - No optimization - pure survival mode
 */

const routingService = require('../routingService');
const feasibilityAnalyzer = require('../feasibilityAnalyzer');

class EmergencyMode {
  constructor() {
    this.modeName = 'Emergency';
    this.priority = 'immediate_charging';
    this.EMERGENCY_BUFFER = 0.05; // Only 5% safety buffer in emergency
  }

  /**
   * Optimize route for emergency (nearest station)
   * @param {Object} tripData - Trip parameters
   * @param {Object} feasibility - Feasibility analysis result
   * @param {Array} chargingStations - Available charging stations
   * @param {Object} baseRoute - Base route from start to end
   * @returns {Object} Emergency route to nearest station
   */
  async optimize(tripData, feasibility, chargingStations, baseRoute) {
    console.log('\n=== EMERGENCY MODE OPTIMIZATION ===');
    console.log('⚠️  LOW BATTERY - FINDING NEAREST CHARGING STATION');

    const { vehicleEfficiency, batteryCapacityKWh = 60, batteryPercentage } = tripData;
    
    const currentBatteryKWh = (batteryPercentage / 100) * batteryCapacityKWh;
    const maxRange = currentBatteryKWh * vehicleEfficiency;
    const emergencyRange = maxRange * (1 - this.EMERGENCY_BUFFER);

    console.log(`Emergency Range: ${emergencyRange.toFixed(2)} km`);

    // Find nearest reachable station
    const nearestStation = this.findNearestStation(
      tripData,
      chargingStations,
      emergencyRange,
      baseRoute
    );

    if (!nearestStation) {
      throw new Error('CRITICAL: No charging station within range! Vehicle may become stranded.');
    }

    // Calculate emergency route to nearest station
    const startCoords = {
      latitude: baseRoute.geometry.coordinates[0][1],
      longitude: baseRoute.geometry.coordinates[0][0]
    };

    const stationCoords = {
      latitude: nearestStation.latitude,
      longitude: nearestStation.longitude
    };

    const emergencyRoute = await routingService.calculateRoute(
      startCoords,
      stationCoords
    );

    // Calculate time to station
    const distanceToStation = emergencyRoute.distance;
    const timeToStation = emergencyRoute.duration;

    // Calculate emergency charging
    const energyOnArrival = currentBatteryKWh - (distanceToStation / vehicleEfficiency);
    const criticalLevel = energyOnArrival < (batteryCapacityKWh * 0.10);
    
    // Charge to safe level (at least 50%)
    const targetCharge = batteryCapacityKWh * 0.50;
    const energyNeeded = targetCharge - energyOnArrival;
    const chargingTime = feasibilityAnalyzer.calculateChargingTime(
      energyNeeded,
      nearestStation.powerKW
    );

    const emergencyStop = {
      stationId: nearestStation._id,
      stationName: nearestStation.name,
      latitude: nearestStation.latitude,
      longitude: nearestStation.longitude,
      chargerType: nearestStation.chargerType,
      powerKW: nearestStation.powerKW,
      distanceFromStart: distanceToStation,
      chargingTime: chargingTime,
      energyToCharge: energyNeeded,
      estimatedBatteryOnArrival: (energyOnArrival / batteryCapacityKWh) * 100,
      reason: 'EMERGENCY: Nearest reachable station',
      critical: criticalLevel
    };

    return {
      mode: 'emergency',
      route: emergencyRoute,
      totalDistance: distanceToStation,
      totalTime: timeToStation + chargingTime,
      drivingTime: timeToStation,
      chargingTime: chargingTime,
      waitingTime: 0, // No time for waiting in emergency
      chargingStops: [emergencyStop],
      energyConsumed: distanceToStation / vehicleEfficiency,
      batteryOnArrival: (energyOnArrival / batteryCapacityKWh) * 100,
      riskLevel: criticalLevel ? 'high' : 'medium',
      emergency: true,
      warning: criticalLevel ? 
        'CRITICAL BATTERY LEVEL - Reduce speed and disable all non-essential systems' :
        'LOW BATTERY - Proceed to nearest charging station immediately',
      reason: `Emergency reroute to nearest station (${distanceToStation.toFixed(1)}km away)`
    };
  }

  /**
   * Find nearest reachable charging station
   * @param {Object} tripData - Trip parameters
   * @param {Array} stations - Available stations
   * @param {Number} maxReachableDistance - Maximum reachable distance
   * @param {Object} baseRoute - Original route
   * @returns {Object|null} Nearest station or null
   */
  findNearestStation(tripData, stations, maxReachableDistance, baseRoute) {
    // Get start coordinates
    const startLat = baseRoute.geometry.coordinates[0][1];
    const startLng = baseRoute.geometry.coordinates[0][0];

    // Calculate distance to each station
    const stationsWithDistance = stations
      .filter(s => s.availability !== 'Out of Service')
      .map(station => {
        const distance = routingService.haversineDistance(
          { latitude: startLat, longitude: startLng },
          { latitude: station.latitude, longitude: station.longitude }
        );

        return {
          ...station,
          distanceFromStart: distance
        };
      })
      .filter(s => s.distanceFromStart <= maxReachableDistance)
      .sort((a, b) => a.distanceFromStart - b.distanceFromStart);

    if (stationsWithDistance.length === 0) {
      console.error('⚠️  CRITICAL: No stations within emergency range!');
      return null;
    }

    const nearest = stationsWithDistance[0];
    console.log(`✓ Nearest station: ${nearest.name} (${nearest.distanceFromStart.toFixed(1)}km)`);
    
    return nearest;
  }

  /**
   * Calculate battery level on arrival at station
   * @param {Number} currentBattery - Current battery in kWh
   * @param {Number} distance - Distance to station
   * @param {Number} efficiency - Vehicle efficiency
   * @returns {Number} Battery percentage on arrival
   */
  calculateBatteryOnArrival(currentBattery, distance, efficiency) {
    const energyUsed = distance / efficiency;
    const remainingEnergy = currentBattery - energyUsed;
    return Math.max(0, remainingEnergy);
  }

  /**
   * Provide emergency driving tips
   * @param {Number} batteryPercent - Current battery percentage
   * @returns {Array} Emergency driving tips
   */
  getEmergencyTips(batteryPercent) {
    const tips = [
      'Reduce speed to 60-70 km/h for maximum range',
      'Turn off air conditioning and heating',
      'Disable non-essential electronics',
      'Use eco/range mode if available',
      'Avoid rapid acceleration and braking',
      'Follow the GPS route precisely'
    ];

    if (batteryPercent < 10) {
      tips.unshift('⚠️  CRITICAL: Consider calling roadside assistance');
      tips.unshift('⚠️  CRITICAL: Avoid highway speeds');
    }

    return tips;
  }

  /**
   * Check if emergency mode should be activated
   * @param {Number} batteryPercent - Current battery percentage
   * @param {Number} distanceToDestination - Distance remaining
   * @param {Number} estimatedRange - Estimated range
   * @returns {Boolean} Whether emergency mode is needed
   */
  shouldActivateEmergency(batteryPercent, distanceToDestination, estimatedRange) {
    // Activate emergency mode if:
    // 1. Battery below 15%, OR
    // 2. Remaining distance > estimated range, OR
    // 3. Battery below 25% and distance > 80% of range
    
    if (batteryPercent < 15) return true;
    if (distanceToDestination > estimatedRange) return true;
    if (batteryPercent < 25 && distanceToDestination > estimatedRange * 0.8) return true;

    return false;
  }
}

module.exports = new EmergencyMode();
