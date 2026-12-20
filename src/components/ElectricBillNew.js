import React, { useState, useEffect } from 'react';
import axios from 'axios';
const API = process.env.REACT_APP_API_URL || '';

const ElectricBillNew = () => {
  const [energyData, setEnergyData] = useState([]);
  const [ratePerKwh] = useState(0.12); // $0.12 per kWh

  useEffect(() => {
    fetchEnergyData();
    const interval = setInterval(fetchEnergyData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchEnergyData = async () => {
    try {
      const response = await axios.get((process.env.REACT_APP_API_URL || '') + '/api/energy-consumption');
      setEnergyData(response.data);
    } catch (error) {
      console.error('Error fetching energy data:', error);
    }
  };

  const calculateBill = (energyWh) => {
    return (energyWh / 1000) * ratePerKwh;
  };

  const getTotalEnergy = () => {
    return energyData.reduce((total, load) => total + (load.totalEnergy || 0), 0);
  };

  const getTotalBill = () => {
    return calculateBill(getTotalEnergy());
  };

  const downloadCSV = async () => {
    try {
      const response = await axios.get((process.env.REACT_APP_API_URL || '') + '/api/export-bill/all', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'electric-bill.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading CSV:', error);
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Electric Bill</h2>
        <button 
          onClick={downloadCSV}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Download CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-blue-100 p-4 rounded-lg">
          <h3 className="font-semibold text-lg">Total Energy Consumed</h3>
          <p className="text-2xl font-bold text-blue-600">{getTotalEnergy().toFixed(2)} Wh</p>
        </div>
        <div className="bg-green-100 p-4 rounded-lg">
          <h3 className="font-semibold text-lg">Total Bill Amount</h3>
          <p className="text-2xl font-bold text-green-600">${getTotalBill().toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Load</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Energy (Wh)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Energy (kWh)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rate ($/kWh)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bill Amount ($)</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {energyData.map((load, index) => (
              <tr key={index}>
                <td className="px-6 py-4 whitespace-nowrap font-medium">
                  {load._id?.deviceId} - Load {load._id?.loadId}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{load.totalEnergy?.toFixed(2) || '0.00'}</td>
                <td className="px-6 py-4 whitespace-nowrap">{(load.totalEnergy / 1000)?.toFixed(3) || '0.000'}</td>
                <td className="px-6 py-4 whitespace-nowrap">${ratePerKwh}</td>
                <td className="px-6 py-4 whitespace-nowrap font-semibold text-green-600">
                  ${calculateBill(load.totalEnergy).toFixed(2)}
                </td>
              </tr>
            ))}
            <tr className="bg-gray-50 font-bold">
              <td className="px-6 py-4 whitespace-nowrap">TOTAL</td>
              <td className="px-6 py-4 whitespace-nowrap">{getTotalEnergy().toFixed(2)}</td>
              <td className="px-6 py-4 whitespace-nowrap">{(getTotalEnergy() / 1000).toFixed(3)}</td>
              <td className="px-6 py-4 whitespace-nowrap">-</td>
              <td className="px-6 py-4 whitespace-nowrap text-green-600">${getTotalBill().toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ElectricBillNew;