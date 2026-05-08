/**
 * Maximum Safety Mode
 *
 * Objective: Maximize trip reliability and safety
 *
 * Strategy:
 * - Maintain minimum battery buffer (20%)
 * - Prefer routes with more charging stations
 * - Select high-reliability stations
 * - Avoid isolated long stretches
 * - Conservative charging approach
 * - More frequent but shorter charging stops
 */

const routingService = require('../routingService');
const feasibilityAnalyzer = require('../feasibilityAnalyzer');

class SafetyMode {
  constructor() {
    this.modeName = 'Maximum Safety';
    this.priority = 'reliability';

    this.MIN_BATTERY_BUFFER = 0.20;
    this.CONSERVATIVE_RANGE_FACTOR = 0.70;
  }

  /**
   * Optimize route for maximum safety
   */
  async optimize(
    tripData,
    feasibility,
    chargingStations,
    baseRoute
  ) {
    console.log('\n=== SAFETY MODE OPTIMIZATION ===');

    const shouldAddSafetyStops = baseRoute.distance > 150;

    // No charging required for short trips
    if (!feasibility.chargingRequired && !shouldAddSafetyStops) {
      return {
        mode: 'safety',

        route: baseRoute,

        totalDistance: baseRoute.distance,

        totalTime: baseRoute.duration,

        drivingTime: baseRoute.duration,

        chargingTime: 0,

        waitingTime: 0,

        chargingStops: [],

        energyConsumed:
          feasibilityAnalyzer.calculateEnergyConsumption(
            baseRoute.distance,
            tripData.vehicleEfficiency
          ),

        riskLevel: 'low',

        reason:
          'Short trip with sufficient battery - no charging required',
      };
    }

    // Select safety charging stations
    const safetyStops = this.selectSafeStations(
      tripData,
      feasibility,
      chargingStations,
      baseRoute
    );

    // Fallback if no safety stations found
    if (
      safetyStops.length === 0 &&
      feasibility.chargingRequired
    ) {
      return {
        mode: 'safety',

        route: baseRoute,

        totalDistance: baseRoute.distance,

        totalTime: baseRoute.duration,

        drivingTime: baseRoute.duration,

        chargingTime: 0,

        waitingTime: 0,

        chargingStops: [],

        energyConsumed:
          feasibilityAnalyzer.calculateEnergyConsumption(
            baseRoute.distance,
            tripData.vehicleEfficiency
          ),

        riskLevel: 'high',

        reason:
          'No reliable charging stations found for safety mode',
      };
    }

    // Route coordinates
    const startCoords = {
      latitude: baseRoute.geometry.coordinates[0][1],
      longitude: baseRoute.geometry.coordinates[0][0],
    };

    const endCoords = {
      latitude:
        baseRoute.geometry.coordinates[
          baseRoute.geometry.coordinates.length - 1
        ][1],

      longitude:
        baseRoute.geometry.coordinates[
          baseRoute.geometry.coordinates.length - 1
        ][0],
    };

    const waypoints = safetyStops.map((stop) => ({
      latitude: stop.latitude,
      longitude: stop.longitude,
    }));

    // Generate optimized route
    const optimizedRoute =
      await routingService.calculateRoute(
        startCoords,
        endCoords,
        waypoints
      );

    // Time calculations
    const chargingTime = safetyStops.reduce(
      (sum, stop) => sum + stop.chargingTime,
      0
    );

    const waitingTime = safetyStops.length * 8;

    const totalTime =
      optimizedRoute.duration +
      chargingTime +
      waitingTime;

    // Risk analysis
    const riskLevel = this.assessRiskLevel(
      safetyStops,
      optimizedRoute.distance
    );

    return {
      mode: 'safety',

      route: optimizedRoute,

      totalDistance: optimizedRoute.distance,

      totalTime,

      drivingTime: optimizedRoute.duration,

      chargingTime,

      waitingTime,

      chargingStops: safetyStops,

      energyConsumed:
        feasibilityAnalyzer.calculateEnergyConsumption(
          optimizedRoute.distance,
          tripData.vehicleEfficiency
        ),

      riskLevel,

      reason: `Safety-optimized with ${safetyStops.length} reliable charging stop(s) and ${Math.round(
        this.MIN_BATTERY_BUFFER * 100
      )}% battery buffer`,
    };
  }

  /**
   * Select safe and reliable charging stations
   */
  selectSafeStations(
    tripData,
    feasibility,
    stations,
    baseRoute
  ) {
    const {
      vehicleEfficiency,
      batteryCapacityKWh = 60,
      batteryPercentage,
    } = tripData;

    // Filter high reliability stations
    let reliableStations = stations.filter(
      (s) =>
        (
          s.reliability ||
          s.reliabilityScore ||
          80
        ) >= 80 &&
        s.availability === 'Available'
    );

    // Relax criteria if too few stations
    if (reliableStations.length < 2) {
      reliableStations = stations.filter(
        (s) => s.availability === 'Available'
      );
    }

    // No stations available
    if (reliableStations.length === 0) {
      console.log(
        'No reliable stations available for safety mode'
      );

      return [];
    }

    // Sort by reliability
    reliableStations.sort(
      (a, b) =>
        (
          b.reliability ||
          b.reliabilityScore ||
          80
        ) -
        (
          a.reliability ||
          a.reliabilityScore ||
          80
        )
    );

    const currentBatteryKWh =
      (batteryPercentage / 100) *
      batteryCapacityKWh;

    const maxRange =
      currentBatteryKWh * vehicleEfficiency;

    // Conservative usable range
    const safeRange =
      maxRange * this.CONSERVATIVE_RANGE_FACTOR;

    const stops = [];

    let distanceCovered = 0;

    let currentBattery = currentBatteryKWh;

    // Add stops conservatively
    while (
      distanceCovered + safeRange <
      baseRoute.distance
    ) {
      const targetDistance =
        distanceCovered + safeRange;

      const stationIndex =
        stops.length %
        reliableStations.length;

      const station =
        reliableStations[stationIndex];

      if (!station) {
        console.log(
          'No station found for safety stop'
        );

        break;
      }

      // Energy calculations
      const energyToNextStop =
        safeRange / vehicleEfficiency;

      const energyNeeded =
        Math.min(
          batteryCapacityKWh * 0.90,
          energyToNextStop +
            batteryCapacityKWh *
              this.MIN_BATTERY_BUFFER
        ) - currentBattery;

      const chargingTime =
        feasibilityAnalyzer.calculateChargingTime(
          Math.max(energyNeeded, 5),
          station.powerKW || 50
        );

      stops.push({
        stationId: station._id,

        stationName: station.name,

        latitude: station.latitude,

        longitude: station.longitude,

        chargerType: station.chargerType,

        powerKW: station.powerKW,

        reliability:
          station.reliability ||
          station.reliabilityScore ||
          80,

        distanceFromStart: targetDistance,

        chargingTime,

        energyToCharge: energyNeeded,

        reason: `High reliability station with safety buffer`,
      });

      distanceCovered = targetDistance;

      currentBattery =
        batteryCapacityKWh * 0.90;
    }

    console.log(
      `Selected ${stops.length} safety stop(s) with high reliability`
    );

    return stops;
  }

  /**
   * Assess trip risk
   */
  assessRiskLevel(stops, totalDistance) {
    if (stops.length === 0) {
      return 'low';
    }

    const avgDistance =
      totalDistance / (stops.length + 1);

    const avgReliability =
      stops.reduce(
        (sum, s) =>
          sum +
          (
            s.reliability ||
            s.reliabilityScore ||
            80
          ),
        0
      ) / stops.length;

    if (
      avgDistance > 200 ||
      avgReliability < 70
    ) {
      return 'high';
    }

    if (
      avgDistance > 150 ||
      avgReliability < 85
    ) {
      return 'medium';
    }

    return 'low';
  }

  /**
   * Check if station is safe
   */
  isSafeStation(
    station,
    nextLegDistance,
    vehicleRange
  ) {
    const requiredRange =
      nextLegDistance *
      (1 + this.MIN_BATTERY_BUFFER);

    return (
      vehicleRange >= requiredRange &&
      (
        station.reliability ||
        station.reliabilityScore ||
        80
      ) >= 75
    );
  }
}

module.exports = new SafetyMode();