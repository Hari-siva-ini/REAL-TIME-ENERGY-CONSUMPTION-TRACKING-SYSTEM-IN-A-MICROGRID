import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import io from 'socket.io-client';

const ESP32Graph = () => {
  const [data, setData] = useState([]);
  const [currentReading, setCurrentReading] = useState({ voltage: 0, current: 0, power: 0, energy_wh: 0 });
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = io(process.env.REACT_APP_SERVER_URL || (process.env.REACT_APP_API_URL || window.location.origin));

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('powerDataUpdate', (newData) => {
      setCurrentReading(newData);
      setData(prev => [...prev.slice(-19), {
        time: new Date().toLocaleTimeString(),
        voltage: newData.voltage,
        current: newData.current,
        power: newData.power,
        energy: newData.energy_wh
      }]);
    });

    // Fetch initial data
    fetch((process.env.REACT_APP_API_URL || '') + '/api/readings')
      .then(res => res.json())
      .then(readings => {
        if (readings.length > 0) {
          setCurrentReading(readings[0]);
          setData(readings.slice(0, 20).reverse().map(r => ({
            time: new Date(r.timestamp).toLocaleTimeString(),
            voltage: r.voltage,
            current: r.current,
            power: r.power,
            energy: r.energy_wh
          })));
        }
      });

    return () => socket.close();
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">ESP32 Power Monitor</h2>
        <div className={`px-3 py-1 rounded-full text-sm ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {/* Current Values */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-blue-500 text-white p-4 rounded-lg">
          <div className="text-2xl font-bold">{currentReading.voltage.toFixed(1)}V</div>
          <div className="text-sm">Voltage</div>
        </div>
        <div className="bg-green-500 text-white p-4 rounded-lg">
          <div className="text-2xl font-bold">{currentReading.current.toFixed(3)}A</div>
          <div className="text-sm">Current</div>
        </div>
        <div className="bg-purple-500 text-white p-4 rounded-lg">
          <div className="text-2xl font-bold">{currentReading.power.toFixed(2)}W</div>
          <div className="text-sm">Power</div>
        </div>
        <div className="bg-orange-500 text-white p-4 rounded-lg">
          <div className="text-2xl font-bold">{currentReading.energy_wh.toFixed(2)}Wh</div>
          <div className="text-sm">Energy</div>
        </div>
      </div>

      {/* Power Graph */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Power Consumption</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="power" stroke="#8b5cf6" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Voltage & Current Graph */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Voltage & Current</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="voltage" stroke="#3b82f6" strokeWidth={2} name="Voltage (V)" />
            <Line type="monotone" dataKey="current" stroke="#10b981" strokeWidth={2} name="Current (A)" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ESP32Graph;