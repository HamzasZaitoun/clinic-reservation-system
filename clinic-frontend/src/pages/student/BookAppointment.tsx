import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Calendar as CalendarIcon, Clock, User, CheckCircle, XCircle } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { Doctor, TimeSlot } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatArabicDateWithWeekday } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

interface BookAppointmentForm {
  doctor_id: number;
  date: string;
  time_slot: string;
  notes?: string;
}

const BookAppointment: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [availableAppointments, setAvailableAppointments] = useState<any[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [booking, setBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState(''); // Single date selection

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<BookAppointmentForm>();

  useEffect(() => {
    loadDoctors();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadAvailableAppointments();
    }
  }, [selectedDate]);

  const loadDoctors = async () => {
    try {
      setLoadingDoctors(true);
      const data = await appointmentService.getActiveDoctors();
      setDoctors(data);
    } catch (error) {
      toast.error('فشل في تحميل قائمة الأطباء');
    } finally {
      setLoadingDoctors(false);
    }
  };

  const loadAvailableAppointments = async () => {
    if (!selectedDate) return;
    
    try {
      setLoadingAppointments(true);
      const allAppointments: any[] = [];
      
      // Get available appointments for each doctor on the selected date
      for (const doctor of doctors) {
        try {
          const slots = await appointmentService.getDoctorSlots(doctor.id, selectedDate);
          if (slots && slots.length > 0) {
            for (const slot of slots) {
              allAppointments.push({
                id: `${doctor.id}-${slot.id}`,
                doctor: doctor,
                slot: slot,
                time: slot.time_slot,
                available: slot.available
              });
            }
          }
        } catch (error) {
          // Skip doctors with no available slots
          console.log(`Doctor ${doctor.name} has no available slots`);
        }
      }
      
      // Sort appointments by time
      allAppointments.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
      setAvailableAppointments(allAppointments);
    } catch (error) {
      toast.error('فشل في تحميل المواعيد المتاحة');
    } finally {
      setLoadingAppointments(false);
    }
  };

  const handleBookAppointment = async (appointmentData: any) => {
    try {
      setBooking(true);
      
      const bookingPayload = {
        doctor_id: appointmentData.doctor.id,
        time_slot: appointmentData.time,
        notes: ''
      };
      
      const result = await appointmentService.bookAppointment(bookingPayload);
      
      // Remove the booked appointment from available list
      setAvailableAppointments(prev => 
        prev.filter(apt => apt.id !== appointmentData.id)
      );
      
      toast.success(result.message || 'تم حجز الموعد بنجاح!');
      reset();
      
    } catch (error: any) {
      toast.error(error.message || 'فشل في حجز الموعد');
    } finally {
      setBooking(false);
    }
  };

  const formatTime = (timeString: string) => {
    const date = new Date(timeString);
    return date.toLocaleTimeString('ar-SA', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const getNextDays = () => {
    const days = [];
    const today = new Date();
    
    for (let i = 1; i <= 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      days.push({
        value: date.toISOString().split('T')[0],
        label: formatArabicDateWithWeekday(date),
        isToday: date.toDateString() === today.toDateString()
      });
    }
    return days;
  };

  if (loadingDoctors) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200 p-6">
          <div className="flex items-center">
            <CalendarIcon className="w-6 h-6 text-primary-600 ml-3" />
            <h2 className="text-xl font-semibold text-gray-900">حجز موعد جديد</h2>
          </div>
          <p className="mt-2 text-gray-600">اختر التاريخ ثم اختر الموعد المتاح</p>
        </div>

        <div className="p-6">
          {/* Date Selection */}
          <div className="mb-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">اختر التاريخ</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {getNextDays().map((day) => (
                <button
                  key={day.value}
                  onClick={() => setSelectedDate(day.value)}
                  className={`p-3 rounded-lg border text-center transition-all ${
                    selectedDate === day.value
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="text-sm font-medium">{day.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Available Appointments */}
          {selectedDate && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                المواعيد المتاحة - {formatArabicDateWithWeekday(new Date(selectedDate))}
              </h3>
              
              {loadingAppointments ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner />
                </div>
              ) : availableAppointments.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500">لا توجد مواعيد متاحة في هذا التاريخ</p>
                  <p className="text-sm text-gray-400 mt-1">اختر تاريخاً آخر أو تواصل مع الإدارة</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-green-500 hover:shadow-md transition-all"
                    >
                      <div className="flex items-center mb-3">
                        <div className="bg-green-100 p-2 rounded-lg ml-3">
                          <User className="w-5 h-5 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{appointment.doctor.name}</h4>
                          <p className="text-sm text-gray-600">دكتور</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-primary-600">
                          <Clock className="w-4 h-4 ml-1" />
                          <span className="font-medium">{formatTime(appointment.time)}</span>
                        </div>
                        
                        <button
                          onClick={() => handleBookAppointment(appointment)}
                          disabled={booking || !appointment.available}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                          {booking ? 'جاري الحجز...' : 'احجز الآن'}
                        </button>
                      </div>
                      
                      {appointment.available ? (
                        <div className="flex items-center text-sm text-green-600 mt-2">
                          <CheckCircle className="w-4 h-4 ml-1" />
                          متاح للحجز
                        </div>
                      ) : (
                        <div className="flex items-center text-sm text-red-600 mt-2">
                          <XCircle className="w-4 h-4 ml-1" />
                          غير متاح
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;
