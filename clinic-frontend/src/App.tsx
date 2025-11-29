import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import StudentDashboard from './pages/student/StudentDashboard';
import StaffDashboard from './pages/staff/StaffDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import UnauthorizedPage from './components/layout/UnauthorizedPage';
import LoadingSpinner from './components/ui/LoadingSpinner';

const ProtectedRoute: React.FC<{ 
  children: React.ReactNode; 
  allowedRoles?: string[]; 
  requiredPermission?: string;
}> = ({ children, allowedRoles, requiredPermission }) => {
  const { user, hasPermission } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check role permissions
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Check specific permission
  if (requiredPermission && !hasPermission(requiredPermission as keyof typeof user.permissions)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Check if staff user has any permissions at all
  if (user.role === 'STAFF') {
    const hasAnyPermission = user.permissions ? 
      Object.values(user.permissions).some(permission => permission === true) : 
      false;
    
    if (!hasAnyPermission) {
      // Staff with no permissions should be redirected to unauthorized page
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        {/* Public routes */}
        <Route 
          path="/login" 
          element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} 
        />
        <Route 
          path="/register" 
          element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />} 
        />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/404" element={<div>الصفحة غير موجودة</div>} />

        {/* Main dashboard route with role-based rendering */}
        <Route 
          path="/dashboard/*" 
          element={
            <ProtectedRoute>
              {user?.role === 'STUDENT' && <StudentDashboard />}
              {user?.role === 'STAFF' && <StaffDashboard />}
              {user?.role === 'SUPER_ADMIN' && <AdminDashboard />}
            </ProtectedRoute>
          } 
        />

        {/* Root redirect */}
        <Route 
          path="/" 
          element={
            <Navigate 
              to={user ? "/dashboard" : "/login"} 
              replace 
            />
          } 
        />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </div>
  );
};

export default App;
