import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
const API = process.env.REACT_APP_API_URL || '';

const LoadManagement = ({ userId, userRole }) => {
  const [loads, setLoads] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(userId);
  const [autoSwitching, setAutoSwitching] = useState(false);
  const [currentLoadIndex, setCurrentLoadIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Fetch loads and users on component mount
  useEffect(() => {
    fetchLoads();
    if (userRole === 'admin') {
      fetchAllUsers();
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [selectedUserId]);

  // Handle auto-switching
  useEffect(() => {
    if (autoSwitching && loads.length > 0) {
      intervalRef.current = setInterval(() => {
        switchToNextLoad();
      }, loads[currentLoadIndex]?.scheduledTime * 60 * 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoSwitching, currentLoadIndex, loads]);

  const fetchLoads = async (targetUserId = selectedUserId) => {
    try {
      setLoading(true);
      setError(null);
      abortControllerRef.current = new AbortController();
      
      const response = await axios.get(`${process.env.REACT_APP_API_URL || ''}/api/loads/${targetUserId}`, {
        signal: abortControllerRef.current.signal
      });
      
      setLoads(response.data.loads || []);
    } catch (err) {
      if (!axios.isCancel(err)) {
        setError('Failed to fetch loads');
        console.error('Error fetching loads:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await axios.get((process.env.REACT_APP_API_URL || '') + '/api/users');
      setAllUsers(response.data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const switchToNextLoad = useCallback(async () => {
    if (loads.length === 0) return;
    
    const nextIndex = (currentLoadIndex + 1) % loads.length;
    const currentLoad = loads[currentLoadIndex];
    const nextLoad = loads[nextIndex];
    
    try {
      // Turn off current load and turn on next load
      await Promise.all([
        axios.patch(`${process.env.REACT_APP_API_URL || ''}/api/loads/${currentLoad.id}`, {
          isActive: false,
          userId: selectedUserId
        }),
        axios.patch(`${process.env.REACT_APP_API_URL || ''}/api/loads/${nextLoad.id}`, {
          isActive: true,
          userId: selectedUserId
        })
      ]);
      
      setLoads(prev => prev.map((load, index) => ({
        ...load,
        isActive: index === nextIndex
      })));
      setCurrentLoadIndex(nextIndex);
    } catch (err) {
      console.error('Error switching loads:', err);
      setError('Failed to switch loads');
    }
  }, [loads, currentLoadIndex, selectedUserId]);

  const toggleLoad = async (loadId) => {
    const load = loads.find(l => l.id === loadId);
    if (!load) return;
    
    const newStatus = !load.isActive;
    
    // Optimistic update
    setLoads(prev => prev.map(l => 
      l.id === loadId ? { ...l, isActive: newStatus } : l
    ));

    try {
      await axios.patch(`${process.env.REACT_APP_API_URL || ''}/api/loads/${loadId}`, {
        isActive: newStatus,
        userId: selectedUserId
      });
    } catch (err) {
      // Revert on error
      setLoads(prev => prev.map(l => 
        l.id === loadId ? { ...l, isActive: !newStatus } : l
      ));
      setError('Failed to toggle load');
      console.error('Error toggling load:', err);
    }
  };

  const startAutoSwitching = async () => {
    if (loads.length === 0) return;
    
    try {
      // Turn off all loads first, then turn on the first one
      await Promise.all([
        ...loads.map(load => 
          axios.patch(`${process.env.REACT_APP_API_URL || ''}/api/loads/${load.id}`, {
            isActive: false,
            userId: selectedUserId
          })
        )
      ]);
      
      await axios.patch(`${process.env.REACT_APP_API_URL || ''}/api/loads/${loads[0].id}`, {
        isActive: true,
        userId: selectedUserId
      });
      
      setLoads(prev => prev.map((load, index) => ({
        ...load,
        isActive: index === 0
      })));
      setCurrentLoadIndex(0);
      setAutoSwitching(true);
    } catch (err) {
      setError('Failed to start auto switching');
      console.error('Error starting auto switching:', err);
    }
  };

  const stopAutoSwitching = async () => {
    try {
      // Turn off all loads
      await Promise.all(
        loads.map(load => 
          axios.patch(`${process.env.REACT_APP_API_URL || ''}/api/loads/${load.id}`, {
            isActive: false,
            userId: selectedUserId
          })
        )
      );
      
      setLoads(prev => prev.map(load => ({ ...load, isActive: false })));
      setAutoSwitching(false);
    } catch (err) {
      setError('Failed to stop auto switching');
      console.error('Error stopping auto switching:', err);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex justify-center items-center">
        <div className="text-lg">Loading loads...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Load Management</h2>
      
      {userRole === 'admin' && allUsers.length > 0 && (
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <label className="block text-sm font-medium mb-2">Select User:</label>
          <select 
            value={selectedUserId} 
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="border rounded px-3 py-2 w-full max-w-xs"
          >
            {allUsers.map(user => (
              <option key={user.userId} value={user.userId}>
                {user.name} ({user.userId})
              </option>
            ))}
          </select>
        </div>
      )}
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
          <button 
            onClick={() => setError(null)}
            className="float-right font-bold"
          >
            ×
          </button>
        </div>
      )}
      
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h3 className="text-lg font-semibold mb-4">Auto Switching Control</h3>
        <div className="flex space-x-4">
          <button
            onClick={startAutoSwitching}
            disabled={autoSwitching || loads.length === 0}
            className="px-4 py-2 bg-green-500 text-white rounded disabled:bg-gray-400 hover:bg-green-600 transition-colors"
          >
            Start Auto Switching
          </button>
          <button
            onClick={stopAutoSwitching}
            disabled={!autoSwitching}
            className="px-4 py-2 bg-red-500 text-white rounded disabled:bg-gray-400 hover:bg-red-600 transition-colors"
          >
            Stop Auto Switching
          </button>
          <button
            onClick={fetchLoads}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Refresh
          </button>
        </div>
        {autoSwitching && (
          <p className="mt-2 text-sm text-gray-600">
            Currently active: {loads[currentLoadIndex]?.name} 
            (switches every {loads[currentLoadIndex]?.scheduledTime} minutes)
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loads.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">
            No loads found. Please check your configuration.
          </div>
        ) : (
          loads.map((load) => (
          <div key={load.id} className="bg-white p-6 rounded-lg shadow">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">{load.name}</h3>
              <div className={`w-4 h-4 rounded-full ${load.isActive ? 'bg-green-500' : 'bg-gray-300'}`}></div>
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600">Status: {load.isActive ? 'ON' : 'OFF'}</p>
              <p className="text-sm text-gray-600">Power: {load.power.toFixed(2)} W</p>
            </div>

            <button
              onClick={() => toggleLoad(load.id)}
              disabled={autoSwitching}
              className={`w-full py-2 px-4 rounded font-semibold transition-colors ${
                load.isActive
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
              } disabled:bg-gray-400 disabled:cursor-not-allowed`}
            >
              {load.isActive ? 'Turn OFF' : 'Turn ON'}
            </button>
          </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LoadManagement;