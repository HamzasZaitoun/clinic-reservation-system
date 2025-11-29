// Advanced Report Service for Comprehensive Analytics
import api from '../utils/api';
import { handleApiResponse } from '../utils/api';

// Types for advanced analytics
export interface AdvancedStatistics {
  period: {
    start_date: string;
    end_date: string;
    days: number;
  };
  basic_statistics: {
    total_appointments: number;
    status_breakdown: Record<string, number>;
    payment_statistics: Record<string, number>;
    payment_method_revenue: Record<string, number>;
    completion_rate: number;
    cancellation_rate: number;
  };
  advanced_analytics: {
    daily_distribution: Record<string, number>;
    hourly_distribution: Record<string, number>;
    doctor_performance: Array<{
      doctor_id: number;
      doctor_name: string;
      specialization: string;
      appointments_count: number;
      room_assigned: string;
    }>;
    peak_hours: [string, number] | null;
    busiest_day: [string, number] | null;
  };
  performance_metrics: {
    doctor_utilization: Array<{
      doctor_id: number;
      doctor_name: string;
      appointments_count: number;
      utilization_rate: number;
      efficiency_score: number;
    }>;
    staff_performance: Array<{
      staff_name: string;
      confirmed_appointments: number;
      efficiency_score: number;
    }>;
    average_utilization: number;
  };
  revenue_analytics: {
    total_revenue: number;
    revenue_by_doctor: Array<{
      doctor_id: number;
      doctor_name: string;
      total_revenue: number;
      appointments_count: number;
    }>;
    daily_revenue_trend: Record<string, number>;
    average_daily_revenue: number;
    revenue_per_appointment: number;
  };
  trend_analysis: {
    appointment_trend: {
      current: number;
      previous: number;
      growth_rate: number;
      trend: string;
    };
    revenue_trend: {
      current: number;
      previous: number;
      growth_rate: number;
      trend: string;
    };
    period_comparison: {
      period_days: number;
      previous_period: {
        start_date: string;
        end_date: string;
      };
    };
  };
  generated_at: string;
}

export interface DailyReport {
  date: string;
  summary: {
    total_appointments: number;
    status_breakdown: Record<string, number>;
    total_revenue: number;
    peak_hour: number | null;
  };
  hourly_breakdown: Record<number, number>;
  appointments: Array<{
    id: number;
    time: string;
    student: {
      name: string;
      email: string;
    };
    doctor: {
      name: string;
      specialization: string;
    };
    room: string;
    status: string;
    payment_status: string;
    payment_amount: number;
    notes: string;
  }>;
}

export interface EmployeePerformance {
  period: {
    start_date: string;
    end_date: string;
  };
  doctor_performance: Array<{
    employee_id: number;
    employee_name: string;
    employee_type: string;
    specialization: string;
    assigned_room: {
      name: string;
      available: boolean;
    };
    metrics: {
      total_appointments: number;
      completed_appointments: number;
      completion_rate: number;
      total_revenue: number;
      average_revenue_per_appointment: number;
    };
    performance_score: number;
  }>;
  staff_performance: Array<{
    employee_id: number;
    employee_name: string;
    employee_type: string;
    metrics: {
      appointments_confirmed: number;
      appointments_cancelled: number;
      cancellations_processed: number;
      efficiency_score: number;
    };
    performance_score: number;
  }>;
  summary: {
    total_doctors: number;
    total_staff: number;
    average_doctor_performance: number;
    average_staff_performance: number;
  };
}

class ReportService {
  // Get comprehensive advanced statistics
  async getAdvancedStatistics(options: {
    startDate?: string;
    endDate?: string;
    includeTrends?: boolean;
    includePerformance?: boolean;
  } = {}): Promise<AdvancedStatistics | null> {
    try {
      console.log('🔄 Getting advanced statistics...');
      const params = new URLSearchParams();
      
      if (options.startDate) params.append('start_date', options.startDate);
      if (options.endDate) params.append('end_date', options.endDate);
      if (options.includeTrends !== undefined) params.append('include_trends', options.includeTrends.toString());
      if (options.includePerformance !== undefined) params.append('include_performance', options.includePerformance.toString());
      
      const url = `/reports/advanced-stats?${params.toString()}`;
      const response = await api.get(url);
      const result = handleApiResponse(response);
      
      console.log('✅ Advanced statistics loaded successfully');
      return result.comprehensive_statistics;
      
    } catch (error: any) {
      console.error('❌ Failed to get advanced statistics:', error);
      return null;
    }
  }

  // Get daily report
  async getDailyReport(date: string, includeDetails: boolean = true): Promise<DailyReport | null> {
    try {
      console.log(`🔄 Getting daily report for ${date}...`);
      const response = await api.get(`/reports/daily-report?report_date=${date}&include_details=${includeDetails}`);
      const result = handleApiResponse(response);
      
      console.log('✅ Daily report loaded successfully');
      return result.daily_report;
      
    } catch (error: any) {
      console.error('❌ Failed to get daily report:', error);
      return null;
    }
  }

  // Get employee performance report
  async getEmployeePerformance(options: {
    startDate?: string;
    endDate?: string;
  } = {}): Promise<EmployeePerformance | null> {
    try {
      console.log('🔄 Getting employee performance report...');
      const params = new URLSearchParams();
      
      if (options.startDate) params.append('start_date', options.startDate);
      if (options.endDate) params.append('end_date', options.endDate);
      
      const url = `/reports/employee-performance?${params.toString()}`;
      const response = await api.get(url);
      const result = handleApiResponse(response);
      
      console.log('✅ Employee performance report loaded successfully');
      return result.performance_report;
      
    } catch (error: any) {
      console.error('❌ Failed to get employee performance:', error);
      return null;
    }
  }

  // Export daily report
  async exportDailyReport(date: string): Promise<Blob | null> {
    try {
      console.log(`🔄 Exporting daily report for ${date}...`);
      const response = await api.get(`/reports/export/daily?export_date=${date}&format=xlsx`, {
        responseType: 'blob'
      });
      
      console.log('✅ Daily report exported successfully');
      return response.data;
      
    } catch (error: any) {
      console.error('❌ Failed to export daily report:', error);
      return null;
    }
  }

  // Export comprehensive report
  async exportComprehensiveReport(options: {
    startDate?: string;
    endDate?: string;
  } = {}): Promise<Blob | null> {
    try {
      console.log('🔄 Exporting comprehensive report...');
      const params = new URLSearchParams();
      
      if (options.startDate) params.append('start_date', options.startDate);
      if (options.endDate) params.append('end_date', options.endDate);
      params.append('format', 'xlsx');
      
      const url = `/reports/export/comprehensive?${params.toString()}`;
      const response = await api.get(url, {
        responseType: 'blob'
      });
      
      console.log('✅ Comprehensive report exported successfully');
      return response.data;
      
    } catch (error: any) {
      console.error('❌ Failed to export comprehensive report:', error);
      return null;
    }
  }

  // Export employee performance report
  async exportEmployeePerformance(options: {
    startDate?: string;
    endDate?: string;
  } = {}): Promise<Blob | null> {
    try {
      console.log('🔄 Exporting employee performance report...');
      const params = new URLSearchParams();
      
      if (options.startDate) params.append('start_date', options.startDate);
      if (options.endDate) params.append('end_date', options.endDate);
      
      const url = `/reports/export/employee-performance?${params.toString()}`;
      const response = await api.get(url, {
        responseType: 'blob'
      });
      
      console.log('✅ Employee performance report exported successfully');
      return response.data;
      
    } catch (error: any) {
      console.error('❌ Failed to export employee performance:', error);
      return null;
    }
  }

  // Helper methods for data processing
  formatCurrency(amount: number): string {
    return `${amount.toFixed(2)} دينار أردني`;
  }

  formatPercentage(value: number): string {
    return `${value.toFixed(1)}%`;
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('ar-EG').format(value);
  }

  getTrendIcon(trend: string): string {
    switch (trend) {
      case 'increasing': return '📈';
      case 'decreasing': return '📉';
      case 'stable': return '➡️';
      default: return '❓';
    }
  }

  getTrendColor(trend: string): string {
    switch (trend) {
      case 'increasing': return '#10B981'; // green
      case 'decreasing': return '#EF4444'; // red
      case 'stable': return '#6B7280'; // gray
      default: return '#6B7280';
    }
  }

  // Calculate growth rate
  calculateGrowthRate(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  }

  // Get status color
  getStatusColor(status: string): string {
    switch (status.toLowerCase()) {
      case 'completed': return '#10B981'; // green
      case 'pending': return '#F59E0B'; // yellow
      case 'cancelled': return '#EF4444'; // red
      case 'confirmed': return '#3B82F6'; // blue
      default: return '#6B7280'; // gray
    }
  }

  // Get payment method color
  getPaymentMethodColor(method: string): string {
    switch (method.toLowerCase()) {
      case 'cash': return '#10B981'; // green
      case 'card': return '#3B82F6'; // blue
      case 'transfer': return '#8B5CF6'; // purple
      default: return '#6B7280'; // gray
    }
  }

  // Process data for charts
  processChartData(data: Record<string, number>): Array<{ name: string; value: number }> {
    return Object.entries(data).map(([key, value]) => ({
      name: key,
      value
    }));
  }

  // Process hourly data for charts
  processHourlyData(hourlyData: Record<string, number>): Array<{ hour: string; appointments: number }> {
    return Object.entries(hourlyData).map(([hour, count]) => ({
      hour,
      appointments: count
    }));
  }

  // Download blob as file
  downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  // Generate date range
  generateDateRange(startDate: Date, endDate: Date): string[] {
    const dates: string[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      dates.push(currentDate.toISOString().split('T')[0]);
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return dates;
  }
}

export const reportService = new ReportService();
export default reportService;
