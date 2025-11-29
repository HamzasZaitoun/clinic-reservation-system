import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Edit,
  Shield,
  Calendar,
  Check,
  X as XIcon,
  Mail,
  Trash2
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { Staff } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useAuth } from '../../contexts/AuthContext';
import PermissionGuard from '../../components/auth/PermissionGuard';
import { formatArabicDate } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

const StaffManagement: React.FC = () => {
  return (
    <PermissionGuard 
      requiredPermissions={['can_manage_staff']}
      requiredRole="SUPER_ADMIN"
    >
      <StaffManagementContent />
    </PermissionGuard>
  );
};

const StaffManagementContent: React.FC = () => {
  const { user, refreshUserPermissions } = useAuth();
  const [staffMembers, setStaffMembers] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [processing, setProcessing] = useState<number | null>(null);
  const [editingPermissions, setEditingPermissions] = useState<number | null>(null);
  const [pendingPermissions, setPendingPermissions] = useState<{[key: number]: any}>({});

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      setError(false); // Reset error state
      const data = await adminService.getAllStaff();
      setStaffMembers(data);
      console.log('✅ Staff data loaded:', data);
    } catch (error: any) {
      console.error('Failed to load staff:', error);
      setError(true); // Set error state for permission denied
      setStaffMembers([]); // Empty array for any error
      
      // Handle permission denied case
      if (error.response?.status === 403 || error.response?.status === 401) {
        toast.error('ليس لديك صلاحية للوصول إلى قائمة الموظفين');
      } else {
        toast.error('فشل في تحميل بيانات الموظفين');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePermissions = async (staffId: number, permissions: any) => {
    try {
      setProcessing(staffId);
      await adminService.updateStaffPermissions(staffId, permissions);

      // Refresh the staff list FIRST to get updated data
      await loadStaff();

      // THEN close the modal and show success
      setEditingPermissions(null);
      setPendingPermissions({});
      toast.success('تم تحديث الصلاحيات بنجاح');

      // If the current user is the one being updated, refresh their permissions
      if (user && user.id === staffId) {
        console.log('🔄 Current user permissions updated, refreshing...');
        await refreshUserPermissions();
      }

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'فشل في تحديث الصلاحيات';
      toast.error(errorMessage);
    } finally {
      setProcessing(null);
    }
  };

  const startEditingPermissions = (staffMember: Staff) => {
    setEditingPermissions(staffMember.id);
    setPendingPermissions({
      [staffMember.id]: { ...staffMember.permissions }
    });
  };

  const handlePermissionChange = (staffId: number, permissionKey: string, checked: boolean) => {
    setPendingPermissions(prev => ({
      ...prev,
      [staffId]: {
        ...prev[staffId],
        [permissionKey]: checked
      }
    }));
  };

  const savePermissionChanges = async (staffId: number) => {
    const updatedPermissions = pendingPermissions[staffId];
    if (updatedPermissions) {
      await handleUpdatePermissions(staffId, updatedPermissions);
    }
  };

  const cancelPermissionChanges = () => {
    setEditingPermissions(null);
    setPendingPermissions({});
  };

  const handleDeactivateStaff = async (staffId: number) => {
    if (!confirm('هل أنت متأكد من إلغاء تفعيل هذا الموظف؟')) {
      return;
    }

    try {
      setProcessing(staffId);
      await adminService.deactivateStaff(staffId);
      toast.success('تم إلغاء تفعيل الموظف بنجاح');
      loadStaff();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'فشل في إلغاء تفعيل الموظف';
      toast.error(errorMessage);
    } finally {
      setProcessing(null);
    }
  };

  const handleActivateStaff = async (staffId: number) => {
    try {
      setProcessing(staffId);
      await adminService.activateStaff(staffId);
      toast.success('تم تفعيل الموظف بنجاح');
      loadStaff();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'فشل في تفعيل الموظف';
      toast.error(errorMessage);
    } finally {
      setProcessing(null);
    }
  };

  const handleRoleChange = async (staffId: number, newRole: 'STAFF' | 'SUPER_ADMIN') => {
    try {
      setProcessing(staffId);
      await adminService.updateStaffRole(staffId, newRole);
      toast.success('تم تحديث الدور بنجاح');
      loadStaff();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'فشل في تحديث الدور';
      toast.error(errorMessage);
    } finally {
      setProcessing(null);
    }
  };

  const handleDeleteStaff = async (staffId: number) => {
    if (confirm('هل أنت متأكد من حذف هذا الموظف نهائياً؟ لا يمكن التراجع عن هذا الإجراء.')) {
      try {
        setProcessing(staffId);
        await adminService.deleteStaff(staffId);
        toast.success('تم حذف الموظف نهائياً');
        loadStaff(); // Reload data from server
      } catch (error) {
        toast.error('فشل في حذف الموظف');
        console.error(error);
      } finally {
        setProcessing(null);
      }
    }
  };

  const permissions = [
    { key: 'can_view_calendar', label: 'عرض التقويم' },
    { key: 'can_process_payment', label: 'معالجة المدفوعات' },
    { key: 'can_manage_appointments', label: 'إدارة المواعيد' },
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
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إدارة الموظفين</h1>
            <p className="text-gray-600 mt-1">إدارة حسابات الموظفين وصلاحياتهم</p>
          </div>
          <Link
            to="/dashboard/staff/register"
            className="btn-primary flex items-center"
          >
            <UserPlus className="w-5 h-5 ml-2" />
            إضافة موظف جديد
          </Link>
        </div>
      </div>

      {/* Staff List */}
      {!loading && staffMembers.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد بيانات</h3>
          <p className="text-gray-500 mb-4">
            {error 
              ? 'لا يمكن عرض بيانات الموظفين' 
              : 'لم يتم إضافة أي موظفين بعد'
            }
          </p>
          {!error && (
            <Link
              to="/dashboard/staff/register"
              className="btn-primary inline-flex items-center"
            >
              <UserPlus className="w-5 h-5 ml-2" />
              إضافة موظف جديد
            </Link>
          )}
        </div>
      ) : staffMembers.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {staffMembers.map((staffMember) => (
            <div key={staffMember.id} className="bg-white rounded-lg shadow-md p-6">
              {/* Staff Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <div className="bg-primary-100 p-3 rounded-full ml-4">
                    <Users className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {staffMember.first_name} {staffMember.last_name}
                    </h3>
                    <select
                      value={staffMember.role}
                      onChange={(e) => handleRoleChange(staffMember.id, e.target.value as 'STAFF' | 'SUPER_ADMIN')}
                      disabled={processing === staffMember.id}
                      className="text-sm border rounded px-2 py-1 mt-1"
                    >
                      <option value="STAFF">موظف</option>
                      <option value="SUPER_ADMIN">مدير</option>
                    </select>
                    <div className="flex items-center mt-1">
                      {staffMember.is_active ? (
                        <Check className="w-4 h-4 text-green-600 ml-1" />
                      ) : (
                        <XIcon className="w-4 h-4 text-red-600 ml-1" />
                      )}
                      <span className={`text-sm ${staffMember.is_active ? 'text-green-600' : 'text-red-600'}`}>
                        {staffMember.is_active ? 'نشط' : 'غير نشط'}
                      </span>
                      <button
                        onClick={() => staffMember.is_active ? handleDeactivateStaff(staffMember.id) : handleActivateStaff(staffMember.id)}
                        disabled={processing === staffMember.id}
                        className="mr-2 text-xs px-2 py-1 rounded hover:bg-gray-100"
                      >
                        {staffMember.is_active ? 'إلغاء التفعيل' : 'تفعيل'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="w-4 h-4 ml-2" />
                  {staffMember.email}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="w-4 h-4 ml-2" />
                  تم الإنشاء: {new Date(staffMember.created_at).toLocaleDateString('en-US')}
                </div>
              </div>

              {/* Permissions */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                  <Shield className="w-4 h-4 ml-2" />
                  الصلاحيات
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {permissions.map((permission) => {
                    const pendingValue = pendingPermissions[staffMember.id]?.[permission.key];
                    const currentValue = staffMember.permissions[permission.key];
                    const finalValue = pendingValue !== undefined ? pendingValue : (currentValue || false);
                    
                    return (
                      <label key={permission.key} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={finalValue}
                          onChange={(e) => handlePermissionChange(staffMember.id, permission.key, e.target.checked)}
                          disabled={processing === staffMember.id}
                          className="ml-3 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm text-gray-700">{permission.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2">
                <button
                  onClick={() => startEditingPermissions(staffMember)}
                  className="btn-secondary text-sm flex-1 flex items-center justify-center"
                >
                  <Edit className="w-4 h-4 ml-2" />
                  تعديل الصلاحيات
                </button>

                <button
                  onClick={() => handleDeleteStaff(staffMember.id)}
                  disabled={processing === staffMember.id}
                  className="btn-danger text-sm px-3 flex items-center justify-center"
                >
                  {processing === staffMember.id ? (
                    <LoadingSpinner size="small" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Permission Editor */}
              {editingPermissions === staffMember.id && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <h5 className="font-medium text-gray-900 mb-3">تعديل الصلاحيات</h5>
                  <div className="space-y-3">
                    {permissions.map((permission) => {
                      const pendingValue = pendingPermissions[staffMember.id]?.[permission.key];
                      const currentValue = staffMember.permissions[permission.key];
                      const finalValue = pendingValue !== undefined ? pendingValue : (currentValue || false);
                      
                      return (
                        <label key={permission.key} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={finalValue}
                            onChange={(e) => handlePermissionChange(staffMember.id, permission.key, e.target.checked)}
                            disabled={processing === staffMember.id}
                            className="ml-3 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                          />
                          <span className="text-sm text-gray-700">{permission.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex justify-end space-x-2 mt-4">
                    <button
                      onClick={() => savePermissionChanges(staffMember.id)}
                      disabled={processing === staffMember.id}
                      className="btn-primary text-sm"
                    >
                      حفظ التغييرات
                    </button>
                    <button
                      onClick={cancelPermissionChanges}
                      className="btn-secondary text-sm"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">لا يوجد موظفين</h3>
          <p className="text-gray-500 mb-4">لم يتم إضافة أي موظفين بعد</p>
          <Link
            to="/dashboard/staff/register"
            className="btn-primary inline-flex items-center"
          >
            <UserPlus className="w-5 h-5 ml-2" />
            إضافة موظف جديد
          </Link>
        </div>
      )}
    </div>
  );
};

export default StaffManagement;
