import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Users, 
  DollarSign,
  TrendingUp
} from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { Appointment } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const StaffHome: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayStats, setTodayStats] = useState({
    total: 0,
    confirmed: 0,
    pending: 0,
    completed: 0,
    cancelled: 0,
  });

  useEffect(() => {
    loadTodayAppointments();
  }, []);

  const loadTodayAppointments = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const data = await appointmentService.getCalendarEvents({ date: today });
      setAppointments(data);
      
      // Calculate stats
      const stats = data.reduce((acc, appointment) => {
        acc.total++;
        switch (appointment.status) {
          case 'CONFIRMED':
            acc.confirmed++;
            break;
          case 'PENDING':
            acc.pending++;
            break;
          case 'COMPLETED':
            acc.completed++;
            break;
          case 'CANCELLED':
            acc.cancelled++;
            break;
        }
        return acc;
      }, {
        total: 0,
        confirmed: 0,
        pending: 0,
        completed: 0,
        cancelled: 0,
      });
      
      setTodayStats(stats);
    } catch (error) {
      toast.error('فشل في تحميل مواعيد اليوم');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'CONFIRMED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'COMPLETED':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'قيد الانتظار';
      case 'CONFIRMED':
        return 'مؤكد';
      case 'CANCELLED':
        return 'ملغي';
      case 'COMPLETED':
        return 'مكتمل';
      default:
        return status;
    }
  };

  const formatTime = (dateTimeString: string) => {
    return new Date(dateTimeString).toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const todayAppointments = appointments.filter(apt => {
    const today = new Date().toISOString().split('T')[0];
    return apt.time_slot.startsWith(today);
  });

  const pendingAppointments = todayAppointments.filter(apt => apt.status === 'PENDING');
  const confirmedAppointments = todayAppointments.filter(apt => apt.status === 'CONFIRMED');

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">لوحة تحكم الاستقبال</h1>
        <p className="text-gray-600">
          إدارة مواعيد اليوم ومتابعة حالة المرضى
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-lg ml-4">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{todayStats.total}</p>
              <p className="text-sm text-gray-600">إجمالي اليوم</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-yellow-100 p-3 rounded-lg ml-4">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{todayStats.pending}</p>
              <p className="text-sm text-gray-600">في الانتظار</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-lg ml-4">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{todayStats.confirmed}</p>
              <p className="text-sm text-gray-600">مؤكدة</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-lg ml-4">
              <CheckCircle className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{todayStats.completed}</p>
              <p className="text-sm text-gray-600">مكتملة</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-red-100 p-3 rounded-lg ml-4">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{todayStats.cancelled}</p>
              <p className="text-sm text-gray-600">ملغية</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/dashboard/appointments"
          className="bg-primary-600 hover:bg-primary-700 text-white rounded-lg p-6 transition-colors group"
        >
          <div className="flex items-center">
            <div className="bg-white bg-opacity-20 p-3 rounded-lg ml-4">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">إدارة المواعيد</h3>
              <p className="text-primary-100">عرض وإدارة جميع المواعيد</p>
            </div>
          </div>
        </Link>

        {pendingAppointments.length > 0 && (
          <div className="bg-yellow-50 border-2 border-yellow-200 text-yellow-800 rounded-lg p-6">
            <div className="flex items-center">
              <div className="bg-yellow-100 p-3 rounded-lg ml-4">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">مواعيد في الانتظار</h3>
                <p className="text-yellow-600">هناك {pendingAppointments.length} موعد يحتاج تأكيد</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Today's Appointments */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">مواعيد اليوم</h2>
          <Link
            to="/dashboard/appointments"
            className="text-primary-600 hover:text-primary-500 text-sm font-medium"
          >
            عرض الكل
          </Link>
        </div>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="large" />
          </div>
        ) : todayAppointments.length > 0 ? (
          <div className="space-y-4">
            {todayAppointments.slice(0, 5).map((appointment) => (
              <div key={appointment.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center">
                  <div className={`p-2 rounded-lg ml-4 ${
                    appointment.status === 'CONFIRMED' ? 'bg-green-100' :
                    appointment.status === 'PENDING' ? 'bg-yellow-100' :
                    appointment.status === 'CANCELLED' ? 'bg-red-100' : 'bg-blue-100'
                  }`}>
                    {appointment.status === 'CONFIRMED' ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : appointment.status === 'PENDING' ? (
                      <Clock className="w-5 h-5 text-yellow-600" />
                    ) : appointment.status === 'CANCELLED' ? (
                      <XCircle className="w-5 h-5 text-red-600" />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {appointment.student?.first_name} {appointment.student?.last_name}
                    </p>
                    <p className="text-sm text-gray-600">
                      مع {appointment.doctor?.name} - {formatTime(appointment.time_slot)}
                    </p>
                  </div>
                </div>
                <div className="text-left">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
                    {getStatusText(appointment.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>لا توجد مواعيد اليوم</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffHome;
