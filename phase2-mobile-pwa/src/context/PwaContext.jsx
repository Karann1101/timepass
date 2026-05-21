import React, { createContext, useContext, useState } from 'react';

const PwaContext = createContext();

export function PwaProvider({ children }) {
  const [activeUser, setActiveUser] = useState(null);
  const [module9Content, setModule9Content] = useState([]);
  const [traineeProgress, setTraineeProgress] = useState([]);

  // Base URL for the API
  const API_BASE = 'http://localhost:8000/api';

  // Helper to get token
  const getToken = () => localStorage.getItem('lms_access_token');

  const loginUser = async (credentials) => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      if (!res.ok) throw new Error('Login failed');
      const data = await res.json();
      
      if (data.access_token) {
        localStorage.setItem('lms_access_token', data.access_token);
      }
      setActiveUser(data.user || data);
      return data;
    } catch (error) {
      console.error('Error logging in:', error);
      throw error;
    }
  };

  const registerUser = async (credentials) => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Registration failed');
      }
      return await res.json();
    } catch (error) {
      console.error('Error registering:', error);
      throw error;
    }
  };

  const fetchModule9Content = async () => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/content`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to fetch content');
      const data = await res.json();
      setModule9Content(data.items || data);
    } catch (error) {
      console.error('Error fetching Module 9 content:', error);
      throw error;
    }
  };

  const updateWatchProgress = async (assetId, progress) => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/progress/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ asset_id: assetId, progress }),
      });
      if (!res.ok) throw new Error('Failed to update progress');
      const data = await res.json();
      
      // Optimistically update local state if needed
      setTraineeProgress(prev => {
        const existing = prev.findIndex(p => p.asset_id === assetId);
        if (existing >= 0) {
          const newProgress = [...prev];
          newProgress[existing] = { ...newProgress[existing], progress };
          return newProgress;
        }
        return [...prev, { asset_id: assetId, progress }];
      });
      
      return data;
    } catch (error) {
      console.error('Error updating progress:', error);
      throw error;
    }
  };

  const attestPhysicalTraining = async (traineeId, assetId) => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/progress/attest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ trainee_id: traineeId, asset_id: assetId }),
      });
      if (!res.ok) throw new Error('Failed to attest training');
      const data = await res.json();
      return data;
    } catch (error) {
      console.error('Error attesting physical training:', error);
      throw error;
    }
  };

  const fetchTraineeProgress = async () => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to fetch progress');
      const data = await res.json();
      setTraineeProgress(data);
    } catch (error) {
      console.error('Error fetching trainee progress:', error);
    }
  };

  // Automatically fetch data if user is logged in
  React.useEffect(() => {
    if (activeUser) {
      if (activeUser.role === 'TRAINER' || activeUser.role === 'LMS_ADMIN' || activeUser.role === 'SUPER_ADMIN') {
        fetchTraineeProgress();
      } else {
        fetchModule9Content();
      }
    }
  }, [activeUser]);

  const logoutUser = () => {
    localStorage.removeItem('lms_access_token');
    setActiveUser(null);
  };

  const value = {
    activeUser,
    module9Content,
    traineeProgress,
    loginUser,
    registerUser,
    logoutUser,
    fetchModule9Content,
    fetchTraineeProgress,
    updateWatchProgress,
    attestPhysicalTraining
  };

  return (
    <PwaContext.Provider value={value}>
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const context = useContext(PwaContext);
  if (context === undefined) {
    throw new Error('usePwa must be used within a PwaProvider');
  }
  return context;
}
