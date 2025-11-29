// Production admin service - API only
import api, { handleApiResponse } from '../utils/api';
import { User, Appointment, Doctor } from '../types';

// Never fallback to mock data for admin operations
// If API fails due to permissions, return empty data instead

export const adminService = {
  // Get all staff members
  async getAllStaff(): Promise<any[]> {
    try {
      console.log('🔄 Getting all staff from API...');
      const response = await api.get('/admin/staff');

      // Handle response based on backend format
      if (response.data && typeof response.data === 'object' && 'success' in response.data) {
        // ResponseModel format
        if (response.data.success) {
          const staffMembers = response.data.data?.staff_members || response.data.data || [];
          console.log('✅ Real API get all staff successful', staffMembers);

          // Transform nested structure to flat Staff objects
          const transformedStaff = Array.isArray(staffMembers) ? staffMembers.map((item: any) => {
            // Backend returns { user: {...}, permissions: {...} }
            const user = item.user || item;
            const permissions = item.permissions || user.staff_permission || {
              can_view_calendar: false,
              can_process_payment: false,
              can_manage_appointments: false,
            };

            // Extract first and last name from full_name
            const nameParts = user.full_name ? user.full_name.split(' ') : ['', ''];

            return {
              id: user.id,
              email: user.email,
              first_name: user.first_name || nameParts[0] || '',
              last_name: user.last_name || nameParts.slice(1).join(' ') || '',
              role: user.role,
              is_active: user.is_active !== false,
              created_at: user.created_at,
              permissions: {
                can_view_calendar: permissions.can_view_calendar || false,
                can_process_payment: permissions.can_process_payment || false,
                can_manage_appointments: permissions.can_manage_appointments || false,
              }
            };
          }) : [];
          
          console.log('✅ Transformed staff data:', transformedStaff);
          return transformedStaff;
        } else {
          // API returned success: false - permission denied or other error
          console.log('❌ API returned error:', response.data.message);
          throw new Error(response.data.message || 'Permission denied');
        }
      }
      
      // Direct response format - should not happen with our backend, but handle gracefully
      const staffMembers = response.data?.data?.staff_members || response.data?.staff_members || response.data || [];
      if (Array.isArray(staffMembers)) {
        return staffMembers;
      } else {
        throw new Error('Invalid response format');
      }
      
    } catch (error: any) {
      console.log('❌ Real API failed for get all staff');
      console.error('API Error:', error.message);
      
      // Don't fallback to mock data - return empty array for permission denied
      if (error.response?.status === 403 || error.response?.status === 401) {
        console.log('🚫 Permission denied - returning empty staff list');
        return [];
      }
      
      // For other errors, also return empty array to avoid showing mock data
      console.log('⚠️ API error - returning empty staff list instead of mock data');
      return [];
    }
  },

  // Update staff permissions
  async updateStaffPermissions(
    staffId: number,
    permissions: any // UserPermissions type was removed, so using 'any' for now
  ): Promise<any> { // Staff type was removed, so using 'any' for now
    try {
      console.log('🔄 Updating staff permissions...', { staffId, permissions });
      
      // Debug: Check if the specific permission exists
      if ('can_manage_appointments' in permissions) {
        console.log('🔧 Found can_manage_appointments in permissions:', permissions.can_manage_appointments);
      } else {
        console.log('⚠️ can_manage_appointments NOT found in permissions object');
      }
      
      const response = await api.patch(`/admin/staff/${staffId}/permissions`, permissions);
      
      // Debug: Check the response
      console.log('📥 Permission update response:', response.data);
      
      if (response.data && typeof response.data === 'object' && 'success' in response.data) {
        if (response.data.success) {
          const result = response.data.data || response.data;
          console.log('✅ Real API update staff permissions successful');
          console.log('🔄 Updated permissions data:', result);
          return result;
        } else {
          throw new Error(response.data.message || 'فشل في تحديث الصلاحيات');
        }
      }
      
      console.log('✅ Real API update staff permissions successful (Direct)');
      return response.data;
      
    } catch (error: any) {
      console.error('❌ Update staff permissions failed:', error);
      
      // Handle specific API errors
      if (error.response?.status === 403) {
        throw new Error('ليس لديك صلاحية لتحديث صلاحيات الموظفين');
      } else if (error.response?.status === 401) {
        throw new Error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('فشل في تحديث الصلاحيات - خطأ غير معروف');
      }
    }
  },

  // Deactivate staff member
  async deactivateStaff(staffId: number): Promise<any> { // Staff type was removed, so using 'any' for now
    try {
      console.log('🔄 Trying real API deactivate staff...');
      const response = await api.delete(`/admin/staff/${staffId}`);
      const result = handleApiResponse(response);
      console.log('✅ Real API deactivate staff successful');
      return result;
    } catch (error: any) {
      console.error('❌ Deactivate staff failed:', error);
      
      // Handle specific API errors
      if (error.response?.status === 403) {
        throw new Error('ليس لديك صلاحية لإلغاء تفعيل الموظف');
      } else if (error.response?.status === 401) {
        throw new Error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('فشل في إلغاء تفعيل الموظف');
      }
    }
  },

  // Activate staff member
  async activateStaff(staffId: number): Promise<any> { // Staff type was removed, so using 'any' for now
    try {
      console.log('🔄 Trying real API activate staff...');
      const response = await api.post(`/admin/staff/${staffId}/activate`);
      const result = handleApiResponse(response);
      console.log('✅ Real API activate staff successful');
      return result;
    } catch (error: any) {
      console.error('❌ Activate staff failed:', error);
      
      // Handle specific API errors
      if (error.response?.status === 403) {
        throw new Error('ليس لديك صلاحية لتفعيل الموظف');
      } else if (error.response?.status === 401) {
        throw new Error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('فشل في تفعيل الموظف');
      }
    }
  },

  // Update staff role
  async updateStaffRole(staffId: number, role: 'STAFF' | 'SUPER_ADMIN'): Promise<any> { // Staff type was removed, so using 'any' for now
    try {
      console.log('🔄 Trying real API update staff role...');
      const response = await api.patch(`/admin/staff/${staffId}/role`, { role });
      const result = handleApiResponse(response);
      console.log('✅ Real API update staff role successful');
      return result;
    } catch (error: any) {
      console.error('❌ Update staff role failed:', error);
      
      // Handle specific API errors
      if (error.response?.status === 403) {
        throw new Error('ليس لديك صلاحية لتغيير دور الموظف');
      } else if (error.response?.status === 401) {
        throw new Error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('فشل في تحديث دور الموظف');
      }
    }
  },

  // Delete staff member permanently
  async deleteStaff(staffId: number): Promise<void> {
    try {
      console.log('🔄 Trying real API delete staff...');
      const response = await api.delete(`/admin/staff/${staffId}/permanent`);
      const result = handleApiResponse(response);
      console.log('✅ Real API delete staff successful');
      return result;
    } catch (error: any) {
      console.error('❌ Delete staff failed:', error);
      
      // Handle specific API errors
      if (error.response?.status === 403) {
        throw new Error('ليس لديك صلاحية لحذف الموظف');
      } else if (error.response?.status === 401) {
        throw new Error('انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول');
      } else if (error.message) {
        throw new Error(error.message);
      } else {
        throw new Error('فشل في حذف الموظف');
      }
    }
  },

  // Get doctors for admin dashboard
  async getDoctors(): Promise<any[]> {
    try {
      console.log('🔄 Getting doctors from API...');
      const response = await api.get('/resources/doctors?include_inactive=true');
      const result = handleApiResponse(response);
      console.log('✅ Real API get doctors successful', result);
      return Array.isArray(result.doctors) ? result.doctors : [];
    } catch (error: any) {
      console.log('❌ Real API failed for get doctors');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get clinic statistics for dashboard
  async getClinicStats(): Promise<any> { // ClinicStats type was removed, so using 'any' for now
    try {
      console.log('🔄 Getting clinic statistics from API...');
      const response = await api.get('/reports/stats');

      if (response.data && typeof response.data === 'object' && 'success' in response.data) {
        // ResponseModel format
        if (response.data.success) {
          const result = response.data.data || response.data;
          console.log('📥 Raw API response:', result);
          
          // The backend returns: { statistics: {...} }
          const stats = result.statistics || result;
          console.log('📊 Extracted stats:', stats);
          
          // Return stats with fallbacks for missing values
          return {
            total_appointments: stats.total_appointments || 0,
            pending_appointments: stats.pending_appointments || 0,
            completed_appointments: stats.completed_appointments || 0,
            total_revenue: stats.total_revenue || 0,
            today_appointments: stats.today_appointments || 0,
            active_staff: stats.active_staff || 0
          };
        } else {
          console.log('❌ API returned error:', response.data.message);
          throw new Error(response.data.message || 'Failed to get clinic statistics');
        }
      }

      // Handle direct response format
      const result = response.data?.statistics || response.data || {};
      console.log('✅ Real API get clinic stats successful (Direct)', result);
      
      return {
        total_appointments: result.total_appointments || 0,
        pending_appointments: result.pending_appointments || 0,
        completed_appointments: result.completed_appointments || 0,
        total_revenue: result.total_revenue || 0,
        today_appointments: result.today_appointments || 0,
        active_staff: result.active_staff || 0
      };

    } catch (error: any) {
      console.log('❌ Real API failed for get clinic stats');
      console.error('API Error:', error.message);
      
      // Log the actual response for debugging
      console.log('🔍 Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      // Return empty stats instead of throwing, so dashboard shows zeros rather than error
      console.log('📊 Returning empty stats due to API failure');
      return {
        total_appointments: 0,
        pending_appointments: 0,
        completed_appointments: 0,
        total_revenue: 0,
        today_appointments: 0,
        active_staff: 0
      };
    }
  },

  // Get appointments report
  async getAppointmentsReport(filters?: {
    start_date?: string;
    end_date?: string;
    doctor_id?: number;
  }) {
    try {
      console.log('🔄 Trying real API get appointments report...');
      const params = new URLSearchParams();
      if (filters?.start_date) params.append('start_date', filters.start_date);
      if (filters?.end_date) params.append('end_date', filters.end_date);
      if (filters?.doctor_id) params.append('doctor_id', filters.doctor_id.toString());

      const response = await api.get(`/reports/appointments?${params.toString()}`);
      const result = handleApiResponse(response);
      console.log('✅ Real API get appointments report successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for get appointments report');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get revenue report
  async getRevenueReport(filters?: {
    start_date?: string;
    end_date?: string;
  }) {
    try {
      console.log('🔄 Trying real API get revenue report...');
      const params = new URLSearchParams();
      if (filters?.start_date) params.append('start_date', filters.start_date);
      if (filters?.end_date) params.append('end_date', filters.end_date);

      const response = await api.get(`/reports/revenue?${params.toString()}`);
      const result = handleApiResponse(response);
      console.log('✅ Real API get revenue report successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for get revenue report');
      console.error('API Error:', error.message);
      throw error;
    }
  },
};
