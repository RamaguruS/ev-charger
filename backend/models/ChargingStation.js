const mongoose = require('mongoose');

const chargingStationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  latitude: {
    type: Number,
    required: true,
    min: -90,
    max: 90
  },
  longitude: {
    type: Number,
    required: true,
    min: -180,
    max: 180
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    }
  },
  chargerType: {
    type: String,
    enum: ['AC', 'DC Fast', 'DC Ultra Fast', 'Tesla Supercharger'],
    required: true
  },
  powerKW: {
    type: Number,
    required: true,
    min: 0
  },
  availability: {
    type: String,
    enum: ['Available', 'Occupied', 'Out of Service', 'Unknown'],
    default: 'Available'
  },
  reliability: {
    type: Number,
    min: 0,
    max: 100,
    default: 85
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  pricePerKWh: {
    type: Number,
    default: 10
  },
  amenities: [{
    type: String
  }],
  operatingHours: {
    type: String,
    default: '24/7'
  }
}, {
  timestamps: true
});

// Create geospatial index for location-based queries
chargingStationSchema.index({ location: '2dsphere' });

// Pre-save middleware to sync location.coordinates with lat/lng
chargingStationSchema.pre('save', function(next) {
  this.location.coordinates = [this.longitude, this.latitude];
  next();
});

const ChargingStation = mongoose.model('ChargingStation', chargingStationSchema);

module.exports = ChargingStation;
