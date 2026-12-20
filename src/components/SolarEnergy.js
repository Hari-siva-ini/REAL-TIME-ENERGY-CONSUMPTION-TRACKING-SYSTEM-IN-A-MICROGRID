import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';
const API = process.env.REACT_APP_API_URL || '';

const SolarEnergy = () => {
  const [solarData, setSolarData] = useState({
    currentProduction: 0,
    dailyProduction: 0,
    efficiency: 0,
    status: 'active'
  });
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSolarData();
    const interval = setInterval(fetchSolarData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchSolarData = async () => {
    try {
      const response = await axios.get(API + '/api/solar');
      const data = response.data;
      
      setSolarData({
        currentProduction: data.currentProduction || 0,
        dailyProduction: data.dailyProduction || 0,
        efficiency: data.efficiency || 0,
        status: data.status || 'active'
      });

      // Update chart data (keep last 20 readings)
      setChartData(prev => {
        const newData = [...prev, {
          timestamp: new Date().toLocaleTimeString(),
          production: data.currentProduction || 0,
          efficiency: data.efficiency || 0
        }];
        return newData.slice(-20);
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching solar data:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading solar data...</div>;
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Solar Energy Production</h2>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">Current Production</h3>
          <p className="text-3xl font-bold text-yellow-600">{solarData.currentProduction.toFixed(2)} W</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">Daily Production</h3>
          <p className="text-3xl font-bold text-green-600">{solarData.dailyProduction.toFixed(2)} kWh</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">Efficiency</h3>
          <p className="text-3xl font-bold text-blue-600">{solarData.efficiency.toFixed(1)}%</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">System Status</h3>
          <p className={`text-2xl font-bold ${solarData.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
            {solarData.status.toUpperCase()}
          </p>
        </div>
      </div>

      {/* Solar Production Chart */}
      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <h3 className="text-lg font-semibold mb-4">Real-time Solar Production</h3>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" />
            <YAxis label={{ value: 'Power (W)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="production"
              stroke="#fbbf24"
              strokeWidth={3}
              dot={{ fill: '#fbbf24', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Solar System Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">System Information</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Panel Capacity:</span>
              <span className="font-semibold">5 kW</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Number of Panels:</span>
              <span className="font-semibold">20</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Installation Date:</span>
              <span className="font-semibold">Jan 2024</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Inverter Type:</span>
              <span className="font-semibold">Grid-Tie</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Performance Metrics</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Peak Production Today:</span>
              <span className="font-semibold">{Math.max(...chartData.map(d => d.production), 0).toFixed(2)} W</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Average Efficiency:</span>
              <span className="font-semibold">{solarData.efficiency.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">CO₂ Saved Today:</span>
              <span className="font-semibold">{(solarData.dailyProduction * 0.82).toFixed(2)} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Money Saved Today:</span>
              <span className="font-semibold">₹{(solarData.dailyProduction * 5.5).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SolarEnergy;