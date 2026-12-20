import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import Sidebar from './components/Sidebar';
import PowerMonitoring from './components/PowerMonitoring';
import LoadManagement from './components/LoadManagement';
import ElectricBill from './components/ElectricBill';
import Dashboard from './components/Dashboard';
import UserManagement from './components/UserManagement';
import ESP32Graph from './components/ESP32Graph';
import './App.css';

const SOCKET_URL = process.env.REACT_APP_SERVER_URL || process.env.REACT_APP_API_URL || window.location.origin;
const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling'],
  timeout: 20000,
  forceNew: true
});

function App() {
  const [currentUser, setCurrentUser] = useState({
    userId: 'user001',
    name: 'Hariharan',
    role: 'user' // Change to 'admin' for admin view
  });
  const [activeComponent, setActiveComponent] = useState('dashboard');
  const [powerData, setPowerData] = useState([]);

  useEffect(() => {
    // Socket listeners for real-time updates
    socket.on('connect', () => {
      console.log('✅ Connected to server');
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Connection error:', error);
    });

    socket.on('powerDataUpdate', (data) => {
      setPowerData(prev => [data, ...prev.slice(0, 99)]);
    });

    socket.on('loadStatusChanged', (data) => {
      console.log('Load status changed:', data);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.off('powerDataUpdate');
      socket.off('loadStatusChanged');
    };
  }, []);

  const renderComponent = () => {
    switch (activeComponent) {
      case 'dashboard':
        return <Dashboard userId={currentUser.userId} userRole={currentUser.role} powerData={powerData} />;
      case 'esp32-monitor':
        return <ESP32Graph />;
      case 'power-monitoring':
        return <PowerMonitoring userId={currentUser.userId} userRole={currentUser.role} />;
      case 'load-management':
        return <LoadManagement userId={currentUser.userId} userRole={currentUser.role} socket={socket} />;
      case 'bill':
        return <ElectricBill userId={currentUser.userId} />;
      case 'users':
        return currentUser.role === 'admin' ? <UserManagement /> : <div>Access Denied</div>;
      default:
        return <ESP32Graph />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar 
        userRole={currentUser.role}
        activeComponent={activeComponent}
        setActiveComponent={setActiveComponent}
      />
      <div className="flex-1 overflow-auto">
        <header className="bg-white shadow-sm p-4 border-b">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-semibold text-gray-800">
              Smart Grid Power Monitor
            </h1>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {currentUser.role === 'admin' ? '👑 Admin' : '👤 User'}: {currentUser.name}
              </span>
              <button 
                onClick={() => setCurrentUser(prev => ({
                  ...prev,
                  role: prev.role === 'admin' ? 'user' : 'admin'
                }))}
                className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
              >
                Switch Role
              </button>
            </div>
          </div>
        </header>
        <main className="p-6">
          {renderComponent()}
        </main>
      </div>
    </div>
  );
}

export default App;
