import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import io from 'socket.io-client';

const ESP32Monitor = () => {
  const [currentData, setCurrentData] = useState({
    voltage: 0,
    current: 0,
    power: 0,
    energy_wh: 0,
    device: 'home'
  });
  const [historicalData, setHistoricalData] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const newSocket = io(process.env.REACT_APP_SERVER_URL || (process.env.REACT_APP_API_URL || window.location.origin));
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to server');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from server');
    });

    newSocket.on('powerDataUpdate', (data) => {
      console.log('Received ESP32 data:', data);
      setCurrentData({
        voltage: data.voltage || 0,
        current: data.current || 0,
        power: data.power || 0,
        energy_wh: data.energy_wh || 0,
        device: data.device || 'home'
      });

      // Add to historical data (keep last 50 readings)
      setHistoricalData(prev => {
        const newData = [...prev, {
          ...data,
          time: new Date(data.timestamp).toLocaleTimeString()
        }].slice(-50);
        return newData;
      });
    });

    // Fetch initial data
    fetchInitialData();

    return () => {
      newSocket.close();
    };
  }, []);

  const fetchInitialData = async () => {
    try {
      const response = await fetch((process.env.REACT_APP_API_URL || '') + '/api/readings');
      const data = await response.json();
      if (data.length > 0) {
        const latest = data[0];
        setCurrentData({
          voltage: latest.voltage || 0,
          current: latest.current || 0,
          power: latest.power || 0,
          energy_wh: latest.energy_wh || 0,
          device: latest.device || 'home'
        });

        const formatted = data.slice(0, 20).reverse().map(item => ({
          ...item,
          time: new Date(item.timestamp).toLocaleTimeString()
        }));
        setHistoricalData(formatted);
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
    }
  };

  const getStatusColor = () => {
    if (!isConnected) return 'bg-red-500';
    if (currentData.power > 100) return 'bg-yellow-500';
    if (currentData.power > 0) return 'bg-green-500';
    return 'bg-gray-500';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-800">ESP32 Power Monitor</h2>
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${getStatusColor()}`}></div>
          <span className="text-sm font-medium">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Current Readings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Voltage</p>
              <p className="text-3xl font-bold">{currentData.voltage.toFixed(1)}</p>
              <p className="text-blue-100 text-sm">Volts</p>
            </div>
            <div className="text-4xl opacity-80">⚡</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Current</p>
              <p className="text-3xl font-bold">{currentData.current.toFixed(3)}</p>
              <p className="text-green-100 text-sm">Amps</p>
            </div>
            <div className="text-4xl opacity-80">🔌</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Power</p>
              <p className="text-3xl font-bold">{currentData.power.toFixed(2)}</p>
              <p className="text-purple-100 text-sm">Watts</p>
            </div>
            <div className="text-4xl opacity-80">💡</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Energy</p>
              <p className="text-3xl font-bold">{currentData.energy_wh.toFixed(2)}</p>
              <p className="text-orange-100 text-sm">Wh</p>
            </div>
            <div className="text-4xl opacity-80">📊</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-xl font-semibold mb-4 text-gray-800">Power Consumption</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={historicalData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="power" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-xl font-semibold mb-4 text-gray-800">Voltage & Current</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={historicalData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="voltage" 
                stroke="#3b82f6" 
                strokeWidth={2}
                name="Voltage (V)"
              />
              <Line 
                type="monotone" 
                dataKey="current" 
                stroke="#10b981" 
                strokeWidth={2}
                name="Current (A)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Energy Chart */}
      <div className="bg-white p-6 rounded-xl shadow-lg">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">Energy Consumption Over Time</h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={historicalData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Area 
              type="monotone" 
              dataKey="energy_wh" 
              stroke="#f59e0b" 
              fill="#fbbf24" 
              fillOpacity={0.3}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Device Info */}
      <div className="bg-white p-6 rounded-xl shadow-lg">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">Device Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-semibold">📱</span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Device</p>
              <p className="font-semibold">{currentData.device}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600 font-semibold">🔄</span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="font-semibold">{isConnected ? 'Online' : 'Offline'}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <span className="text-purple-600 font-semibold">📊</span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Readings</p>
              <p className="font-semibold">{historicalData.length}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ESP32Monitor;