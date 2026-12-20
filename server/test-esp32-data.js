// Test script to simulate ESP32 sending data for 4 loads
const axios = require('axios');

const SERVER_URL = 'http://localhost:5000';

// Load configurations with typical power ratings
const loads = {
  load1: { name: 'LED Bulb', minPower: 8, maxPower: 12, voltage: 230 },
  load2: { name: 'Mobile Charger', minPower: 15, maxPower: 25, voltage: 230 },
  load3: { name: 'Fan', minPower: 45, maxPower: 75, voltage: 230 },
  load4: { name: 'Other Load', minPower: 20, maxPower: 100, voltage: 230 }
};

let energyCounters = {
  load1: 0,
  load2: 0,
  load3: 0,
  load4: 0
};

function generateReading(device, config) {
  // Randomly turn loads on/off (80% chance of being on)
  const isOn = Math.random() > 0.2;
  
  if (!isOn) {
    return {
      device,
      voltage: 0,
      current: 0,
      power: 0,
      energy_wh: energyCounters[device]
    };
  }

  // Generate realistic power consumption
  const power = config.minPower + Math.random() * (config.maxPower - config.minPower);
  const voltage = config.voltage + (Math.random() - 0.5) * 10; // ±5V variation
  const current = power / voltage;
  
  // Accumulate energy (assuming 5-second intervals)
  energyCounters[device] += (power * 5) / 3600; // Convert to Wh
  
  return {
    device,
    voltage: parseFloat(voltage.toFixed(2)),
    current: parseFloat(current.toFixed(3)),
    power: parseFloat(power.toFixed(2)),
    energy_wh: parseFloat(energyCounters[device].toFixed(2))
  };
}

async function sendReading(reading) {
  try {
    const response = await axios.post(`${SERVER_URL}/api/readings`, reading);
    console.log(`✅ ${reading.device}: ${reading.power}W, Energy: ${reading.energy_wh}Wh`);
  } catch (error) {
    console.error(`❌ Error sending ${reading.device}:`, error.message);
  }
}

async function simulateESP32() {
  console.log('🚀 Starting ESP32 simulation for 4 loads...');
  console.log('📊 Sending data every 5 seconds');
  console.log('🌐 Dashboard: http://localhost:5000/energy-dashboard.html');
  
  setInterval(async () => {
    // Send readings for all 4 loads
    for (const [device, config] of Object.entries(loads)) {
      const reading = generateReading(device, config);
      await sendReading(reading);
    }
    console.log('---');
  }, 5000); // Send every 5 seconds
}

// Start simulation
simulateESP32();

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping ESP32 simulation...');
  process.exit(0);
});