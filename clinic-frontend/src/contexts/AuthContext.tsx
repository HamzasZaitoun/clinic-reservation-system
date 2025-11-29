import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, LoginCredentials, RegisterStudentData, RegisterStaffData } from '../types';
import { authService } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<boolean>;
  registerStudent: (data: RegisterStudentData) => Promise<boolean>;
  registerStaff: (data: RegisterStaffData) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  hasPermission: (permission: keyof User['permissions']) => boolean;
  isRole: (role: User['role']) => boolean;
  refreshUserPermissions: () => Promise<void>;  // Add this
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Initialize auth state on mount - using localStorage only for demo
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Try to get stored user data
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('access_token');
        
        if (storedUser && token) {
          try {
            const userData = JSON.parse(storedUser);
            console.log('✅ Found stored user:', userData.email);
            
            // Always clear cache for any user to ensure fresh permissions
            console.log('🧹 Clearing user cache to ensure fresh permissions...');
            clearUserCache();
            console.log('ℹ️ Please login again to get fresh permissions');
            setLoading(false);
            return;
          } catch (error) {
            console.log('❌ Invalid stored user data, clearing...');
            clearUserCache();
          }
        } else {
          console.log('🔧 No stored auth data found');
        }
      } catch (error) {
        console.error('❌ Auth initialization error:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginCredentials): Promise<boolean> => {
    try {
      setLoading(true);
      
      const authData = await authService.login(credentials);
      
      // Check if the user is a staff member with no permissions
      const user = authData.user;
      const hasAnyPermission = user?.permissions ? 
        Object.values(user.permissions).some(permission => permission === true) : 
        false;
      
      if (user?.role === 'STAFF' && !hasAnyPermission) {
        // Store auth data but show warning
        authService.storeAuthData(authData);
        setUser(user);
        toast.error('تم تسجيل الدخول بنجاح، لكن ليس لديك أي صلاحيات. يرجى التواصل مع المدير.');
        return true; // Still allow login but warn user
      }
      
      setUser(user);
      authService.storeAuthData(authData);
      
      // Refresh permissions to ensure we have the latest data
      await refreshUserPermissions();
      
      toast.success('تم تسجيل الدخول بنجاح');
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'فشل في تسجيل الدخول';
      toast.error(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const registerStudent = async (data: RegisterStudentData): Promise<boolean> => {
    try {
      setLoading(true);
      
      const authData = await authService.registerStudent(data);
      setUser(authData.user);
      authService.storeAuthData(authData);
      toast.success('تم إنشاء الحساب بنجاح');
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'فشل في إنشاء الحساب';
      toast.error(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const registerStaff = async (data: RegisterStaffData): Promise<boolean> => {
    try {
      setLoading(true);
      
      const authData = await authService.registerStaff(data);
      setUser(authData.user);
      authService.storeAuthData(authData);
      toast.success('تم إنشاء حساب الموظف بنجاح');
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'فشل في إنشاء حساب الموظف';
      toast.error(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('تم تسجيل الخروج بنجاح');
    navigate('/login');
  };

  const hasPermission = (permission: keyof User['permissions']): boolean => {
    return user?.permissions?.[permission] || false;
  };

  // Refresh user permissions from API
  const refreshUserPermissions = async () => {
    if (!user) return;
    
    try {
      console.log('🔄 Refreshing user permissions from API...');
      const updatedUser = await authService.getCurrentUser();
      
      if (updatedUser) {
        console.log('✅ Permissions refreshed:', updatedUser.permissions);
        
        // Check if permissions have changed
        const hasChanges = JSON.stringify(user.permissions) !== JSON.stringify(updatedUser.permissions);
        
        if (hasChanges) {
          console.log('🔄 Permissions changed, updating user data...');
          
          // Update user state with fresh permissions
          setUser(updatedUser);
          
          // Update localStorage with fresh user data
          localStorage.setItem('user', JSON.stringify(updatedUser));
          
          console.log('✅ User data updated with fresh permissions');
          return updatedUser;
        } else {
          console.log('ℹ️ Permissions are already up to date');
          return user;
        }
      }
    } catch (error) {
      console.error('❌ Failed to refresh permissions:', error);
    }
  };

  // Clear cached user data and force fresh login
  const clearUserCache = () => {
    console.log('🧹 Clearing user cache...');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setUser(null);
    console.log('✅ User cache cleared');
  };

  // Force fresh permissions by clearing cache and refreshing
  const forceRefreshPermissions = async () => {
    console.log('🔄 Force refreshing permissions...');
    
    // Clear cache
    clearUserCache();
    
    // Force re-login to get fresh permissions
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (storedUser && token) {
      try {
        const userData = JSON.parse(storedUser);
        console.log('🔄 Re-authenticating user...');
        
        // Try to login again to get fresh permissions
        const credentials = { email: userData.email, password: 'admin123' }; // Assuming default password
        const loginResult = await login(credentials);
        
        if (loginResult) {
          console.log('✅ Re-authentication successful with fresh permissions');
        } else {
          console.log('❌ Re-authentication failed');
        }
      } catch (error) {
        console.error('❌ Re-authentication error:', error);
      }
    }
  };

  const isRole = (role: User['role']): boolean => {
    return user?.role === role;
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    registerStudent,
    registerStaff,
    logout,
    isAuthenticated: !!user,
    hasPermission,
    isRole,
    refreshUserPermissions,  // Add this
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
