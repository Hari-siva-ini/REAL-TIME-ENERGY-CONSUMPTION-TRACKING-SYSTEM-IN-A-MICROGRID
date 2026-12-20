const mongoose = require('mongoose');

const powerDataSchema = new mongoose.Schema({
  device: { type: String, required: true, index: true }, // ESP32 device identifier
  voltage: { type: Number, required: true, min: 0 },
  current: { type: Number, required: true, min: 0 },
  power: { type: Number, required: true, min: 0 },
  energy_wh: { type: Number, default: 0, min: 0 }, // Energy in Wh from ESP32
  timestamp: { type: Date, default: Date.now, index: true },
  // Optional fields for web interface
  userId: { type: String, default: 'default' },
  loadId: { type: String, default: 'main' },
  loadName: { type: String, default: 'Main Load' },
  frequency: { type: Number, default: 50 },
  powerFactor: { type: Number, default: 1, min: 0, max: 1 },
  temperature: { type: Number, default: 25 },
  isActive: { type: Boolean, default: true },
  location: { type: String, default: 'home' }
});

// Compound index for efficient queries
powerDataSchema.index({ device: 1, timestamp: -1 });
powerDataSchema.index({ userId: 1, timestamp: -1 });
powerDataSchema.index({ loadId: 1, timestamp: -1 });

// Calculate energy from power and time difference
powerDataSchema.methods.calculateEnergy = function(previousReading) {
  if (!previousReading) return 0;
  const timeDiff = (this.timestamp - previousReading.timestamp) / (1000 * 60 * 60); // hours
  return this.power * timeDiff; // Wh
};

module.exports = mongoose.model('PowerData', powerDataSchema);