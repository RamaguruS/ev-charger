const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  fromCity: {
    type: String,
    required: true
  },
  toCity: {
    type: String,
    required: true
  },
  batteryPercentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  vehicleEfficiency: {
    type: Number,
    required: true,
    min: 0
  },
  batteryCapacityKWh: {
    type: Number,
    default: 60
  },
  mode: {
    type: String,
    enum: ['fastest', 'safety', 'eco', 'emergency', 'infrastructure'],
    required: true
  },
  feasible: {
    type: Boolean,
    required: true
  },
  totalDistance: {
    type: Number
  },
  totalTime: {
    type: Number
  },
  energyConsumed: {
    type: Number
  },
  chargingStops: [{
    stationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChargingStation'
    },
    stationName: String,
    latitude: Number,
    longitude: Number,
    distanceFromStart: Number,
    chargingTime: Number,
    energyToCharge: Number
  }],
  route: {
    type: Object
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high']
  }
}, {
  timestamps: true
});

const Trip = mongoose.model('Trip', tripSchema);

module.exports = Trip;
