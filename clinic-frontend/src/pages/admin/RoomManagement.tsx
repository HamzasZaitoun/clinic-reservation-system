import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, MapPin, CheckCircle, XCircle } from 'lucide-react';
import { roomService } from '../../services/roomService';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

interface Room {
  id: number;
  name: string;
  description: string;
  capacity?: number;
  is_available?: boolean;
  equipment?: string[];
  created_at: string;
}

const RoomManagement: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  // Load rooms from API
  useEffect(() => {
    loadRooms();
  }, []);

  const loadRooms = async () => {
    try {
      setLoading(true);
      const data = await roomService.getRooms();
      setRooms(data);
    } catch (error) {
      console.error('Failed to load rooms:', error);
      toast.error('فشل في تحميل بيانات الغرف');
    } finally {
      setLoading(false);
    }
  };

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    capacity: '',
    equipment: '',
    is_available: true,
  });

  const handleAddRoom = () => {
    setEditingRoom(null);
    setFormData({
      name: '',
      description: '',
      capacity: '',
      equipment: '',
      is_available: true,
    });
    setShowModal(true);
  };

  const handleEditRoom = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      name: room.name,
      description: room.description,
      capacity: room.capacity?.toString() || '',
      equipment: room.equipment?.join(', ') || '',
      is_available: room.is_available || true,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const roomData = {
        name: formData.name,
        description: formData.description,
        capacity: parseInt(formData.capacity) || 1,
        equipment: formData.equipment.split(',').map(eq => eq.trim()).filter(eq => eq),
        is_available: formData.is_available,
      };

      if (editingRoom) {
        // Update existing room
        await roomService.updateRoom(editingRoom.id, roomData);
        toast.success('تم تحديث الغرفة بنجاح');
      } else {
        // Add new room
        await roomService.createRoom(roomData);
        toast.success('تم إضافة الغرفة بنجاح');
      }

      setShowModal(false);
      loadRooms(); // Reload data from server
    } catch (error) {
      toast.error('فشل في حفظ الغرفة');
      console.error(error);
    }
  };

  const handleDeleteRoom = async (id: number) => {
    if (confirm('هل أنت متأكد من حذف هذه الغرفة؟')) {
      try {
        await roomService.deleteRoom(id);
        toast.success('تم حذف الغرفة بنجاح');
        loadRooms(); // Reload data from server
      } catch (error) {
        toast.error('فشل في حذف الغرفة');
        console.error(error);
      }
    }
  };

  // Note: Backend doesn't support room availability toggle yet
  // This function is kept for UI purposes only
  const toggleRoomAvailability = async (id: number) => {
    try {
      const room = rooms.find(r => r.id === id);
      if (!room) return;

      // Toggle availability status
      const updatedRoomData = {
        is_available: !room.is_available,
        name: room.name,
        description: room.description,
      };

      await roomService.updateRoom(id, updatedRoomData);
      toast.success(`تم ${updatedRoomData.is_available ? 'تفعيل' : 'إلغاء تفعيل'} الغرفة بنجاح`);
      loadRooms(); // Reload to get updated data
    } catch (error) {
      toast.error('فشل في تغيير حالة الغرفة');
      console.error(error);
    }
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
            <h1 className="text-2xl font-bold text-gray-900 mb-2">إدارة الغرف</h1>
            <p className="text-gray-600">
              إضافة وتعديل وإدارة غرف العلاج
            </p>
          </div>
          <button
            onClick={handleAddRoom}
            className="btn-primary flex items-center"
          >
            <Plus className="w-5 h-5 ml-2" />
            إضافة غرفة جديدة
          </button>
        </div>
      </div>

      {/* Rooms List */}
      {rooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <div key={room.id} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <div className="bg-green-100 p-3 rounded-full ml-4">
                    <MapPin className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{room.name}</h3>
                    <p className="text-sm text-gray-600">{room.description}</p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => toggleRoomAvailability(room.id)}
                    className={`p-1 rounded-full ${room.is_available
                      ? 'text-green-600 hover:text-green-700'
                      : 'text-red-600 hover:text-red-700'
                      }`}
                  >
                    {room.is_available ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <XCircle className="w-5 h-5" />
                    )}
                  </button>
                  <button
                    onClick={() => handleEditRoom(room)}
                    className="p-1 text-blue-600 hover:text-blue-700"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDeleteRoom(room.id)}
                    className="p-1 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">السعة:</span>
                  <span className="font-medium">{room.capacity || 1} مريض</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">الحالة:</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${room.is_available
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                    }`}>
                    {room.is_available ? 'متاحة' : 'غير متاحة'}
                  </span>
                </div>
                {room.equipment && room.equipment.length > 0 && (
                  <div>
                    <span className="text-gray-600">المعدات:</span>
                    <div className="mt-1">
                      {room.equipment.slice(0, 2).map((item, index) => (
                        <span
                          key={index}
                          className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full ml-1 mb-1"
                        >
                          {item}
                        </span>
                      ))}
                      {room.equipment.length > 2 && (
                        <span className="text-xs text-gray-500">
                          +{room.equipment.length - 2} المزيد
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا يوجد غرف</h3>
          <p className="text-gray-500 mb-4">لم يتم إضافة أي غرف بعد</p>
          <button
            onClick={handleAddRoom}
            className="btn-primary inline-flex items-center"
          >
            <Plus className="w-5 h-5 ml-2" />
            إضافة غرفة جديدة
          </button>
        </div>
      )}

      {/* Add/Edit Room Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingRoom ? 'تعديل بيانات الغرفة' : 'إضافة غرفة جديدة'}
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
                  <label className="form-label">اسم الغرفة *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    placeholder="الغرفة 101 - قسم العلاج الطبيعي"
                  />
                </div>

                <div>
                  <label className="form-label">وصف الغرفة *</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-input"
                    placeholder="وصف مختصر للغرفة ومعداتها..."
                  />
                </div>

                <div>
                  <label className="form-label">السعة (عدد المرضى) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="form-input"
                    placeholder="2"
                  />
                </div>

                <div>
                  <label className="form-label">المعدات والأجهزة</label>
                  <textarea
                    rows={3}
                    value={formData.equipment}
                    onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                    className="form-input"
                    placeholder="جهاز العلاج بالحرارة, جهاز العلاج بالتبريد, طاولة العلاج"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    افصل بين المعدات والأجهزة بفاصلة (,)
                  </p>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.is_available}
                      onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                      className="ml-2"
                    />
                    <span className="text-sm text-gray-700">متاحة للحجز</span>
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
                  {editingRoom ? 'تحديث' : 'إضافة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomManagement;
