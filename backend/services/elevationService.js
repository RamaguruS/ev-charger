/**
 * True Elevation Service (Mock/API)
 * 
 * Fetches elevation data for a given route and calculates climbing cost
 * and regenerative braking savings.
 */

class ElevationService {
  constructor() {
    this.GRAVITY_FACTOR_KWH_PER_METER = 0.005; // 0.005 kWh per meter climbed
    this.REGEN_FACTOR_KWH_PER_METER = 0.003;   // 0.003 kWh recovered per meter descended
  }

  /**
   * Retrieves an elevation profile. If an API key is available, it would fetch real data.
   * Here we mock a realistic elevation profile based on coordinates or distance.
   * @param {Object} startCoords 
   * @param {Object} endCoords 
   * @param {Number} distance 
   * @returns {Object} Elevation profile with total gain and loss
   */
  async getElevationProfile(startCoords, endCoords, distanceKm) {
    // In a real app we'd call an Elevation API (e.g., OpenTopography, Google Maps API)
    // For this scenario, we mock an elevation gain based on distance to simulate hills.
    
    // Using a simple pseudo-random generator based on distance
    const seed = distanceKm * 10; 
    let gainMeters = 0;
    let lossMeters = 0;

    if (distanceKm > 0) {
      // Create a hilly profile if distance is large
      gainMeters = (Math.sin(seed) * 200) + (distanceKm * 2); 
      lossMeters = (Math.cos(seed) * 150) + (distanceKm * 1.5);
      
      // Ensure positive values
      gainMeters = Math.max(0, gainMeters);
      lossMeters = Math.max(0, lossMeters);
    }

    return {
      totalGainMeters: gainMeters,
      totalLossMeters: lossMeters,
      chartData: [], // Would contain points for UI visualization
      message: 'Elevation profile analyzed'
    };
  }

  /**
   * Calculates the net energy impact of an elevation profile
   * @param {Number} totalGainMeters 
   * @param {Number} totalLossMeters 
   * @returns {Number} Net energy impact in kWh (positive means more energy needed)
   */
  calculateElevationEnergyImpact(totalGainMeters, totalLossMeters) {
    const energyCost = totalGainMeters * this.GRAVITY_FACTOR_KWH_PER_METER;
    const energyRecovered = totalLossMeters * this.REGEN_FACTOR_KWH_PER_METER;
    return energyCost - energyRecovered;
  }
}

module.exports = new ElevationService();
