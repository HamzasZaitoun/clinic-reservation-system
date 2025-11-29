import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, Phone, Filter, Edit, CheckCircle, XCircle } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { Appointment } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const AppointmentManagement: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);

  // Filters
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadAppointments();
  }, [selectedDate, selectedStatus, selectedDoctor]);

  const loadAppointments = async () => {
    try {
      setLoading(true);

      const filters: any = {};
      if (selectedDate) filters.date = selectedDate;
      if (selectedStatus) filters.status = selectedStatus;
      if (selectedDoctor) filters.doctor_id = parseInt(selectedDoctor);

      const data = await appointmentService.getCalendarEvents(filters);
      setAppointments(data);
    } catch (error) {
      console.error('Failed to load appointments:', error);
      // For demo, use mock data
      const mockAppointments: Appointment[] = [
        {
          id: 1,
          student_id: 1,
          doctor_id: 1,
          time_slot: '2024-12-30T10:00:00Z',
          status: 'CONFIRMED',
          notes: 'علاج طبيعي للركبة',
          payment_status: 'PAID',
          amount: 50,
          created_at: '2024-12-25T00:00:00Z',
          updated_at: '2024-12-25T00:00:00Z',
          student: {
            first_name: 'أحمد',
            last_name: 'محمد',
            email: 'student@example.com',
          },
          doctor: {
            id: 1,
            name: 'د. سارة أحمد',
            specialization: 'علاج طبيعي رياضي',
          },
        },
        {
          id: 2,
          student_id: 2,
          doctor_id: 2,
          time_slot: '2024-12-30T14:00:00Z',
          status: 'PENDING',
          notes: '',
          payment_status: 'PENDING',
          amount: 50,
          created_at: '2024-12-27T00:00:00Z',
          updated_at: '2024-12-27T00:00:00Z',
          student: {
            first_name: 'فاطمة',
            last_name: 'علي',
            email: 'student2@example.com',
          },
          doctor: {
            id: 2,
            name: 'د. محمد علي',
            specialization: 'علاج طبيعي عصبي',
          },
        },
        {
          id: 3,
          student_id: 3,
          doctor_id: 3,
          time_slot: '2024-12-31T09:00:00Z',
          status: 'CANCELLED',
          notes: 'إلغاء من المريض',
          payment_status: 'CANCELLED',
          amount: 50,
          created_at: '2024-12-20T00:00:00Z',
          updated_at: '2024-12-29T00:00:00Z',
          student: {
            first_name: 'علي',
            last_name: 'حسن',
            email: 'student3@example.com',
          },
          doctor: {
            id: 3,
            name: 'د. فاطمة حسن',
            specialization: 'علاج طبيعي للأطفال',
          },
        },
        {
          id: 4,
          student_id: 4,
          doctor_id: 4,
          time_slot: '2024-12-31T11:00:00Z',
          status: 'COMPLETED',
          notes: 'جلسة علاج طبيعي ناجحة',
          payment_status: 'PAID',
          amount: 50,
          created_at: '2024-12-20T00:00:00Z',
          updated_at: '2024-12-31T00:00:00Z',
          student: {
            first_name: 'سارة',
            last_name: 'أحمد',
            email: 'student4@example.com',
          },
          doctor: {
            id: 4,
            name: 'د. أحمد سعد',
            specialization: 'علاج طبيعي عام',
          },
        },
      ];
      setAppointments(mockAppointments);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (appointmentId: number, newStatus: string) => {
    try {
      let updatedAppointment;
      if (newStatus === 'CONFIRMED') {
        updatedAppointment = await appointmentService.confirmAppointment(appointmentId);
      } else if (newStatus === 'CANCELLED') {
        updatedAppointment = await appointmentService.cancelStaffAppointment(appointmentId);
      }

      if (updatedAppointment) {
        setAppointments(appointments.map(apt =>
          apt.id === appointmentId ? updatedAppointment : apt
        ));
      }
    } catch (error) {
      // For demo, update locally
      setAppointments(appointments.map(apt =>
        apt.id === appointmentId ? { ...apt, status: newStatus as any } : apt
      ));
    }
  };

  const handleUpdatePayment = async (appointmentId: number, paymentStatus: string) => {
    try {
      const updatedAppointment = { ...appointments.find(a => a.id === appointmentId) };
      updatedAppointment.payment_status = paymentStatus as any;
      if (paymentStatus === 'PAID') {
        updatedAppointment.status = 'COMPLETED';
      }

      setAppointments(appointments.map(apt =>
        apt.id === appointmentId ? updatedAppointment : apt
      ));
    } catch (error) {
      console.error('Failed to update payment:', error);
    }
  };

  const filteredAppointments = appointments.filter(appointment => {
    const studentName = `${appointment.student?.first_name || ''} ${appointment.student?.last_name || ''}`;
    return (
      studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.student?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.doctor?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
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
    const date = new Date(dateTimeString);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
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
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إدارة المواعيد</h1>
            <p className="text-gray-600 mt-1">عرض وإدارة جميع مواعيد العيادة</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Filter className="w-5 h-5 ml-2" />
          فلاتر البحث
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="form-label">البحث</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              placeholder="اسم المريض أو الطبيب..."
            />
          </div>

          <div>
            <label className="form-label">التاريخ</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="form-input"
            />
          </div>

          <div>
            <label className="form-label">الحالة</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="form-input"
            >
              <option value="">جميع الحالات</option>
              <option value="PENDING">قيد الانتظار</option>
              <option value="CONFIRMED">مؤكد</option>
              <option value="COMPLETED">مكتمل</option>
              <option value="CANCELLED">ملغي</option>
            </select>
          </div>

          <div>
            <label className="form-label">الطبيب</label>
            <select
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
              className="form-input"
            >
              <option value="">جميع الأطباء</option>
              <option value="1">د. سارة أحمد</option>
              <option value="2">د. محمد علي</option>
              <option value="3">د. فاطمة حسن</option>
              <option value="4">د. أحمد سعد</option>
            </select>
          </div>
        </div>
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        {filteredAppointments.length > 0 ? (
          filteredAppointments.map((appointment) => {
            const { date, time } = formatDateTime(appointment.time_slot);

            return (
              <div key={appointment.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    <div className={`p-3 rounded-lg ml-4 ${appointment.status === 'CONFIRMED' ? 'bg-green-100' :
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
                      <div className="flex items-center mb-2">
                        <User className="w-5 h-5 text-gray-400 ml-2" />
                        <h3 className="text-lg font-semibold text-gray-900">
                          {appointment.student?.first_name} {appointment.student?.last_name}
                        </h3>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                        <div className="flex items-center text-gray-600">
                          <Calendar className="w-4 h-4 ml-2" />
                          {date}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Clock className="w-4 h-4 ml-2" />
                          {time}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <User className="w-4 h-4 ml-2" />
                          {appointment.doctor?.name}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Phone className="w-4 h-4 ml-2" />
                          {appointment.amount} JOD
                        </div>
                      </div>

                      {appointment.notes && (
                        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">الملاحظات: </span>
                            {appointment.notes}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center space-x-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
                          {getStatusText(appointment.status)}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPaymentStatusColor(appointment.payment_status)}`}>
                          {getPaymentStatusText(appointment.payment_status)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col space-y-2">
                    {appointment.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(appointment.id, 'CONFIRMED')}
                          className="btn-success text-sm px-4 py-2 flex items-center"
                        >
                          <CheckCircle className="w-4 h-4 ml-2" />
                          تأكيد
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(appointment.id, 'CANCELLED')}
                          className="btn-danger text-sm px-4 py-2 flex items-center"
                        >
                          <XCircle className="w-4 h-4 ml-2" />
                          إلغاء
                        </button>
                      </>
                    )}

                    {appointment.payment_status === 'PENDING' && appointment.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleUpdatePayment(appointment.id, 'PAID')}
                        className="btn-primary text-sm px-4 py-2 flex items-center"
                      >
                        <CheckCircle className="w-4 h-4 ml-2" />
                        تأكيد الدفع
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد مواعيد</h3>
            <p className="text-gray-500">
              {searchTerm || selectedDate || selectedStatus || selectedDoctor
                ? 'لا توجد مواعيد تطابق الفلاتر المحددة'
                : 'لم يتم إضافة أي مواعيد بعد'
              }
            </p>
          </div>
        )}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-lg ml-4">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{filteredAppointments.length}</p>
              <p className="text-sm text-gray-600">إجمالي المواعيد</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-yellow-100 p-3 rounded-lg ml-4">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {filteredAppointments.filter(apt => apt.status === 'PENDING').length}
              </p>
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
              <p className="text-2xl font-bold text-gray-900">
                {filteredAppointments.filter(apt => apt.status === 'CONFIRMED').length}
              </p>
              <p className="text-sm text-gray-600">مؤكدة</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-lg ml-4">
              <User className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {filteredAppointments.reduce((sum, apt) => sum + (apt.amount || 0), 0)} JOD
              </p>
              <p className="text-sm text-gray-600">إجمالي الإيرادات</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentManagement;
