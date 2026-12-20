// ------------------------- server.js -------------------------
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const server = http.createServer(app);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || true;
const io = socketIo(server, {
  cors: { origin: CLIENT_ORIGIN, methods: ["GET", "POST"], credentials: true }
});

// Middleware
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ------------------ MongoDB Connection ------------------
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/energyDB';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB successfully'))
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

// ------------------ Mongoose Schema ------------------
const PowerDataSchema = new mongoose.Schema({
  deviceId: String,           // ESP32_1 or ESP32_2
  loads: [
    {
      loadId: Number,         // 1-4
      voltage: Number,
      current: Number,
      power: Number,
      energy_wh: Number
    }
  ],
  timestamp: { type: Date, default: Date.now }
});

const PowerData = mongoose.model('PowerData', PowerDataSchema);

// ------------------ ESP32 Data POST Route ------------------
app.post("/api/readings", async (req, res) => {
  try {
    const { deviceId, loads } = req.body;

    if (!deviceId || !loads || !Array.isArray(loads)) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    const reading = new PowerData({ deviceId, loads });
    await reading.save();

    // Convert to frontend format and emit
    loads.forEach(load => {
      const frontendData = {
        device: deviceId,
        voltage: load.voltage,
        current: load.current,
        power: load.power,
        energy_wh: load.energy_wh,
        timestamp: new Date()
      };
      io.emit('powerDataUpdate', frontendData);
    });

    console.log(`📥 ${deviceId} Reading Saved: ${JSON.stringify(loads)}`);
    res.status(201).json({ message: "Saved", data: reading });
  } catch (error) {
    console.error("❌ Error saving ESP32 reading:", error);
    res.status(500).json({ error: error.message });
  }
});

// ------------------ Get latest readings ------------------
app.get("/api/readings", async (req, res) => {
  try {
    const readings = await PowerData.find().sort({ timestamp: -1 }).limit(50);
    
    // Convert to frontend format
    const frontendReadings = [];
    readings.forEach(reading => {
      reading.loads.forEach(load => {
        frontendReadings.push({
          device: reading.deviceId,
          voltage: load.voltage,
          current: load.current,
          power: load.power,
          energy_wh: load.energy_wh,
          timestamp: reading.timestamp
        });
      });
    });
    
    res.json(frontendReadings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ------------------ API for Dashboard (Device Status) ------------------
app.get("/api/devices", async (req, res) => {
  try {
    const devices = await PowerData.aggregate([
      { $group: { _id: "$deviceId", lastActive: { $max: "$timestamp" } } },
      { $project: { deviceId: "$_id", lastActive: 1, isOnline: { $gte: ["$lastActive", new Date(Date.now() - 30000)] } } }
    ]);
    res.json(devices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ------------------ API for Energy Consumption ------------------
app.get("/api/energy-consumption", async (req, res) => {
  try {
    const consumption = await PowerData.aggregate([
      { $unwind: "$loads" },
      { $group: { _id: { deviceId: "$deviceId", loadId: "$loads.loadId" }, totalEnergy: { $sum: "$loads.energy_wh" }, avgPower: { $avg: "$loads.power" } } }
    ]);
    res.json(consumption);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ------------------ API for Users ------------------
app.get("/api/users", async (req, res) => {
  try {
    const users = await PowerData.aggregate([
      { $group: { _id: "$deviceId", totalEnergy: { $sum: { $sum: "$loads.energy_wh" } }, loadCount: { $sum: { $size: "$loads" } } } },
      { $project: { userName: "$_id", userType: "Home", numberOfLoads: 4, totalEnergyConsumed: "$totalEnergy", totalWorkingTime: 24 } }
    ]);
    console.log(users);
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ------------------ API for Solar Energy ------------------
app.get("/api/solar", async (req, res) => {
  try {
    const solarData = {
      currentProduction: Math.random() * 500 + 100,
      dailyProduction: Math.random() * 25 + 10,
      efficiency: Math.random() * 20 + 80,
      history: Array.from({ length: 24 }, (_, i) => ({ hour: i, production: Math.random() * 400 + 50 }))
    };
    res.json(solarData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ------------------ CSV Export ------------------
app.get('/api/export-bill/:device', async (req, res) => {
  try {
    const { device } = req.params;
    const data = await PowerData.find({ deviceId: device }).sort({ timestamp: -1 });
    let csv = 'Timestamp,Device,Load,Voltage,Current,Power,Energy\n';
    data.forEach(row => {
      row.loads.forEach(load => {
        csv += `${row.timestamp},${row.deviceId},Load${load.loadId},${load.voltage},${load.current},${load.power},${load.energy_wh}\n`;
      });
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${device}-bill.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ------------------ Socket.io ------------------
io.on('connection', (socket) => {
  console.log('Client connected via Socket.io');
  socket.on('disconnect', () => console.log('Client disconnected'));
});

// ------------------ Serve React build (single-service deploy) ------------------
const buildPath = path.join(__dirname, '..', 'build');
app.use(express.static(buildPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
  res.sendFile(path.join(buildPath, 'index.html'), (err) => {
    if (err) next();
  });
});

// ------------------ Start Server ------------------
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
