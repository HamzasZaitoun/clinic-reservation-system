import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Shield, AlertTriangle } from 'lucide-react';

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
  requiredRole?: string;
  fallbackComponent?: React.ReactNode;
  showNoPermissionMessage?: boolean;
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({
  children,
  requiredPermissions = [],
  requiredRole,
  fallbackComponent,
  showNoPermissionMessage = true
}) => {
  const { user, hasPermission, isRole } = useAuth();

  // If no user, don't render anything (handled by route protection)
  if (!user) {
    return null;
  }

  // Check if user has required role
  if (requiredRole && !isRole(requiredRole as any)) {
    return fallbackComponent || <NoPermissionMessage reason="role" requiredRole={requiredRole} showMessage={showNoPermissionMessage} />;
  }

  // Check if user has all required permissions
  if (requiredPermissions.length > 0) {
    const hasAllPermissions = requiredPermissions.every(permission => 
      hasPermission(permission as any)
    );

    if (!hasAllPermissions) {
      return fallbackComponent || <NoPermissionMessage reason="permissions" requiredPermissions={requiredPermissions} showMessage={showNoPermissionMessage} />;
    }
  }

  // If user is staff but has no permissions at all, show no permission message
  if (user.role === 'STAFF') {
    const hasAnyPermission = user.permissions ? 
      Object.values(user.permissions).some(permission => permission === true) : 
      false;
    
    if (!hasAnyPermission) {
      return fallbackComponent || <NoPermissionMessage reason="no_permissions" showMessage={showNoPermissionMessage} />;
    }
  }

  // User has required permissions/role, render children
  return <>{children}</>;
};

interface NoPermissionMessageProps {
  reason: 'role' | 'permissions' | 'no_permissions';
  requiredRole?: string;
  requiredPermissions?: string[];
  showMessage: boolean;
}

const NoPermissionMessage: React.FC<NoPermissionMessageProps> = ({
  reason,
  requiredRole,
  requiredPermissions,
  showMessage
}) => {
  if (!showMessage) {
    return null;
  }

  const getMessage = () => {
    switch (reason) {
      case 'role':
        return `يتطلب هذا المورد صلاحية "${requiredRole}"`;
      case 'permissions':
        return `يتطلب هذا المورد الصلاحيات التالية: ${requiredPermissions?.join('، ')}`;
      case 'no_permissions':
        return 'ليس لديك أي صلاحيات للوصول إلى هذا المورد';
      default:
        return 'ليس لديك صلاحية للوصول إلى هذا المورد';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center">
            <Shield className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">صلاحية مطلوبة</h3>
            <p className="mt-1 text-sm text-gray-500">{getMessage()}</p>
            <div className="mt-6">
              <AlertTriangle className="mx-auto h-6 w-6 text-yellow-500" />
              <p className="mt-2 text-xs text-gray-500">
                يرجى التواصل مع المدير للحصول على الصلاحيات المطلوبة
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PermissionGuard;
