import React, { useState, useEffect } from 'react';
import axios from 'axios';
const API = process.env.REACT_APP_API_URL || '';

const DashboardNew = () => {
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchDevices = async () => {
    try {
      const response = await axios.get((process.env.REACT_APP_API_URL || '') + '/api/devices');
      setDevices(response.data);
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Dashboard - Connected Devices</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {devices.map((device) => (
          <div key={device.deviceId} className={`p-4 rounded-lg shadow ${device.isOnline ? 'bg-green-100 border-green-500' : 'bg-red-100 border-red-500'} border-2`}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">{device.deviceId}</h3>
              <span className={`px-2 py-1 rounded text-sm ${device.isOnline ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                {device.isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              Last Active: {new Date(device.lastActive).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardNew;