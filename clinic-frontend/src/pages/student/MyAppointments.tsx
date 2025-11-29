import React, { useEffect, useState } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, X, CreditCard } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { Appointment } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatArabicDateWithWeekday, formatTime } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

const MyAppointments: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await appointmentService.getMyAppointments();
      setAppointments(data);
    } catch (error) {
      toast.error('فشل في تحميل المواعيد');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    if (!confirm('هل أنت متأكد من إلغاء هذا الموعد؟')) {
      return;
    }

    try {
      setCanceling(appointmentId);
      await appointmentService.cancelAppointment(appointmentId);
      toast.success('تم إلغاء الموعد بنجاح');
      loadAppointments(); // Reload the list
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'فشل في إلغاء الموعد';
      toast.error(errorMessage);
    } finally {
      setCanceling(null);
    }
  };

  const canCancel = (appointment: Appointment) => {
    const now = new Date();
    const appointmentDate = new Date(appointment.time_slot);
    const hoursDifference = (appointmentDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    return (
      appointment.status !== 'CANCELLED' && 
      appointment.status !== 'COMPLETED' &&
      hoursDifference > 24 // Can cancel only if more than 24 hours before
    );
  };

  const filteredAppointments = appointments.filter(appointment => {
    const now = new Date();
    const appointmentDate = new Date(appointment.time_slot);
    
    switch (filter) {
      case 'upcoming':
        return appointmentDate >= now && appointment.status !== 'CANCELLED' && appointment.status !== 'COMPLETED';
      case 'past':
        return appointmentDate < now || appointment.status === 'COMPLETED';
      default:
        return true;
    }
  });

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

  const formatDateTime = (dateTimeString: string) => {
    return {
      date: formatArabicDateWithWeekday(dateTimeString),
      time: formatTime(dateTimeString),
    };
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex space-x-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            الكل ({appointments.length})
          </button>
          <button
            onClick={() => setFilter('upcoming')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'upcoming'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            القادمة ({appointments.filter(apt => {
              const now = new Date();
              const aptDate = new Date(apt.time_slot);
              return aptDate >= now && apt.status !== 'CANCELLED' && apt.status !== 'COMPLETED';
            }).length})
          </button>
          <button
            onClick={() => setFilter('past')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'past'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            السابقة ({appointments.filter(apt => {
              const now = new Date();
              const aptDate = new Date(apt.time_slot);
              return aptDate < now || apt.status === 'COMPLETED';
            }).length})
          </button>
        </div>
      </div>

      {/* Appointments List */}
      {filteredAppointments.length > 0 ? (
        <div className="space-y-4">
          {filteredAppointments.map((appointment) => {
            const { date, time } = formatDateTime(appointment.time_slot);
            const now = new Date();
            const appointmentDate = new Date(appointment.time_slot);
            const isPast = appointmentDate < now || appointment.status === 'COMPLETED';
            
            return (
              <div key={appointment.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    <div className={`p-3 rounded-lg ml-4 ${
                      appointment.status === 'CONFIRMED' ? 'bg-green-100' :
                      appointment.status === 'PENDING' ? 'bg-yellow-100' :
                      appointment.status === 'CANCELLED' ? 'bg-red-100' : 'bg-blue-100'
                    }`}>
                      {appointment.status === 'CONFIRMED' ? (
                        <CheckCircle className="w-6 h-6 text-green-600" />
                      ) : appointment.status === 'PENDING' ? (
                        <Clock className="w-6 h-6 text-yellow-600" />
                      ) : appointment.status === 'CANCELLED' ? (
                        <XCircle className="w-6 h-6 text-red-600" />
                      ) : (
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {appointment.doctor?.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">
                        {appointment.doctor?.specialization}
                      </p>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center text-gray-600">
                          <Calendar className="w-4 h-4 ml-2" />
                          {date}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Clock className="w-4 h-4 ml-2" />
                          {time}
                        </div>
                      </div>

                      {appointment.notes && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">الملاحظات: </span>
                            {appointment.notes}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex items-center space-x-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
                          {getStatusText(appointment.status)}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPaymentStatusColor(appointment.payment_status)}`}>
                          {getPaymentStatusText(appointment.payment_status)}
                        </span>
                        {appointment.payment_status === 'PENDING' && appointment.status === 'CONFIRMED' && !isPast && (
                          <span className="text-sm font-medium text-yellow-600">
                            المبلغ: {appointment.amount} دينار أردني
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col space-y-2">
                    {canCancel(appointment) && (
                      <button
                        onClick={() => handleCancelAppointment(appointment.id)}
                        disabled={canceling === appointment.id}
                        className="btn-danger text-sm px-4 py-2 flex items-center"
                      >
                        {canceling === appointment.id ? (
                          <LoadingSpinner size="small" className="ml-2" />
                        ) : (
                          <X className="w-4 h-4 ml-2" />
                        )}
                        إلغاء
                      </button>
                    )}
                    
                    {/* Payment button removed - students pay in clinic */}
                    {/* Students pay in person when they visit the clinic */}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد مواعيد</h3>
          <p className="text-gray-500 mb-4">
            {filter === 'all' && 'لم تقم بحجز أي مواعيد بعد'}
            {filter === 'upcoming' && 'لا توجد مواعيد قادمة'}
            {filter === 'past' && 'لا توجد مواعيد سابقة'}
          </p>
        </div>
      )}
    </div>
  );
};

export default MyAppointments;
