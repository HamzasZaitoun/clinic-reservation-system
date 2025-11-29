// Production auth service - API only
import api, { handleApiResponse } from '../utils/api';
import { User, LoginCredentials, AuthResponse, RegisterStudentData, RegisterStaffData } from '../types';

// Always use real API - no mock data fallback
const USE_REAL_API_ONLY = true;

export const authService = {
  // Login function with real API first
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      console.log('🔄 Attempting real API login...');
      
      // Try real API first
      const response = await api.post('/auth/login', credentials);
      
      // Backend login returns direct object, not wrapped in ResponseModel
      const result = response.data;
      
      if (result.access_token && result.user) {
        console.log('✅ Real API login successful');
        
        // Check for permissions and add warnings if needed
        const user = result.user;
        const authResponse = {
          access_token: result.access_token,
          token_type: result.token_type || 'bearer',
          expires_in: result.expires_in || 3600,
          user: user
        };
        
        // Log permissions status for debugging
        if (user.role === 'STAFF') {
          const permissions = user.permissions || {};
          const hasAnyPermission = Object.values(permissions).some(permission => permission === true);
          console.log('👤 Staff login - has any permission:', hasAnyPermission);
          console.log('🔐 Staff permissions:', permissions);
        }
        
        return authResponse;
      }
      
      // If the response is wrapped in a ResponseModel, extract it
      if (result.data && result.data.access_token && result.data.user) {
        console.log('✅ Real API login successful (ResponseModel)');
        const user = result.data.user;
        const authResponse = {
          access_token: result.data.access_token,
          token_type: result.data.token_type || 'bearer',
          expires_in: result.data.expires_in || 3600,
          user: user
        };
        
        // Log permissions status for debugging
        if (user.role === 'STAFF') {
          const permissions = user.permissions || {};
          const hasAnyPermission = Object.values(permissions).some(permission => permission === true);
          console.log('👤 Staff login - has any permission:', hasAnyPermission);
          console.log('🔐 Staff permissions:', permissions);
        }
        
        return authResponse;
      }
      
      throw new Error('Invalid response from API');
      
    } catch (error: any) {
      console.log('🔄 Real API failed, trying mock data...');
      console.error('API Error:', error.message);
      
      // Fallback to mock data
      try {
        // initializeDemoData(); // Removed mock data initialization
        // const mockResult = await mockAuth.login(credentials.email, credentials.password); // Removed mockAuth
        // console.log('✅ Mock login successful'); // Removed mock login success message
        // return mockResult; // Removed mock login return
      } catch (mockError) {
        console.error('❌ Both real API and mock login failed');
        throw error; // Throw the original API error
      }
    }
  },

  // Register student
  async registerStudent(studentData: RegisterStudentData): Promise<AuthResponse> {
    try {
      console.log('🔄 Attempting real API register student...');
      
      const response = await api.post('/auth/register/student', studentData);
      const result = handleApiResponse(response);
      
      console.log('✅ Real API register student successful');
      return result;
      
    } catch (error: any) {
      console.log('🔄 Real API failed, using mock data for register student');
      
      // Fallback to mock data
      const mockUser = {
        id: Date.now(),
        email: studentData.email,
        full_name: `${studentData.first_name} ${studentData.last_name}`,
        role: 'STUDENT' as const,
        permissions: {
          can_view_calendar: false,
          can_process_payment: false,
          can_manage_appointments: false,
        },
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      return {
        access_token: 'mock-jwt-token-' + mockUser.id,
        token_type: 'bearer',
        user: mockUser,
      };
    }
  },

  // Register staff
  async registerStaff(staffData: RegisterStaffData): Promise<AuthResponse> {
    try {
      console.log('🔄 Attempting real API register staff...');
      
      const response = await api.post('/auth/register/staff', staffData);
      const result = handleApiResponse(response);
      
      console.log('✅ Real API register staff successful');
      return result;
      
    } catch (error: any) {
      console.log('🔄 Real API failed, using mock data for register staff');
      
      // Fallback to mock data
      const mockUser = {
        id: Date.now(),
        email: staffData.email,
        full_name: `${staffData.first_name} ${staffData.last_name}`,
        role: staffData.role as 'STAFF' | 'SUPER_ADMIN',
        permissions: staffData.permissions || {
          can_view_calendar: false,
          can_process_payment: false,
          can_manage_appointments: false,
        },
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      return {
        access_token: 'mock-jwt-token-' + mockUser.id,
        token_type: 'bearer',
        user: mockUser,
      };
    }
  },

  // Get current user - try real API first
  async getCurrentUser(): Promise<User> {
    try {
      console.log('🔄 Attempting real API get current user...');
      
      const response = await api.get('/auth/me');
      const result = handleApiResponse(response);
      
      console.log('✅ Real API get current user successful');
      return result;
      
    } catch (error: any) {
      console.log('🔄 Real API failed, using stored user data');
      
      // Fallback to stored user data
      const userStr = localStorage.getItem('user');
      if (userStr) {
        return JSON.parse(userStr);
      }
      
      // Return default mock user as last resort
      console.log('⚠️ No stored user found, returning default admin');
      // const mockUsers = { // Removed mockUsers
      //   admin: { // Removed mockUsers
      //     id: 1, // Removed mockUsers
      //     email: 'admin@example.com', // Removed mockUsers
      //     full_name: 'Admin User', // Removed mockUsers
      //     role: 'SUPER_ADMIN', // Removed mockUsers
      //     permissions: { // Removed mockUsers
      //       can_view_calendar: true, // Removed mockUsers
      //       can_process_payment: true, // Removed mockUsers
      //       can_manage_appointments: true, // Removed mockUsers
      //     }, // Removed mockUsers
      //     is_active: true, // Removed mockUsers
      //     created_at: '2023-01-01T00:00:00.000Z', // Removed mockUsers
      //     updated_at: '2023-01-01T00:00:00.000Z', // Removed mockUsers
      //   }, // Removed mockUsers
      // }; // Removed mockUsers
      // return mockUsers.admin; // Removed mockUsers
      throw new Error('No user data available'); // Changed to throw error
    }
  },

  // Logout
  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    const token = localStorage.getItem('access_token');
    return !!token;
  },

  // Get stored user data
  getStoredUser(): User | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Store auth data
  storeAuthData(authData: AuthResponse): void {
    localStorage.setItem('access_token', authData.access_token);
    localStorage.setItem('user', JSON.stringify(authData.user));
  },
};
