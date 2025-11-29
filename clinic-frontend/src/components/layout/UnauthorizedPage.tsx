import React from 'react';
import { Shield, AlertTriangle, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const UnauthorizedPage: React.FC = () => {
  const { user } = useAuth();

  const hasAnyPermission = user?.permissions ? 
    Object.values(user.permissions).some(permission => permission === true) : 
    false;

  const getErrorMessage = () => {
    if (user?.role === 'STAFF' && !hasAnyPermission) {
      return {
        title: 'لا تملك أي صلاحيات',
        message: 'حسابك كموظف لا يحتوي على أي صلاحيات حالياً. يرجى التواصل مع المدير للحصول على الصلاحيات المطلوبة.',
        suggestion: 'إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع مدير النظام.'
      };
    }

    return {
      title: 'غير مخول للوصول',
      message: 'ليس لديك صلاحية للوصول إلى هذه الصفحة.',
      suggestion: 'يرجى التأكد من أن لديك الصلاحيات المطلوبة أو التواصل مع المدير.'
    };
  };

  const errorInfo = getErrorMessage();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center">
            <Shield className="mx-auto h-12 w-12 text-gray-400" />
            <h2 className="mt-2 text-lg font-medium text-gray-900">
              {errorInfo.title}
            </h2>
            <div className="mt-4">
              <AlertTriangle className="mx-auto h-8 w-8 text-yellow-500" />
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {errorInfo.message}
            </p>
            {user?.role === 'STAFF' && !hasAnyPermission && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-xs text-yellow-800">
                  {errorInfo.suggestion}
                </p>
              </div>
            )}
            <div className="mt-6 space-y-3">
              <Link
                to="/dashboard"
                className="w-full flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                <Home className="w-4 h-4 ml-2" />
                العودة للرئيسية
              </Link>
              <button
                onClick={() => window.history.back()}
                className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                العودة للخلف
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
