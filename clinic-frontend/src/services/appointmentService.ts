import api, { handleApiResponse } from '../utils/api';
import { Appointment, Doctor, TimeSlot, ApiResponse } from '../types';

// Production appointment service - API only
export const appointmentService = {
  // Get doctors (for admin management)
  async getDoctors(): Promise<Doctor[]> {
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

  // Get all available doctors (for booking)
  async getActiveDoctors(): Promise<Doctor[]> {
    try {
      console.log('🔄 Getting active doctors from API...');
      const response = await api.get('/resources/doctors?include_inactive=false');
      const result = handleApiResponse(response);
      console.log('✅ Real API get active doctors successful', result);
      return Array.isArray(result.doctors) ? result.doctors : [];
    } catch (error: any) {
      console.log('❌ Real API failed for get active doctors');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get doctor availability slots for a specific date
  async getDoctorAvailableSlots(doctorId: number, targetDate: string): Promise<any[]> {
    try {
      console.log('🔄 Getting doctor available slots...');
      const response = await api.get(`/appointments/doctors/${doctorId}/slots?target_date=${targetDate}`);
      
      if (response.data && typeof response.data === 'object' && 'success' in response.data) {
        // ResponseModel format
        if (response.data.success) {
          const slots = response.data.data?.slots || [];
          console.log('✅ Real API get doctor slots successful (ResponseModel)', slots);
          return Array.isArray(slots) ? slots : [];
        } else {
          throw new Error(response.data.message || 'Failed to get doctor slots');
        }
      }

      // Direct response format
      const slots = response.data?.slots || [];
      console.log('✅ Real API get doctor slots successful (Direct)', slots);
      return Array.isArray(slots) ? slots : [];

    } catch (error: any) {
      console.log('❌ Real API failed for get doctor slots');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get doctor availability slots (for admin management)
  async getDoctorAvailabilitySlots(doctorId: number): Promise<any[]> {
    try {
      console.log('🔄 Getting doctor availability slots...');
      const response = await api.get(`/resources/doctors/${doctorId}/availability-slots`);

      if (response.data && typeof response.data === 'object' && 'success' in response.data) {
        if (response.data.success) {
          const slots = response.data.data?.availability_slots || [];
          console.log('✅ Real API get doctor availability slots successful', slots);
          return Array.isArray(slots) ? slots : [];
        } else {
          throw new Error(response.data.message || 'Failed to get availability slots');
        }
      }

      throw new Error('Invalid response format');

    } catch (error: any) {
      console.log('❌ Real API failed for get doctor availability slots');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Create availability slot (for admin)
  async createAvailabilitySlot(doctorId: number, slotData: { date: string; time_slot: string }): Promise<any> {
    try {
      console.log('🔄 Creating availability slot...');
      const response = await api.post(`/resources/doctors/${doctorId}/availability-slots`, slotData);
      const result = handleApiResponse(response);
      console.log('✅ Real API create availability slot successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for create availability slot');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Book appointment
  async bookAppointment(bookingData: {
    doctor_id: number;
    time_slot: string;
    notes?: string;
  }): Promise<any> {
    try {
      console.log('🔄 Booking appointment...');
      const response = await api.post('/appointments/book', bookingData);
      const result = handleApiResponse(response);
      console.log('✅ Real API book appointment successful');
      return {
        success: true,
        message: response.data.message || 'تم حجز الموعد بنجاح',
        appointment: result
      };
    } catch (error: any) {
      console.log('❌ Real API failed for book appointment');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get my appointments (for student)
  async getMyAppointments(): Promise<Appointment[]> {
    try {
      console.log('🔄 Getting my appointments...');
      const response = await api.get('/appointments/my-appointments');
      const result = handleApiResponse(response);
      console.log('✅ Real API get my appointments successful');
      return Array.isArray(result.appointments) ? result.appointments : [];
    } catch (error: any) {
      console.log('❌ Real API failed for get my appointments');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get appointments for calendar
  async getCalendarAppointments(): Promise<Appointment[]> {
    try {
      console.log('🔄 Getting calendar appointments...');
      const response = await api.get('/appointments/calendar');
      const result = handleApiResponse(response);
      console.log('✅ Real API get calendar appointments successful');
      return Array.isArray(result.appointments) ? result.appointments : [];
    } catch (error: any) {
      console.log('❌ Real API failed for get calendar appointments');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Cancel my appointment (for student)
  async cancelMyAppointment(appointmentId: number): Promise<Appointment> {
    try {
      console.log('🔄 Cancelling my appointment...');
      const response = await api.delete(`/appointments/${appointmentId}`);
      const result = handleApiResponse(response);
      console.log('✅ Real API cancel my appointment successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for cancel my appointment');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Cancel appointment (for staff)
  async cancelStaffAppointment(appointmentId: number): Promise<Appointment> {
    try {
      console.log('🔄 Cancelling staff appointment...');
      const response = await api.patch(`/appointments/${appointmentId}/cancel`);
      const result = handleApiResponse(response);
      console.log('✅ Real API cancel staff appointment successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for cancel staff appointment');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Confirm appointment (for staff)
  async confirmAppointment(appointmentId: number): Promise<Appointment> {
    try {
      console.log('🔄 Confirming appointment...');
      const response = await api.patch(`/appointments/${appointmentId}/confirm`);
      const result = handleApiResponse(response);
      console.log('✅ Real API confirm appointment successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for confirm appointment');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Process payment (for staff)
  async processPayment(appointmentId: number, paymentData: any): Promise<Appointment> {
    try {
      console.log('🔄 Processing payment...');
      const response = await api.post(`/appointments/${appointmentId}/pay`, paymentData);
      const result = handleApiResponse(response);
      console.log('✅ Real API process payment successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for process payment');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get appointments by date (for admin dashboard)
  async getAppointmentsByDate(dateString: string): Promise<Appointment[]> {
    try {
      console.log('🔄 Getting appointments by date...');
      
      // Call the calendar endpoint which returns all appointments
      const response = await api.get('/appointments/calendar');
      const result = handleApiResponse(response);
      
      // Filter appointments by the specified date
      const allAppointments = Array.isArray(result.appointments) ? result.appointments : [];
      const targetDate = dateString; // Format: YYYY-MM-DD
      
      const filteredAppointments = allAppointments.filter((appointment: any) => {
        if (!appointment.time_slot) return false;
        const appointmentDate = new Date(appointment.time_slot).toISOString().split('T')[0];
        return appointmentDate === targetDate;
      });
      
      // Ensure each appointment has doctor data
      const enrichedAppointments = filteredAppointments.map((appointment: any) => {
        // Ensure doctor data exists with fallbacks
        if (!appointment.doctor && appointment.doctor_id) {
          appointment.doctor = {
            id: appointment.doctor_id,
            name: `Doctor ${appointment.doctor_id}`, // Fallback name
            is_active: true
          };
        } else if (!appointment.doctor) {
          appointment.doctor = {
            id: 0,
            name: 'غير محدد',
            is_active: false
          };
        }
        
        // Ensure student data exists with fallbacks
        if (!appointment.student && appointment.student_id) {
          appointment.student = {
            id: appointment.student_id,
            full_name: `Student ${appointment.student_id}`, // Fallback name
            email: ''
          };
        } else if (!appointment.student) {
          appointment.student = {
            id: 0,
            full_name: 'غير محدد',
            email: ''
          };
        }
        
        return appointment;
      });
      
      console.log('✅ Real API get appointments by date successful');
      return enrichedAppointments;
    } catch (error: any) {
      console.log('❌ Real API failed for get appointments by date');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get recent appointments (for admin dashboard)
  async getRecentAppointments(limit: number = 5): Promise<Appointment[]> {
    try {
      console.log('🔄 Getting recent appointments...');
      const response = await api.get('/appointments/calendar');
      const result = handleApiResponse(response);
      
      const allAppointments = Array.isArray(result.appointments) ? result.appointments : [];
      
      // Sort by time_slot descending (most recent first) and limit
      const sortedAppointments = allAppointments
        .sort((a: any, b: any) => new Date(b.time_slot).getTime() - new Date(a.time_slot).getTime())
        .slice(0, limit);
      
      // Enrich with doctor and student data
      const enrichedAppointments = sortedAppointments.map((appointment: any) => {
        // Ensure doctor data exists with fallbacks
        if (!appointment.doctor && appointment.doctor_id) {
          appointment.doctor = {
            id: appointment.doctor_id,
            name: `Doctor ${appointment.doctor_id}`,
            is_active: true
          };
        } else if (!appointment.doctor) {
          appointment.doctor = {
            id: 0,
            name: 'غير محدد',
            is_active: false
          };
        }
        
        // Ensure student data exists with fallbacks
        if (!appointment.student && appointment.student_id) {
          appointment.student = {
            id: appointment.student_id,
            full_name: `Student ${appointment.student_id}`,
            email: ''
          };
        } else if (!appointment.student) {
          appointment.student = {
            id: 0,
            full_name: 'غير محدد',
            email: ''
          };
        }
        
        return appointment;
      });
      
      console.log('✅ Real API get recent appointments successful');
      return enrichedAppointments;
    } catch (error: any) {
      console.log('❌ Real API failed for get recent appointments');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get appointments by status (for admin dashboard)
  async getAppointmentsByStatus(status: string): Promise<Appointment[]> {
    try {
      console.log('🔄 Getting appointments by status...');
      const response = await api.get('/appointments/calendar');
      const result = handleApiResponse(response);
      
      const allAppointments = Array.isArray(result.appointments) ? result.appointments : [];
      
      // Filter by status
      const filteredAppointments = allAppointments.filter((appointment: any) => 
        appointment.status === status
      );
      
      // Enrich with doctor and student data
      const enrichedAppointments = filteredAppointments.map((appointment: any) => {
        // Ensure doctor data exists with fallbacks
        if (!appointment.doctor && appointment.doctor_id) {
          appointment.doctor = {
            id: appointment.doctor_id,
            name: `Doctor ${appointment.doctor_id}`,
            is_active: true
          };
        } else if (!appointment.doctor) {
          appointment.doctor = {
            id: 0,
            name: 'غير محدد',
            is_active: false
          };
        }
        
        // Ensure student data exists with fallbacks
        if (!appointment.student && appointment.student_id) {
          appointment.student = {
            id: appointment.student_id,
            full_name: `Student ${appointment.student_id}`,
            email: ''
          };
        } else if (!appointment.student) {
          appointment.student = {
            id: 0,
            full_name: 'غير محدد',
            email: ''
          };
        }
        
        return appointment;
      });
      
      console.log('✅ Real API get appointments by status successful');
      return enrichedAppointments;
    } catch (error: any) {
      console.log('❌ Real API failed for get appointments by status');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Delete availability slot (for admin)
  async deleteAvailabilitySlot(slotId: number): Promise<void> {
    try {
      console.log('🔄 Deleting availability slot...');
      const response = await api.delete(`/resources/availability-slots/${slotId}`);
      console.log('✅ Real API delete availability slot successful');
    } catch (error: any) {
      console.log('❌ Real API failed for delete availability slot');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Deactivate doctor (for admin)
  async deactivateDoctor(doctorId: number): Promise<Doctor> {
    try {
      console.log('🔄 Deactivating doctor...');
      const response = await api.patch(`/resources/doctors/${doctorId}/deactivate`);
      const result = handleApiResponse(response);
      console.log('✅ Real API deactivate doctor successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for deactivate doctor');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Activate doctor (for admin)
  async activateDoctor(doctorId: number): Promise<Doctor> {
    try {
      console.log('🔄 Activating doctor...');
      const response = await api.patch(`/resources/doctors/${doctorId}/activate`);
      const result = handleApiResponse(response);
      console.log('✅ Real API activate doctor successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for activate doctor');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Get calendar events (for admin dashboard)
  async getCalendarEvents(): Promise<any[]> {
    try {
      console.log('🔄 Getting calendar events...');
      const response = await api.get('/appointments/calendar');
      const result = handleApiResponse(response);
      console.log('✅ Real API get calendar events successful');
      return Array.isArray(result.appointments) ? result.appointments : [];
    } catch (error: any) {
      console.log('❌ Real API failed for get calendar events');
      console.error('API Error:', error.message);
      return [];
    }
  },

  // Get doctor slots (alias for compatibility)
  async getDoctorSlots(doctorId: number, targetDate: string): Promise<any[]> {
    return this.getDoctorAvailableSlots(doctorId, targetDate);
  },

  // Cancel appointment (alias for compatibility)
  async cancelAppointment(appointmentId: number): Promise<any> {
    return this.cancelMyAppointment(appointmentId);
  },

  // Update doctor (for admin management)
  async updateDoctor(doctorId: number, doctorData: any): Promise<any> {
    try {
      console.log('🔄 Updating doctor...');
      const response = await api.patch(`/resources/doctors/${doctorId}`, doctorData);
      const result = handleApiResponse(response);
      console.log('✅ Real API update doctor successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for update doctor');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Add doctor (for admin management)
  async addDoctor(doctorData: any): Promise<any> {
    try {
      console.log('🔄 Adding doctor...');
      const response = await api.post('/resources/doctors', doctorData);
      const result = handleApiResponse(response);
      console.log('✅ Real API add doctor successful');
      return result;
    } catch (error: any) {
      console.log('❌ Real API failed for add doctor');
      console.error('API Error:', error.message);
      throw error;
    }
  },

  // Delete doctor (for admin management)
  async deleteDoctor(doctorId: number): Promise<void> {
    try {
      console.log('🔄 Deleting doctor...');
      await api.delete(`/resources/doctors/${doctorId}`);
      console.log('✅ Real API delete doctor successful');
    } catch (error: any) {
      console.log('❌ Real API failed for delete doctor');
      console.error('API Error:', error.message);
      throw error;
    }
  }
};

