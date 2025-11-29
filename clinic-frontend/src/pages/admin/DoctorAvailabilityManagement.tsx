import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Plus, Trash2, User, CheckCircle, XCircle } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import { Doctor } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatArabicDateWithWeekday } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

interface AvailabilitySlot {
  id: number;
  doctor_id: number;
  date: string;
  time_slot: string;
  is_available: boolean;
  is_active: boolean;
}

interface CreateSlotForm {
  date: string;
  time: string;
}

const DoctorAvailabilityManagement: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateSlotForm>({
    date: '',
    time: ''
  });

  useEffect(() => {
    loadDoctors();
  }, []);

  useEffect(() => {
    if (selectedDoctor) {
      loadAvailabilitySlots();
    }
  }, [selectedDoctor]);

  const loadDoctors = async () => {
    try {
      setLoading(true);
      const data = await appointmentService.getDoctors();
      setDoctors(data.filter(doctor => doctor.is_active));
    } catch (error) {
      console.error('Failed to load doctors:', error);
      toast.error('فشل في تحميل قائمة الأطباء');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailabilitySlots = async () => {
    if (!selectedDoctor) return;
    
    try {
      setLoadingSlots(true);
      const response = await appointmentService.getDoctorAvailabilitySlots(selectedDoctor.id);
      setAvailabilitySlots(response);
    } catch (error: any) {
      console.error('Failed to load availability slots:', error);
      
      // Check if it's a database table not found error
      if (error.response?.status === 500 && error.message?.includes('does not exist')) {
        toast.error('النظام غير مُعد بشكل صحيح. يرجى تشغيل سكريبت الإعداد أولاً.');
      } else {
        toast.error('فشل في تحميل الأوقات المتاحة');
      }
      setAvailabilitySlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !createForm.date || !createForm.time) return;

    try {
      setProcessing(true);
      
      // Ensure we have proper date and time values
      const dateString = createForm.date; // Already in YYYY-MM-DD format from input
      const timeString = createForm.time; // Already in HH:MM format from input
      
      // Create the datetime string in the correct format
      const dateTimeString = `${dateString}T${timeString}:00`;
      
      console.log('📤 Creating slot with data:', {
        date: dateString,
        time_slot: dateTimeString
      });
      
      await appointmentService.createAvailabilitySlot(selectedDoctor.id, {
        date: dateString,
        time_slot: dateTimeString
      });
      
      toast.success('تم إنشاء الوقت المتاح بنجاح');
      setShowCreateModal(false);
      setCreateForm({ date: '', time: '' });
      await loadAvailabilitySlots();
    } catch (error: any) {
      console.error('❌ Slot creation error:', error);
      toast.error(error.response?.data?.message || 'فشل في إنشاء الوقت المتاح');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteSlot = async (slotId: number) => {
    if (!confirm('هل أنت متأكد من إلغاء هذا الوقت؟')) return;

    try {
      setProcessing(true);
      await appointmentService.deleteAvailabilitySlot(slotId);
      toast.success('تم إلغاء الوقت بنجاح');
      await loadAvailabilitySlots();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'فشل في إلغاء الوقت');
    } finally {
      setProcessing(false);
    }
  };

  const groupSlotsByDate = (slots: AvailabilitySlot[]) => {
    const grouped: { [date: string]: AvailabilitySlot[] } = {};
    slots.forEach(slot => {
      if (!grouped[slot.date]) {
        grouped[slot.date] = [];
      }
      grouped[slot.date].push(slot);
    });
    return grouped;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  const groupedSlots = groupSlotsByDate(availabilitySlots);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إدارة أوقات الأطباء المتاحة</h1>
            <p className="text-gray-600 mt-1">إنشاء وإدارة الأوقات المتاحة للحجز</p>
          </div>
          {selectedDoctor && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary flex items-center"
              disabled={processing}
            >
              <Plus className="w-5 h-5 ml-2" />
              إضافة وقت متاح
            </button>
          )}
        </div>
      </div>

      {/* Doctor Selection */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">اختيار الطبيب</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((doctor) => (
            <button
              key={doctor.id}
              onClick={() => setSelectedDoctor(doctor)}
              className={`p-4 rounded-lg border-2 transition-all ${
                selectedDoctor?.id === doctor.id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center">
                <div className="bg-primary-100 p-2 rounded-full ml-3">
                  <User className="w-5 h-5 text-primary-600" />
                </div>
                <div className="text-right">
                  <h3 className="font-semibold text-gray-900">{doctor.name}</h3>
                  <p className="text-sm text-gray-600">{doctor.assigned_room?.name || 'غير محدد'}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Availability Slots */}
      {selectedDoctor && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">
              الأوقات المتاحة لـ: {selectedDoctor.name}
            </h2>
            {loadingSlots && <LoadingSpinner size="small" />}
          </div>

          {Object.keys(groupedSlots).length > 0 ? (
            <div className="space-y-6">
              {Object.entries(groupedSlots)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([date, slots]) => (
                  <div key={date} className="border rounded-lg p-4">
                    <h3 className="text-md font-semibold text-gray-900 mb-3 flex items-center">
                      <Calendar className="w-5 h-5 ml-2" />
                      {formatArabicDateWithWeekday(date)}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {slots
                        .sort((a, b) => new Date(a.time_slot).getTime() - new Date(b.time_slot).getTime())
                        .map((slot) => (
                          <div
                            key={slot.id}
                            className={`p-3 rounded-lg border ${
                              slot.is_available
                                ? 'border-green-200 bg-green-50'
                                : 'border-red-200 bg-red-50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center">
                                <Clock className="w-4 h-4 ml-2 text-gray-600" />
                                <span className="text-sm font-medium">
                                  {new Date(slot.time_slot).toLocaleTimeString('ar-SA', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true
                                  })}
                                </span>
                              </div>
                              <div className="flex items-center space-x-2">
                                {slot.is_available ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-red-600" />
                                )}
                                <button
                                  onClick={() => handleDeleteSlot(slot.id)}
                                  disabled={processing || !slot.is_available}
                                  className="text-red-600 hover:text-red-700 disabled:opacity-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <div className="mt-2">
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                slot.is_available
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {slot.is_available ? 'متاح للحجز' : 'محجوز'}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد أوقات محددة</h3>
              <p className="text-gray-500 mb-4">لم يتم إنشاء أوقات متاحة لهذا الطبيب بعد</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary inline-flex items-center"
              >
                <Plus className="w-5 h-5 ml-2" />
                إضافة أول وقت متاح
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create Slot Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">إضافة وقت متاح جديد</h3>
            <form onSubmit={handleCreateSlot} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  التاريخ
                </label>
                <input
                  type="date"
                  value={createForm.date}
                  onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الوقت
                </label>
                <input
                  type="time"
                  value={createForm.time}
                  onChange={(e) => setCreateForm({ ...createForm, time: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={processing}
                  className="btn-primary flex-1 flex items-center justify-center"
                >
                  {processing ? (
                    <LoadingSpinner size="small" />
                  ) : (
                    <>
                      <Plus className="w-4 h-4 ml-2" />
                      إضافة الوقت
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorAvailabilityManagement;
