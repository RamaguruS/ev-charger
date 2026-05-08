/**
 * Seed Database Script
 *
 * Populates MongoDB with charging station data
 */

require('dotenv').config();

const mongoose = require('mongoose');
const ChargingStation = require('../models/ChargingStation');
const stationsData = require('../data/chargingStations.json');

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);

    console.log('✅ Connected to MongoDB');

    // Clear existing stations
    await ChargingStation.deleteMany({});
    console.log('🗑 Cleared existing charging stations');

    // Convert JSON data into GeoJSON format
    const formattedStations = stationsData.map((station) => ({
      ...station,

      location: {
        type: 'Point',
        coordinates: [station.longitude, station.latitude],
      },
    }));

    // Insert formatted stations
    const stations = await ChargingStation.insertMany(formattedStations);

    console.log(`✅ Inserted ${stations.length} charging stations`);

    // Display charger type summary
    const typeCounts = await ChargingStation.aggregate([
      {
        $group: {
          _id: '$chargerType',
          count: { $sum: 1 },
        },
      },
    ]);

    console.log('\n⚡ Charging Stations by Type:');

    typeCounts.forEach((type) => {
      console.log(`   ${type._id}: ${type.count}`);
    });

    // Display city summary
    const cityCounts = await ChargingStation.aggregate([
      {
        $group: {
          _id: '$city',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    console.log('\n🏙 Top Cities by Station Count:');

    cityCounts.slice(0, 5).forEach((city) => {
      console.log(`   ${city._id}: ${city.count}`);
    });

    console.log('\n🎉 Database seeded successfully!');

    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding database:', error);

    process.exit(1);
  }
};

seedDatabase();