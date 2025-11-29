import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { UserPlus, Mail, Lock, User, Phone, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { RegisterStaffData } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const StaffRegister: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { registerStaff, loading } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterStaffData & { confirmPassword: string }>();

  const password = watch('password');

  // Define roles for staff registration
  const roles = [
    { value: 'STAFF', label: 'موظف' },
    { value: 'SUPER_ADMIN', label: 'مدير' },
  ];

  // Define default permissions for new staff members
  const defaultPermissions = {
    can_view_calendar: true,
    can_process_payment: false,
    can_manage_appointments: false,
  };

  const onSubmit = async (data: RegisterStaffData & { confirmPassword: string }) => {
    const { confirmPassword, ...registerData } = data;
    const success = await registerStaff(registerData);
    if (success) {
      navigate('/dashboard/staff');
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إضافة موظف جديد</h1>
            <p className="text-gray-600 mt-1">إنشاء حساب موظف جديد مع الصلاحيات المناسبة</p>
          </div>
          <Link
            to="/dashboard/staff"
            className="btn-secondary"
          >
            العودة للقائمة
          </Link>
        </div>
      </div>

      {/* Registration Form */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Personal Information */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">المعلومات الشخصية</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="first_name" className="form-label">
                  الاسم الأول
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    {...register('first_name', {
                      required: 'الاسم الأول مطلوب',
                      minLength: {
                        value: 2,
                        message: 'الاسم الأول يجب أن يكون حرفين على الأقل',
                      },
                    })}
                    type="text"
                    className={`form-input pr-10 ${errors.first_name ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="الاسم الأول"
                  />
                </div>
                {errors.first_name && (
                  <p className="mt-1 text-sm text-red-600">{errors.first_name.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="last_name" className="form-label">
                  اسم العائلة
                </label>
                <input
                  {...register('last_name', {
                    required: 'اسم العائلة مطلوب',
                    minLength: {
                      value: 2,
                      message: 'اسم العائلة يجب أن يكون حرفين على الأقل',
                    },
                  })}
                  type="text"
                  className={`form-input ${errors.last_name ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="اسم العائلة"
                />
                {errors.last_name && (
                  <p className="mt-1 text-sm text-red-600">{errors.last_name.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label htmlFor="email" className="form-label">
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    {...register('email', {
                      required: 'البريد الإلكتروني مطلوب',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'البريد الإلكتروني غير صحيح',
                      },
                    })}
                    type="email"
                    className={`form-input pr-10 ${errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="البريد الإلكتروني"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="form-label">
                  رقم الهاتف
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    {...register('phone', {
                      required: 'رقم الهاتف مطلوب',
                      pattern: {
                        value: /^(\+966|0)?[5]\d{8}$/,
                        message: 'رقم الهاتف غير صحيح (يجب أن يبدأ بـ 5)',
                      },
                    })}
                    type="tel"
                    className={`form-input pr-10 ${errors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="05xxxxxxxx"
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Role Selection */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">نوع الموظف</h3>
            <div>
              <label htmlFor="role" className="form-label">
                دور الموظف
              </label>
              <select
                {...register('role', {
                  required: 'نوع الموظف مطلوب',
                })}
                className={`form-input ${errors.role ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
              >
                <option value="">اختر نوع الموظف</option>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
              {errors.role && (
                <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>
              )}
            </div>
          </div>

          {/* Password Fields */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">كلمة المرور</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="password" className="form-label">
                  كلمة المرور
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    {...register('password', {
                      required: 'كلمة المرور مطلوبة',
                      minLength: {
                        value: 6,
                        message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
                      },
                    })}
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input pr-10 pl-10 ${errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="كلمة المرور"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 left-0 pl-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <Lock className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <Lock className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="form-label">
                  تأكيد كلمة المرور
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    {...register('confirmPassword', {
                      required: 'تأكيد كلمة المرور مطلوب',
                      validate: (value) =>
                        value === password || 'كلمتا المرور غير متطابقتين',
                    })}
                    type={showConfirmPassword ? 'text' : 'password'}
                    className={`form-input pr-10 pl-10 ${errors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                    placeholder="تأكيد كلمة المرور"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 left-0 pl-3 flex items-center"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <Lock className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <Lock className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Permissions */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <Shield className="w-5 h-5 ml-2" />
              الصلاحيات
            </h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-4">
                اختر الصلاحيات المناسبة لهذا الموظف
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'can_view_calendar', label: 'عرض التقويم' },
                  { key: 'can_process_payment', label: 'معالجة المدفوعات' },
                  { key: 'can_manage_appointments', label: 'إدارة المواعيد' },
                ].map((permission) => (
                  <label key={permission.key} className="flex items-center">
                    <input
                      {...register(`permissions.${permission.key}`)}
                      type="checkbox"
                      defaultChecked={defaultPermissions[permission.key as keyof typeof defaultPermissions]}
                      className="ml-3 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-700">{permission.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Link
              to="/dashboard/staff"
              className="btn-secondary"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="btn-primary flex items-center"
            >
              {isSubmitting || loading ? (
                <LoadingSpinner size="small" className="ml-2" />
              ) : (
                <UserPlus className="w-5 h-5 ml-2" />
              )}
              إضافة الموظف
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StaffRegister;
