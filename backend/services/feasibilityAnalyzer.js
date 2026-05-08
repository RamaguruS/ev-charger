/**
 * Core Feasibility Analyzer
 * 
 * This module is independent and runs BEFORE any mode-specific optimization.
 * It determines whether a trip is physically possible given the vehicle's
 * battery capacity, efficiency, and available charging infrastructure.
 * 
 * Rules:
 * 1. Calculate vehicle range from current battery
 * 2. Check if vehicle can reach destination directly
 * 3. If not, check if it can reach at least one charging station
 * 4. Identify all candidate charging stations along the route
 * 5. Return feasibility status with candidate stations
 */

class FeasibilityAnalyzer {
  constructor() {
    this.SAFETY_BUFFER = 0.1; // 10% safety margin
  }

  /**
   * Analyze trip feasibility
   * @param {Object} tripData - Trip parameters
   * @param {Array} chargingStations - Available charging stations
   * @param {Number} routeDistance - Total route distance in km
   * @returns {Object} Feasibility result
   */
  analyze(tripData, chargingStations, routeDistance, environment = null) {
    const {
      batteryPercentage,
      vehicleEfficiency,
      batteryCapacityKWh = 60,
      sourceLat,
      sourceLng
    } = tripData;

    // Calculate current battery energy (kWh)
    let currentBatteryKWh = (batteryPercentage / 100) * batteryCapacityKWh;

    // Apply Environmental Factors
    let effectiveEfficiency = vehicleEfficiency;
    let envReasons = [];
    let elevationCostKWh = 0;

    if (environment && environment.weatherImpact) {
      effectiveEfficiency *= environment.weatherImpact.factor;
      if (environment.weatherImpact.factor < 1.0) {
        envReasons.push(environment.weatherImpact.reason);
      }
    }

    if (environment && environment.elevation) {
      // Calculate elevation energy cost (gain costs energy, loss regenerates)
      elevationCostKWh = (environment.elevation.totalGainMeters * 0.005) 
                        - (environment.elevation.totalLossMeters * 0.003);
      if (elevationCostKWh > 0) {
        envReasons.push(`Elevation gain of ${Math.round(environment.elevation.totalGainMeters)}m requires ${elevationCostKWh.toFixed(2)} kWh`);
      }
    }

    // Calculate energy available for driving (after accounting for elevation)
    const energyAvailableForDriving = Math.max(0, currentBatteryKWh - Math.max(0, elevationCostKWh));

    // Calculate maximum range (km)
    const maxRange = energyAvailableForDriving * effectiveEfficiency;

    // Calculate usable range with safety buffer
    const usableRange = maxRange * (1 - this.SAFETY_BUFFER);

    console.log('Feasibility Analysis:');
    console.log(`  Initial Battery: ${currentBatteryKWh.toFixed(2)} kWh`);
    if (elevationCostKWh > 0) {
      console.log(`  Elevation Energy Cost: ${elevationCostKWh.toFixed(2)} kWh`);
      console.log(`  Available for Driving: ${energyAvailableForDriving.toFixed(2)} kWh`);
    }
    console.log(`  Effective Efficiency: ${effectiveEfficiency.toFixed(2)} km/kWh`);
    console.log(`  Max Range: ${maxRange.toFixed(2)} km`);
    console.log(`  Usable Range: ${usableRange.toFixed(2)} km`);
    console.log(`  Route Distance: ${routeDistance.toFixed(2)} km`);

    // Case 1: Can reach destination directly
    if (usableRange >= routeDistance) {
      return {
        feasible: true,
        reason: 'direct',
        message: 'Trip is feasible - can reach destination without charging',
        environmentalImpact: envReasons.join(', '),
        maxRange,
        usableRange,
        routeDistance,
        chargingRequired: false,
        candidateStations: [],
        environment
      };
    }

    // Case 2: Cannot reach directly - check for charging stations
    const reachableStations = this.findReachableStations(
      tripData,
      chargingStations,
      usableRange
    );

    if (reachableStations.length === 0) {
      return {
        feasible: false,
        reason: 'no_stations',
        message: 'Trip is not feasible - no charging stations within range',
        environmentalImpact: envReasons.join(', '),
        maxRange,
        usableRange,
        routeDistance,
        chargingRequired: true,
        candidateStations: [],
        environment
      };
    }

    // Case 3: Charging stations available
    const chargeNeededAt = usableRange * 0.85; // Charge at 85% of usable range

    return {
      feasible: true,
      reason: 'charging_available',
      message: `Trip is feasible with charging - ${reachableStations.length} stations available`,
      environmentalImpact: envReasons.join(', '),
      maxRange,
      usableRange,
      routeDistance,
      chargingRequired: true,
      chargeNeededAt,
      candidateStations: reachableStations,
      estimatedCharges: Math.ceil((routeDistance - usableRange) / (maxRange * 0.8)),
      environment
    };
  }

  /**
   * Find charging stations within vehicle range
   * @param {Object} tripData - Trip parameters
   * @param {Array} allStations - All available stations
   * @param {Number} maxRange - Maximum reachable distance
   * @returns {Array} Reachable stations sorted by distance
   */
  findReachableStations(tripData, allStations, maxRange) {
    const { sourceLat, sourceLng } = tripData;

    // If coordinates not provided, fallback to availability-only filter
    if (!sourceLat || !sourceLng) {
      console.warn('⚠️  Source coordinates not provided - using all available stations');
      return allStations
        .filter(station => station.availability === 'Available')
        .map(station => ({
          id: station._id,
          name: station.name,
          latitude: station.latitude,
          longitude: station.longitude,
          chargerType: station.chargerType,
          powerKW: station.powerKW,
          reliability: station.reliability,
          city: station.city,
          distanceFromSource: 0 // Unknown distance
        }));
    }

    // Filter stations within range and calculate distances
    const stationsWithDistance = allStations
      .filter(station => station.availability === 'Available')
      .map(station => {
        const distance = this.haversineDistance(
          sourceLat,
          sourceLng,
          station.latitude,
          station.longitude
        );

        return {
          id: station._id,
          name: station.name,
          latitude: station.latitude,
          longitude: station.longitude,
          chargerType: station.chargerType,
          powerKW: station.powerKW,
          reliability: station.reliability,
          city: station.city,
          distanceFromSource: distance
        };
      })
      .filter(station => station.distanceFromSource <= maxRange)
      .sort((a, b) => a.distanceFromSource - b.distanceFromSource);

    console.log(`  Found ${stationsWithDistance.length} reachable stations within ${maxRange.toFixed(1)}km`);

    return stationsWithDistance;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * @param {Number} lat1 - Latitude of point 1
   * @param {Number} lon1 - Longitude of point 1
   * @param {Number} lat2 - Latitude of point 2
   * @param {Number} lon2 - Longitude of point 2
   * @returns {Number} Distance in kilometers
   */
  haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c; // Distance in km
  }

  /**
   * Convert degrees to radians
   * @param {Number} degrees - Angle in degrees
   * @returns {Number} Angle in radians
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Calculate charging time required
   * @param {Number} energyNeeded - Energy to charge in kWh
   * @param {Number} chargerPowerKW - Charger power in kW
   * @returns {Number} Charging time in minutes
   */
  calculateChargingTime(energyNeeded, chargerPowerKW) {
    // Charging time = Energy / Power (in hours)
    const chargingTimeHours = energyNeeded / chargerPowerKW;
    
    // Account for charging efficiency loss (~85% efficiency)
    // Actual time = theoretical time / efficiency
    const chargingEfficiency = 0.85;
    const actualTimeHours = chargingTimeHours / chargingEfficiency;
    
    // Convert to minutes and round up
    return Math.ceil(actualTimeHours * 60);
  }

  /**
   * Calculate energy consumption for a given distance
   * @param {Number} distance - Distance in km
   * @param {Number} efficiency - Vehicle efficiency in km/kWh
   * @returns {Number} Energy consumed in kWh
   */
  calculateEnergyConsumption(distance, efficiency) {
    return distance / efficiency;
  }

  /**
   * Calculate remaining battery after traveling a distance
   * @param {Number} currentBatteryKWh - Current battery in kWh
   * @param {Number} distance - Distance to travel in km
   * @param {Number} efficiency - Vehicle efficiency in km/kWh
   * @returns {Number} Remaining battery in kWh
   */
  calculateRemainingBattery(currentBatteryKWh, distance, efficiency) {
    const energyConsumed = this.calculateEnergyConsumption(distance, efficiency);
    return Math.max(0, currentBatteryKWh - energyConsumed);
  }

  /**
   * Calculate battery percentage
   * @param {Number} batteryKWh - Battery energy in kWh
   * @param {Number} batteryCapacityKWh - Total battery capacity in kWh
   * @returns {Number} Battery percentage (0-100)
   */
  calculateBatteryPercentage(batteryKWh, batteryCapacityKWh = 60) {
    return Math.min(100, Math.max(0, (batteryKWh / batteryCapacityKWh) * 100));
  }

  /**
   * Validate trip parameters
   * @param {Object} tripData - Trip parameters
   * @returns {Object} Validation result
   */
  validateTripData(tripData) {
    const errors = [];

    if (!tripData.batteryPercentage || tripData.batteryPercentage < 0 || tripData.batteryPercentage > 100) {
      errors.push('Battery percentage must be between 0 and 100');
    }

    if (!tripData.vehicleEfficiency || tripData.vehicleEfficiency <= 0) {
      errors.push('Vehicle efficiency must be greater than 0');
    }

    if (!tripData.fromCity || !tripData.toCity) {
      errors.push('Source and destination cities are required');
    }

    if (tripData.batteryCapacityKWh && tripData.batteryCapacityKWh <= 0) {
      errors.push('Battery capacity must be greater than 0');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Calculate optimal charging strategy
   * @param {Number} currentBatteryKWh - Current battery in kWh
   * @param {Number} distanceToDestination - Remaining distance in km
   * @param {Number} efficiency - Vehicle efficiency in km/kWh
   * @param {Number} batteryCapacityKWh - Total battery capacity in kWh
   * @returns {Object} Charging recommendation
   */
  calculateOptimalCharge(currentBatteryKWh, distanceToDestination, efficiency, batteryCapacityKWh = 60) {
    const energyNeededForTrip = this.calculateEnergyConsumption(distanceToDestination, efficiency);
    const safetyBuffer = batteryCapacityKWh * 0.15; // 15% buffer
    const targetEnergy = energyNeededForTrip + safetyBuffer;
    const chargeNeeded = Math.max(0, targetEnergy - currentBatteryKWh);

    return {
      energyNeeded: chargeNeeded,
      targetBatteryLevel: Math.min(batteryCapacityKWh, targetEnergy),
      targetPercentage: Math.min(100, (targetEnergy / batteryCapacityKWh) * 100),
      isChargingRequired: chargeNeeded > 0
    };
  }
}

module.exports = new FeasibilityAnalyzer();