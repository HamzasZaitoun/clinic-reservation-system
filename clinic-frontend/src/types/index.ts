export interface User {
  id: number;
  email: string;
  full_name?: string; // Backend uses full_name
  first_name?: string; // Frontend uses first_name/last_name
  last_name?: string;
  role: 'STUDENT' | 'STAFF' | 'SUPER_ADMIN';
  permissions: UserPermissions;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPermissions {
  can_view_calendar: boolean;
  can_process_payment: boolean;
  can_manage_appointments: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterStudentData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  student_id: string;
  phone: string;
}

export interface RegisterStaffData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: string;
  permissions: UserPermissions;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
}

export interface Appointment {
  id: number;
  student_id: number;
  doctor_id: number;
  time_slot: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  notes?: string;
  payment_status: 'PENDING' | 'PAID' | 'CANCELLED' | 'UNPAID';
  payment_method?: 'CASH' | 'VISA';
  payment_amount?: number;
  amount?: number; // Backward compatibility
  created_at: string;
  updated_at: string;
  student?: {
    first_name?: string;
    last_name?: string;
    full_name?: string; // Backend may return full_name instead
    email: string;
  };
  doctor?: {
    id: number;
    name: string;
    specialization?: string;
  };
}

export interface Doctor {
  id: number;
  name: string;
  assigned_room_id?: number;
  is_active: boolean;  // Changed from is_available to match backend
  created_at: string;
  updated_at?: string;
  assigned_room?: {
    id: number;
    name: string;
  };
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface CalendarEvent {
  id: number;
  time_slot: string;
  student_name: string;
  doctor_name: string;
  status: string;
  payment_status: string;
}

export interface Staff {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  permissions: UserPermissions;
  is_active: boolean;
  created_at: string;
}

export interface ClinicStats {
  total_appointments: number;
  pending_appointments: number;
  completed_appointments: number;
  total_revenue: number;
  today_appointments: number;
  active_staff: number;
}
