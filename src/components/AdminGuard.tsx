import React from 'react';
import { Navigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export const AdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { adminUser, adminSessionChecked } = useStore();

  if (!adminSessionChecked) {
    return (
      <div className="min-h-screen bg-[#09090B] text-stone-400 flex items-center justify-center text-xs font-mono uppercase tracking-[0.2em]">
        Verifying administrator session...
      </div>
    );
  }

  if (!adminUser || adminUser.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
};
