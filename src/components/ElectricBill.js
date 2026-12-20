import React, { useState, useEffect } from 'react';
import axios from 'axios';
const API = process.env.REACT_APP_API_URL || '';

const ElectricBill = () => {
  const [energyData, setEnergyData] = useState([]);
  const [ratePerKWh, setRatePerKWh] = useState(5.5);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEnergyData();
    const interval = setInterval(fetchEnergyData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchEnergyData = async () => {
    try {
      const response = await axios.get(API + '/api/energy-consumption');
      setEnergyData(response.data.loads || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching energy data:', error);
      setLoading(false);
    }
  };

  const calculateBill = (energy) => (energy / 1000) * ratePerKWh;
  const totalEnergy = energyData.reduce((sum, load) => sum + (load.energy || 0), 0);
  const totalBill = calculateBill(totalEnergy);

  const downloadCSV = () => {
    const headers = ['Load Name', 'Energy (Wh)', 'Energy (kWh)', 'Bill Amount (₹)'];
    const rows = energyData.map(load => [
      load.name,
      load.energy?.toFixed(2) || '0.00',
      (load.energy / 1000)?.toFixed(3) || '0.000',
      calculateBill(load.energy)?.toFixed(2) || '0.00'
    ]);
    rows.push(['Total', totalEnergy.toFixed(2), (totalEnergy / 1000).toFixed(3), totalBill.toFixed(2)]);
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `electric_bill_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) return <div className="flex justify-center items-center h-64">Loading bill data...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Electric Bill</h2>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Rate (₹/kWh):</label>
            <input
              type="number"
              value={ratePerKWh}
              onChange={(e) => setRatePerKWh(parseFloat(e.target.value) || 0)}
              className="w-20 px-2 py-1 border rounded"
              step="0.1"
            />
          </div>
          <button
            onClick={downloadCSV}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Download CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">Total Energy Consumed</h3>
          <p className="text-3xl font-bold text-blue-600">{(totalEnergy / 1000).toFixed(3)} kWh</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-700">Total Bill Amount</h3>
          <p className="text-3xl font-bold text-green-600">₹{totalBill.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Energy Consumption & Bill Details</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Load Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Energy (Wh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Energy (kWh)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bill Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {energyData.map((load) => (
                <tr key={load.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{load.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{load.energy?.toFixed(2) || '0.00'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{(load.energy / 1000)?.toFixed(3) || '0.000'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{calculateBill(load.energy)?.toFixed(2) || '0.00'}</td>
                </tr>
              ))}
              <tr className="bg-gray-50 font-semibold">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">Total</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{totalEnergy.toFixed(2)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{(totalEnergy / 1000).toFixed(3)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{totalBill.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ElectricBill;