import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  Calendar,
  Menu,
  X,
  LogOut,
  BarChart3,
  Users
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
  permissions?: string[];
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout, hasPermission, isRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems: NavItem[] = [
    {
      name: 'الرئيسية',
      href: '/dashboard',
      icon: BarChart3,
    },
    {
      name: 'حجز موعد',
      href: '/dashboard/book-appointment',
      icon: Calendar,
      roles: ['STUDENT'],
    },
    {
      name: 'مواعيدي',
      href: '/dashboard/my-appointments',
      icon: Calendar,
      roles: ['STUDENT'],
    },
    {
      name: 'المواعيد',
      href: '/dashboard/appointments',
      icon: Calendar,
      roles: ['STAFF', 'SUPER_ADMIN'],
    },
    {
      name: 'الأطباء',
      href: '/dashboard/doctors',
      icon: Users,
      roles: ['SUPER_ADMIN'],
    },
    {
      name: 'أوقات الأطباء',
      href: '/dashboard/availability',
      icon: Calendar,
      roles: ['SUPER_ADMIN'],
    },
    {
      name: 'الغرف',
      href: '/dashboard/rooms',
      icon: Users,
      roles: ['SUPER_ADMIN'],
    },
    {
      name: 'الموظفين',
      href: '/dashboard/staff',
      icon: Users,
      roles: ['SUPER_ADMIN'],
    },
    {
      name: 'التقارير المتقدمة',
      href: '/dashboard/reports',
      icon: BarChart3,
      roles: ['SUPER_ADMIN'],
      permissions: ['can_view_calendar'],
    },
    {
      name: 'الإحصائيات',
      href: '/dashboard/stats',
      icon: BarChart3,
      roles: ['SUPER_ADMIN'],
    },
  ];

  const visibleNavItems = navItems.filter(item => {
    if (item.roles && !item.roles.includes(user?.role || '')) {
      return false;
    }
    if (item.permissions && !item.permissions.every(permission => hasPermission(permission as keyof typeof user.permissions))) {
      return false;
    }
    return true;
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar for desktop */}
      <div className="hidden md:flex md:w-64 md:flex-col">
        <div className="flex flex-col flex-grow pt-5 bg-white border-l border-gray-200 overflow-y-auto">
          {/* Logo */}
          <div className="flex items-center flex-shrink-0 px-4">
            <div className="bg-primary-600 p-2 rounded-lg">
              <Stethoscope className="w-6 h-6 text-white" />
            </div>
            <div className="mr-3">
              <h1 className="text-lg font-bold text-gray-900">عيادة العلاج الطبيعي</h1>
              <p className="text-xs text-gray-500">النظام الجامعي</p>
            </div>
          </div>

          {/* User info */}
          <div className="mt-6 px-4 pb-4 border-b border-gray-200">
            <div className="flex items-center">
              <div className="bg-primary-100 p-2 rounded-full">
                <Users className="w-5 h-5 text-primary-600" />
              </div>
              <div className="mr-3">
                <p className="text-sm font-medium text-gray-900">
                  {user?.first_name} {user?.last_name}
                </p>
                <p className="text-xs text-gray-500">
                  {user?.role === 'STUDENT' && 'طالب'}
                  {user?.role === 'STAFF' && 'موظف'}
                  {user?.role === 'SUPER_ADMIN' && 'مدير النظام'}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="mt-5 flex-1 px-2 space-y-1">
            {visibleNavItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                >
                  <item.icon className="w-5 h-5 ml-3" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Logout button */}
          <div className="flex-shrink-0 p-4 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="nav-link w-full text-right text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="w-5 h-5 ml-3" />
              تسجيل الخروج
            </button>
          </div>
        </div>
      </div>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 flex z-40 md:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white">
            <div className="absolute top-0 left-0 -mr-12 pt-2">
              <button
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>
            {/* Mobile sidebar content - same as desktop */}
            <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
              <div className="flex-shrink-0 flex items-center px-4">
                <div className="bg-primary-600 p-2 rounded-lg">
                  <Stethoscope className="w-6 h-6 text-white" />
                </div>
                <div className="mr-3">
                  <h1 className="text-lg font-bold text-gray-900">عيادة العلاج الطبيعي</h1>
                  <p className="text-xs text-gray-500">النظام الجامعي</p>
                </div>
              </div>
              <nav className="mt-5 px-2 space-y-1">
                {visibleNavItems.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`nav-link ${isActive ? 'active' : ''}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <item.icon className="w-5 h-5 ml-3" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="flex-shrink-0 p-4 border-t border-gray-200">
              <button
                onClick={handleLogout}
                className="nav-link w-full text-right text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="w-5 h-5 ml-3" />
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        {/* Top bar */}
        <div className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow">
          <button
            className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 md:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 px-4 flex justify-between items-center">
            <div className="flex-1">
              <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl">
                {visibleNavItems.find(item => item.href === location.pathname)?.name || 'الرئيسية'}
              </h2>
            </div>
            <div className="mr-4 flex items-center md:mr-6">
              <div className="text-sm text-gray-500">
                مرحباً، {user?.first_name}
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 relative overflow-y-auto focus:outline-none">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
