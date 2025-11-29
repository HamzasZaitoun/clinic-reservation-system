import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Calendar, 
  DollarSign, 
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  UserPlus,
  Activity,
  AlertCircle,
  Stethoscope
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { appointmentService } from '../../services/appointmentService';
import { ClinicStats } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatArabicDateWithWeekday, formatTime } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

interface DashboardData {
  stats: ClinicStats | null;
  todayAppointments: any[];
  recentAppointments: any[];
  topDoctors: any[];
  pendingAppointments: any[];
}

const AdminHome: React.FC = () => {
  const [data, setData] = useState<DashboardData>({
    stats: null,
    todayAppointments: [],
    recentAppointments: [],
    topDoctors: [],
    pendingAppointments: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      console.log('📊 Loading dashboard data...');
      
      // Load clinic statistics
      const stats = await adminService.getClinicStats();
      console.log('📈 Loaded clinic stats:', stats);
      
      // Load today's appointments
      const today = new Date().toISOString().split('T')[0];
      const todayAppointments = await appointmentService.getAppointmentsByDate(today);
      console.log('📅 Loaded today appointments:', todayAppointments.length);
      
      // Load recent appointments (last 5)
      const recentAppointments = await appointmentService.getRecentAppointments(5);
      console.log('🕐 Loaded recent appointments:', recentAppointments.length);
      
      // Load pending appointments
      const pendingAppointments = await appointmentService.getAppointmentsByStatus('PENDING');
      console.log('⏳ Loaded pending appointments:', pendingAppointments.length);
      
      // Update state with loaded data
      setData({
        stats,
        todayAppointments: todayAppointments.slice(0, 10), // Show max 10
        recentAppointments: recentAppointments.slice(0, 5),
        topDoctors: [], // Will populate from stats or separate endpoint
        pendingAppointments: pendingAppointments.slice(0, 5)
      });
      
      console.log('✅ Dashboard data loaded successfully');
      
    } catch (error: any) {
      console.error('❌ Failed to load dashboard data:', error);
      
      // More specific error messages based on the error
      if (error.response?.status === 403) {
        toast.error('ليس لديك صلاحية لعرض إحصائيات العيادة');
      } else if (error.response?.status === 401) {
        toast.error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول');
      } else {
        toast.error('فشل في تحميل بيانات لوحة التحكم: ' + (error.message || 'خطأ غير معروف'));
      }
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'إجمالي المواعيد',
      value: data.stats?.total_appointments || 0,
      icon: Calendar,
      color: 'bg-blue-100 text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'المواعيد المعلقة',
      value: data.stats?.pending_appointments || 0,
      icon: Clock,
      color: 'bg-yellow-100 text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'المواعيد المكتملة',
      value: data.stats?.completed_appointments || 0,
      icon: CheckCircle,
      color: 'bg-green-100 text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'إجمالي الإيرادات',
      value: `${data.stats?.total_revenue || 0} دينار أردني`,
      icon: DollarSign,
      color: 'bg-purple-100 text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'مواعيد اليوم',
      value: data.todayAppointments.length,
      icon: Activity,
      color: 'bg-indigo-100 text-indigo-600',
      bgColor: 'bg-indigo-50',
    },
    {
      title: 'الموظفين النشطين',
      value: data.stats?.active_staff || 0,
      icon: Users,
      color: 'bg-pink-100 text-pink-600',
      bgColor: 'bg-pink-50',
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">لوحة تحكم المدير</h1>
        <p className="text-gray-600">
          إدارة النظام ومراقبة الأداء العام للعيادة
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className={`${stat.bgColor} rounded-lg p-6 border border-gray-200`}>
            <div className="flex items-center">
              <div className={`${stat.color} p-3 rounded-lg ml-4`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-600">{stat.title}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">مواعيد اليوم</h2>
            <span className="text-sm text-gray-500">
              {formatArabicDateWithWeekday(new Date())}
            </span>
          </div>
          
          {data.todayAppointments.length > 0 ? (
            <div className="space-y-3">
              {data.todayAppointments.map((appointment, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="bg-blue-100 p-2 rounded-lg ml-3">
                      <Stethoscope className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {appointment.doctor?.name || 'غير محدد'}
                      </p>
                      <p className="text-xs text-gray-600">
                        مريض: {appointment.student?.first_name} {appointment.student?.last_name}
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-gray-900">
                      {formatTime(appointment.time_slot)}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      appointment.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' :
                      appointment.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {appointment.status === 'CONFIRMED' ? 'مؤكد' :
                       appointment.status === 'PENDING' ? 'معلق' : 'ملغي'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">لا توجد مواعيد اليوم</p>
            </div>
          )}
          
          <div className="mt-4 pt-4 border-t border-gray-200">
            <Link
              to="/dashboard/appointments"
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              عرض جميع المواعيد ←
            </Link>
          </div>
        </div>

        {/* Recent Appointments */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">آخر المواعيد</h2>
            <Activity className="w-5 h-5 text-gray-400" />
          </div>
          
          {data.recentAppointments.length > 0 ? (
            <div className="space-y-3">
              {data.recentAppointments.map((appointment, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="bg-green-100 p-2 rounded-lg ml-3">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {appointment.doctor?.name || 'غير محدد'}
                      </p>
                      <p className="text-xs text-gray-600">
                        {formatArabicDateWithWeekday(appointment.time_slot)}
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-gray-900">
                      {formatTime(appointment.time_slot)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {appointment.student?.first_name} {appointment.student?.last_name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">لا توجد مواعيد حديثة</p>
            </div>
          )}
        </div>

        {/* Pending Actions */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">المهام المعلقة</h2>
            <AlertCircle className="w-5 h-5 text-yellow-500" />
          </div>
          
          {data.pendingAppointments.length > 0 ? (
            <div className="space-y-3">
              {data.pendingAppointments.map((appointment, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-center">
                    <div className="bg-yellow-100 p-2 rounded-lg ml-3">
                      <Clock className="w-4 h-4 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        انتظار الموافقة
                      </p>
                      <p className="text-xs text-gray-600">
                        {appointment.doctor?.name} - {appointment.student?.first_name}
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-gray-900">
                      {formatTime(appointment.time_slot)}
                    </p>
                    <Link
                      to="/dashboard/appointments"
                      className="text-xs text-yellow-600 hover:text-yellow-700"
                    >
                      مراجعة ←
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">جميع المواعيد تمت مراجعتها</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">إجراءات سريعة</h2>
          <div className="space-y-3">
            <Link
              to="/dashboard/availability"
              className="flex items-center p-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <div className="bg-blue-100 p-2 rounded-lg ml-3">
                <Calendar className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">إدارة أوقات الأطباء</p>
                <p className="text-xs text-gray-600">إنشاء أوقات متاحة جديدة</p>
              </div>
            </Link>
            
            <Link
              to="/dashboard/staff/register"
              className="flex items-center p-3 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
            >
              <div className="bg-green-100 p-2 rounded-lg ml-3">
                <UserPlus className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">إضافة موظف جديد</p>
                <p className="text-xs text-gray-600">إنشاء حساب موظف جديد</p>
              </div>
            </Link>
            
            <Link
              to="/dashboard/stats"
              className="flex items-center p-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
            >
              <div className="bg-purple-100 p-2 rounded-lg ml-3">
                <TrendingUp className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">عرض الإحصائيات</p>
                <p className="text-xs text-gray-600">تقارير شاملة ومفصلة</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminHome;
