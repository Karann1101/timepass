import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PwaProvider, usePwa } from './context/PwaContext';
import MobileAuth from './components/MobileAuth';
import MobileSignup from './components/MobileSignup';
import ContentCatalog from './components/ContentCatalog';
import TrainerDashboard from './components/TrainerDashboard';

function AppContent() {
  const { activeUser } = usePwa();
  const [showSignup, setShowSignup] = useState(false);

  // If there's no active user, render the Auth or Signup component
  if (!activeUser) {
    return showSignup ? (
      <MobileSignup onSwitch={() => setShowSignup(false)} />
    ) : (
      <MobileAuth onSwitch={() => setShowSignup(true)} />
    );
  }

  // Once authenticated, enforce the strict mobile container
  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-950 shadow-2xl overflow-hidden relative">
      <Routes>
        {activeUser.role === 'TRAINEE' ? (
          <>
            <Route path="/catalog" element={<ContentCatalog />} />
            <Route path="*" element={<Navigate to="/catalog" replace />} />
          </>
        ) : (
          <>
            <Route path="/dashboard" element={<TrainerDashboard />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </>
        )}
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <PwaProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </PwaProvider>
  );
}
