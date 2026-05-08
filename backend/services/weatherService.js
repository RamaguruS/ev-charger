/**
 * Real-time Weather Service (Mock/API)
 * 
 * Fetches weather conditions and calculates their impact on battery efficiency.
 */

class WeatherService {
  constructor() {
    this.OPTIMAL_TEMP = 22; // Celsius
  }

  /**
   * Retrieves weather data for the route
   * @param {Object} startCoords 
   * @param {Object} endCoords 
   * @returns {Object} Current weather conditions
   */
  async getRouteWeather(startCoords, endCoords) {
    // In a real app we'd call OpenWeather API
    // Mocking weather conditions
    
    const conditions = ['Clear', 'Rain', 'Snow', 'Extreme Heat'];
    const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
    
    let temp = 22;
    if (randomCondition === 'Snow') temp = -5;
    if (randomCondition === 'Extreme Heat') temp = 38;
    if (randomCondition === 'Rain') temp = 15;

    return {
      temperature: temp, 
      condition: randomCondition,
      message: `Weather: ${randomCondition}, ${temp}°C`
    };
  }

  /**
   * Calculates efficiency multiplier penalty based on weather
   * Returns a factor where 1.0 is no penalty, 0.8 is 20% loss
   * @param {Object} weather 
   * @returns {Object} { factor: Number, reason: String }
   */
  calculateEfficiencyFactor(weather) {
    let factor = 1.0;
    let reasons = [];

    // Temperature penalty (Heating/AC)
    if (weather.temperature < 10) {
      // Cold weather drains battery fast for heating
      factor *= 0.85; 
      reasons.push('Cold weather heating');
    } else if (weather.temperature > 30) {
      // Very hot weather requires AC
      factor *= 0.90;
      reasons.push('Heavy AC usage');
    }

    // Road friction penalty
    if (weather.condition === 'Rain') {
      factor *= 0.95;
      reasons.push('Wet road friction');
    } else if (weather.condition === 'Snow') {
      factor *= 0.88;
      reasons.push('Snow road friction');
    }

    return {
      factor: factor,
      reason: reasons.length > 0 ? reasons.join(' & ') : 'Optimal conditions'
    };
  }
}

module.exports = new WeatherService();
