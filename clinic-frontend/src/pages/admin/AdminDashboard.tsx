import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import AdminHome from './AdminHome';
import AdminStats from './AdminStats';
import StaffManagement from './StaffManagement';
import DoctorManagement from './DoctorManagement';
import RoomManagement from './RoomManagement';
import AppointmentManagement from './AppointmentManagement';
import DoctorAvailabilityManagement from './DoctorAvailabilityManagement';
import AdvancedReports from './AdvancedReports';
import UnauthorizedPage from '../../components/layout/UnauthorizedPage';
import PermissionGuard from '../../components/auth/PermissionGuard';

const AdminDashboard: React.FC = () => {
  return (
    <DashboardLayout>
      <Routes>
        {/* Default route redirects to admin home */}
        <Route index element={<Navigate to="home" replace />} />
        
        {/* Admin Home - Requires calendar viewing permission */}
        <Route 
          path="home" 
          element={
            <PermissionGuard requiredPermissions={["can_view_calendar"]}>
              <AdminHome />
            </PermissionGuard>
          } 
        />
        
        {/* Statistics Page - Requires calendar viewing permission */}
        <Route 
          path="stats" 
          element={
            <PermissionGuard requiredPermissions={["can_view_calendar"]}>
              <AdminStats />
            </PermissionGuard>
          } 
        />
        
        {/* Staff Management - Requires staff management permission */}
        <Route 
          path="staff" 
          element={
            <PermissionGuard requiredPermissions={["can_manage_staff"]}>
              <StaffManagement />
            </PermissionGuard>
          } 
        />
        
        {/* Doctor Management - Requires resource management permission */}
        <Route 
          path="doctors" 
          element={
            <PermissionGuard requiredPermissions={["can_manage_resources"]}>
              <DoctorManagement />
            </PermissionGuard>
          } 
        />
        
        {/* Room Management - Requires resource management permission */}
        <Route 
          path="rooms" 
          element={
            <PermissionGuard requiredPermissions={["can_manage_resources"]}>
              <RoomManagement />
            </PermissionGuard>
          } 
        />
        
        {/* Appointment Management - Requires appointment management permission */}
        <Route 
          path="appointments" 
          element={
            <PermissionGuard requiredPermissions={["can_manage_appointments"]}>
              <AppointmentManagement />
            </PermissionGuard>
          } 
        />
        
        {/* Doctor Availability Management - Requires appointment management permission */}
        <Route 
          path="availability" 
          element={
            <PermissionGuard requiredPermissions={["can_manage_appointments"]}>
              <DoctorAvailabilityManagement />
            </PermissionGuard>
          } 
        />
        
        {/* Advanced Reports - Requires calendar viewing permission */}
        <Route 
          path="reports" 
          element={
            <PermissionGuard requiredPermissions={["can_view_calendar"]}>
              <AdvancedReports />
            </PermissionGuard>
          } 
        />
        
        {/* Unauthorized access page */}
        <Route path="unauthorized" element={<UnauthorizedPage />} />
        
        {/* 404 - Not Found */}
        <Route path="*" element={<Navigate to="home" replace />} />
      </Routes>
    </DashboardLayout>
  );
};

export default AdminDashboard;
