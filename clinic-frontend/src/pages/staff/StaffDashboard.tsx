import React from 'react';
import { Routes, Route } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StaffHome from './StaffHome';
import AppointmentManagement from '../admin/AppointmentManagement';

const StaffDashboard: React.FC = () => {
  return (
    <DashboardLayout>
      <Routes>
        <Route index element={<StaffHome />} />
        <Route path="appointments" element={<AppointmentManagement />} />
      </Routes>
    </DashboardLayout>
  );
};

export default StaffDashboard;
