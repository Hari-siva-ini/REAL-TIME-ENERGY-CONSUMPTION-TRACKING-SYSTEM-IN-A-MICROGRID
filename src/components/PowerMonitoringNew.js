import React, { useState, useEffect } from 'react';
import axios from 'axios';
const API = process.env.REACT_APP_API_URL || '';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import io from 'socket.io-client';

const PowerMonitoringNew = () => {
  const [powerData, setPowerData] = useState([]);
  const [currentReadings, setCurrentReadings] = useState([]);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    fetchPowerData();
    
    const newSocket = io(process.env.REACT_APP_SERVER_URL || (process.env.REACT_APP_API_URL || window.location.origin));
    setSocket(newSocket);
    
    newSocket.on('powerDataUpdate', (data) => {
      updateCurrentReadings(data);
    });

    return () => {
      if (newSocket) newSocket.close();
    };
  }, []);

  const fetchPowerData = async () => {
    try {
      const response = await axios.get((process.env.REACT_APP_API_URL || '') + '/api/readings');
      setPowerData(response.data);
      if (response.data.length > 0) {
        updateCurrentReadings(response.data[0]);
      }
    } catch (error) {
      console.error('Error fetching power data:', error);
    }
  };

  const updateCurrentReadings = (data) => {
    if (data.loads) {
      setCurrentReadings(data.loads.map(load => ({
        loadName: `Load ${load.loadId}`,
        voltage: load.voltage,
        current: load.current,
        power: load.power,
        energy: load.energy_wh,
        status: load.power > 0 ? 'Active' : 'Inactive'
      })));
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Power Monitoring</h2>
      
      <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Load Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Voltage (V)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current (A)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Power (W)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Energy (Wh)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {currentReadings.map((load, index) => (
              <tr key={index}>
                <td className="px-6 py-4 whitespace-nowrap font-medium">{load.loadName}</td>
                <td className="px-6 py-4 whitespace-nowrap">{load.voltage?.toFixed(1) || '0.0'}</td>
                <td className="px-6 py-4 whitespace-nowrap">{load.current?.toFixed(3) || '0.000'}</td>
                <td className="px-6 py-4 whitespace-nowrap">{load.power?.toFixed(2) || '0.00'}</td>
                <td className="px-6 py-4 whitespace-nowrap">{load.energy?.toFixed(2) || '0.00'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 rounded text-sm ${load.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {load.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Power Consumption Chart</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={powerData.slice(0, 20).reverse()}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
            <YAxis />
            <Tooltip labelFormatter={(value) => new Date(value).toLocaleString()} />
            <Line type="monotone" dataKey="loads[0].power" stroke="#8884d8" name="Load 1" />
            <Line type="monotone" dataKey="loads[1].power" stroke="#82ca9d" name="Load 2" />
            <Line type="monotone" dataKey="loads[2].power" stroke="#ffc658" name="Load 3" />
            <Line type="monotone" dataKey="loads[3].power" stroke="#ff7300" name="Load 4" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PowerMonitoringNew;