import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, User, CheckCircle, XCircle } from 'lucide-react';
import { appointmentService } from '../../services/appointmentService';
import api from '../../utils/api';
import { Doctor } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

interface DoctorInterface {
  id: number;
  name: string;
  assigned_room_id?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  assigned_room?: {
    id: number;
    name: string;
  };
}

const DoctorManagement: React.FC = () => {
  const [doctors, setDoctors] = useState<DoctorInterface[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorInterface | null>(null);
  const [showInactiveDoctors, setShowInactiveDoctors] = useState(true); // Show inactive by default

  // Load doctors and rooms from API
  useEffect(() => {
    loadDoctors();
    loadRooms();
  }, []);

  const loadDoctors = async () => {
    try {
      setLoading(true);
      const data = await appointmentService.getDoctors();
      setDoctors(data);
    } catch (error) {
      console.error('Failed to load doctors:', error);
      toast.error('فشل في تحميل بيانات الأطباء');
    } finally {
      setLoading(false);
    }
  };

  const loadRooms = async () => {
    try {
      const response = await api.get('/resources/rooms');
      const roomsData = response.data?.data?.rooms || response.data?.rooms || [];
      setRooms(roomsData);
    } catch (error) {
      console.error('Failed to load rooms:', error);
      toast.error('فشل في تحميل بيانات الغرف');
    }
  };

  const [formData, setFormData] = useState({
    name: '',
    assigned_room_id: '',
    phone: '',
    email: '',
    experience_years: '',
    is_available: true,
  });

  const handleAddDoctor = () => {
    setEditingDoctor(null);
    setFormData({
      name: '',
      assigned_room_id: '',
      phone: '',
      email: '',
      experience_years: '',
      is_available: true,
    });
    setShowModal(true);
  };

  const handleEditDoctor = (doctor: DoctorInterface) => {
    setEditingDoctor(doctor);
    setFormData({
      name: doctor.name,
      assigned_room_id: doctor.assigned_room_id?.toString() || '',
      phone: '',
      email: '',
      experience_years: '',
      is_available: doctor.is_active,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingDoctor) {
        // Update existing doctor
        await appointmentService.updateDoctor(editingDoctor.id, formData);
        toast.success('Doctor updated successfully');
      } else {
        // Add new doctor
        await appointmentService.addDoctor(formData);
        toast.success('Doctor added successfully');
      }
      setShowModal(false);
      loadDoctors(); // Refresh list after successful operation
    } catch (error) {
      toast.error('Failed to save doctor');
      console.error(error);
    }
  };

  const handleDeleteDoctor = async (id: number) => {
    if (confirm('هل أنت متأكد من حذف هذا الطبيب؟')) {
      try {
        await appointmentService.deleteDoctor(id);
        toast.success('Doctor deleted successfully');
        setDoctors(doctors.filter(doc => doc.id !== id));
      } catch (error) {
        toast.error('Failed to delete doctor');
        console.error(error);
      }
    }
  };

  const toggleDoctorAvailability = async (id: number) => {
    const doctorToToggle = doctors.find(doc => doc.id === id);
    if (!doctorToToggle) return;

    try {
      setProcessing(id);

      if (doctorToToggle.is_active) {
        await appointmentService.deactivateDoctor(id);
        toast.success('تم إلغاء تفعيل الطبيب بنجاح - سيبقى ظاهراً في القائمة كغير نشط');
      } else {
        await appointmentService.activateDoctor(id);
        toast.success('تم تفعيل الطبيب بنجاح');
      }

      loadDoctors(); // Refresh list after successful operation
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'فشل في تحديث حالة الطبيب');
      console.error(error);
    } finally {
      setProcessing(null);
    }
  };

  const specializations = [
    'علاج طبيعي رياضي',
    'علاج طبيعي عصبي',
    'علاج طبيعي للأطفال',
    'علاج طبيعي عام',
    'علاج طبيعي للمسنين',
    'علاج طبيعي ما بعد الجراحة',
  ];

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">إدارة الأطباء</h1>
            <p className="text-gray-600">
              إضافة وتعديل وإدارة بيانات الأطباء
            </p>
          </div>
          <button
            onClick={handleAddDoctor}
            className="btn-primary flex items-center"
          >
            <Plus className="w-5 h-5 ml-2" />
            إضافة طبيب جديد
          </button>
        </div>
      </div>

      {/* Doctors List */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">الأطباء</h2>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-600">
              <span className="text-green-600 font-medium">
                {doctors.filter(d => d.is_active).length}
              </span> نشط | 
              <span className="text-red-600 font-medium mr-1">
                {doctors.filter(d => !d.is_active).length}
              </span> غير نشط
            </div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={showInactiveDoctors}
                onChange={(e) => setShowInactiveDoctors(e.target.checked)}
                className="ml-2 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">إظهار الأطباء غير النشطين</span>
            </label>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {doctors
          .filter(doctor => showInactiveDoctors || doctor.is_active)
          .map((doctor) => (
          <div 
            key={doctor.id} 
            className={`bg-white rounded-lg shadow-md p-6 transition-opacity ${
              doctor.is_active 
                ? 'opacity-100' 
                : 'opacity-60 bg-gray-50 border border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center">
                <div className="bg-primary-100 p-3 rounded-full ml-4">
                  <User className="w-6 h-6 text-primary-600" />
                </div>
                <div>
                  <h3 className={`text-lg font-semibold ${doctor.is_active ? 'text-gray-900' : 'text-gray-500'}`}>
                    {doctor.name}
                    {!doctor.is_active && (
                      <span className="text-xs font-normal text-red-600 mr-2">(غير نشط)</span>
                    )}
                  </h3>
                  <p className={`text-sm ${doctor.is_active ? 'text-gray-600' : 'text-gray-400'}`}>
                    {doctor.assigned_room?.name || 'غير معروف'}
                  </p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => toggleDoctorAvailability(doctor.id)}
                  disabled={processing === doctor.id}
                  className={`p-1 rounded-full ${doctor.is_active
                    ? 'text-green-600 hover:text-green-700'
                    : 'text-red-600 hover:text-red-700'
                    }`}
                >
                  {processing === doctor.id ? (
                    <LoadingSpinner size="small" />
                  ) : doctor.is_active ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <XCircle className="w-5 h-5" />
                  )}
                </button>
                <button
                  onClick={() => handleEditDoctor(doctor)}
                  className="p-1 text-blue-600 hover:text-blue-700"
                >
                  <Edit className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDeleteDoctor(doctor.id)}
                  className="p-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">الهاتف:</span>
                <span className="font-medium">غير متوفر</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">البريد:</span>
                <span className="font-medium text-xs">غير متوفر</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">سنوات الخبرة:</span>
                <span className="font-medium">غير متوفر</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">الحالة:</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${doctor.is_active
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
                  }`}>
                  {doctor.is_active ? 'متاح' : 'غير متاح'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Doctor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingDoctor ? 'تعديل بيانات الطبيب' : 'إضافة طبيب جديد'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="form-label">اسم الطبيب *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    placeholder="د. محمد أحمد"
                  />
                </div>

                <div>
                  <label className="form-label">الغرفة *</label>
                  <select
                    required
                    value={formData.assigned_room_id}
                    onChange={(e) => setFormData({ ...formData, assigned_room_id: e.target.value })}
                    className="form-input"
                  >
                    <option value="">اختر الغرفة</option>
                    {rooms.map((room) => (
                      <option key={room.id} value={room.id}>{room.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="form-input"
                    placeholder="+962791234567"
                  />
                </div>

                <div>
                  <label className="form-label">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="form-input"
                    placeholder="doctor@clinic.jo"
                  />
                </div>

                <div>
                  <label className="form-label">سنوات الخبرة</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.experience_years}
                    onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                    className="form-input"
                    placeholder="5"
                  />
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.is_available}
                      onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                      className="ml-2"
                    />
                    <span className="text-sm text-gray-700">متاح للحجز</span>
                  </label>
                </div>
              </div>

              <div className="flex space-x-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary flex-1"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1"
                >
                  {editingDoctor ? 'تحديث' : 'إضافة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorManagement;
