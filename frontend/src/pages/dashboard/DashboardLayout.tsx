import React, { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { DashboardSidebar } from '@/components/DashboardSidebar';
import { authApi } from '@/lib/api';

export const DashboardLayout: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!authApi.isAuthenticated()) {
      navigate('/auth/login');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background">
      <DashboardSidebar />
      <div className="pl-64">
        <main className="p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
