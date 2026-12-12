import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050608] flex flex-col items-center justify-center gap-3 text-gray-300">
        <div className="w-9 h-9 rounded-full border-2 border-[#ff1379] border-t-transparent animate-spin" />
        <p className="text-xs font-display tracking-[0.25em] uppercase text-gray-400">
          VERIFYING ADMIN CLEARANCE...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
}
