import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, CheckCircle, XCircle, Plus } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { Appointment } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatAppointmentDateTime } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

const StudentHome: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await appointmentService.getMyAppointments();
      setAppointments(data.slice(0, 5)); // Show only latest 5
    } catch (error) {
      toast.error('فشل في تحميل المواعيد');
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

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusText = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'مدفوع';
      case 'PENDING':
        return 'غير مدفوع';
      case 'CANCELLED':
        return 'ملغي';
      default:
        return status;
    }
  };

  const upcomingAppointments = appointments.filter(apt => 
    apt.status === 'CONFIRMED' && new Date(apt.time_slot) > new Date()
  );

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">مرحباً بك في عيادة العلاج الطبيعي</h1>
        <p className="text-gray-600">
          يمكنك حجز مواعيدك ومراجعة تاريخ العلاج الخاص بك من هنا
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/dashboard/book-appointment"
          className="bg-primary-600 hover:bg-primary-700 text-white rounded-lg p-6 transition-colors group"
        >
          <div className="flex items-center">
            <div className="bg-white bg-opacity-20 p-3 rounded-lg ml-4">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">حجز موعد جديد</h3>
              <p className="text-primary-100">احجز موعدك مع أطباء العلاج الطبيعي</p>
            </div>
          </div>
        </Link>

        <Link
          to="/dashboard/my-appointments"
          className="bg-white border-2 border-primary-600 text-primary-600 hover:bg-primary-50 rounded-lg p-6 transition-colors group"
        >
          <div className="flex items-center">
            <div className="bg-primary-600 text-white p-3 rounded-lg ml-4">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">مواعيدي</h3>
              <p className="text-gray-600">عرض جميع مواعيدك والحالة</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Upcoming Appointments */}
      {upcomingAppointments.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">المواعيد القادمة</h2>
          <div className="space-y-4">
            {upcomingAppointments.map((appointment) => (
              <div key={appointment.id} className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center">
                  <div className="bg-green-100 p-2 rounded-lg ml-4">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {appointment.doctor?.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      {formatAppointmentDateTime(appointment.time_slot)}
                    </p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
                  {getStatusText(appointment.status)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Appointments */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">آخر المواعيد</h2>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="large" />
          </div>
        ) : appointments.length > 0 ? (
          <div className="space-y-4">
            {appointments.map((appointment) => (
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
                      {appointment.doctor?.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      {new Date(appointment.time_slot).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    {appointment.payment_status === 'PENDING' && appointment.status === 'CONFIRMED' && (
                      <p className="text-sm text-yellow-600 font-medium">
                        المبلغ: {appointment.amount} دينار أردني (غير مدفوع)
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-left">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
                    {getStatusText(appointment.status)}
                  </span>
                  <div className="mt-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPaymentStatusColor(appointment.payment_status)}`}>
                      {getPaymentStatusText(appointment.payment_status)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>لا توجد مواعيد حالياً</p>
            <Link
              to="/dashboard/book-appointment"
              className="text-primary-600 hover:text-primary-500 font-medium mt-2 inline-block"
            >
              احجز موعدك الأول
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentHome;
