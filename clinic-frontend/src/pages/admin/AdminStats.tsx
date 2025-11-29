import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Download, Calendar, Filter, User, Clock, UserCheck, Phone, DollarSign } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { appointmentService } from '../../services/appointmentService';
import { ClinicStats, UserPermissions } from '../../types';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatArabicDate, formatDateForFileName } from '../../utils/dateUtils';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

interface DetailedAppointment {
  id: number;
  student_name: string;
  student_email: string;
  doctor_name: string;
  doctor_specialization: string;
  staff_name?: string;
  appointment_date: string;
  appointment_time: string;
  day_of_week: string;
  status: string;
  payment_status: string;
  amount: number;
  notes?: string;
  created_at: string;
}

const AdminStats: React.FC = () => {
  const [stats, setStats] = useState<ClinicStats | null>(null);
  const [appointmentReport, setAppointmentReport] = useState<any>(null);
  const [revenueReport, setRevenueReport] = useState<any>(null);
  const [detailedAppointments, setDetailedAppointments] = useState<DetailedAppointment[]>([]);
  const [loading, setLoading] = useState(true);

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    loadData();
  }, [startDate, endDate, selectedDate]);

  const loadData = async () => {
    try {
      setLoading(true);

      const filters: any = {};
      if (startDate) filters.start_date = startDate;
      if (endDate) filters.end_date = endDate;

      const [statsData, appointmentsData, revenueData] = await Promise.all([
        adminService.getClinicStats(),
        adminService.getAppointmentsReport(filters),
        adminService.getRevenueReport(filters),
      ]);

      setStats(statsData);
      setAppointmentReport(appointmentsData);
      setRevenueReport(revenueData);

      // Generate detailed appointments data from calendar endpoint (for staff/admin)
      // Use getCalendarEvents instead of getMyAppointments (which is student-only)
      const appointments = await appointmentService.getCalendarEvents();
      const detailedAppointments: DetailedAppointment[] = appointments.map(apt => ({
        id: apt.id,
        student_name: apt.student?.first_name ?
          `${apt.student.first_name} ${apt.student.last_name || ''}` :
          apt.student?.full_name || 'غير محدد',
        student_email: apt.student?.email || 'غير محدد',
        doctor_name: apt.doctor?.name || 'غير محدد',
        doctor_specialization: apt.doctor?.specialization || 'غير محدد',
        staff_name: 'غير محدد', // TODO: Add staff assignment to appointments
        appointment_date: apt.time_slot.split('T')[0],
        appointment_time: apt.time_slot.split('T')[1]?.split('.')[0]?.substring(0, 5) || '00:00',
        day_of_week: new Date(apt.time_slot).toLocaleDateString('en-US', { weekday: 'long' }),
        status: apt.status === 'PENDING' ? 'قيد الانتظار' :
          apt.status === 'CONFIRMED' ? 'مؤكد' :
            apt.status === 'CANCELLED' ? 'ملغي' :
              apt.status === 'COMPLETED' ? 'مكتمل' : apt.status,
        payment_status: apt.payment_status === 'PAID' ? 'مدفوع' :
          apt.payment_status === 'PENDING' ? 'غير مدفوع' :
            apt.payment_status === 'CANCELLED' ? 'ملغي' : apt.payment_status,
        amount: apt.amount || apt.payment_amount || 0,
        notes: apt.notes || '',
        created_at: apt.created_at,
      }));

      setDetailedAppointments(detailedAppointments);
    } catch (error) {
      toast.error('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    try {
      const exportData = {
        'الإحصائيات العامة': [
          { المؤشر: 'إجمالي المواعيد', القيمة: stats?.total_appointments || 0 },
          { المؤشر: 'مواعيد مكتملة', القيمة: stats?.completed_appointments || 0 },
          { المؤشر: 'مواعيد معلقة', القيمة: stats?.pending_appointments || 0 },
          { المؤشر: 'إجمالي الإيرادات', القيمة: `${stats?.total_revenue || 0} دينار أردني` },
          { المؤشر: 'مواعيد اليوم', القيمة: stats?.today_appointments || 0 },
          { المؤشر: 'الموظفين النشطين', القيمة: stats?.active_staff || 0 },
        ],
        'المواعيد المفصلة': detailedAppointments.map(apt => ({
          'رقم الموعد': apt.id,
          'اسم الطالب': apt.student_name,
          'بريد الطالب': apt.student_email,
          'الطبيب': apt.doctor_name,
          'تخصص الطبيب': apt.doctor_specialization,
          'الموظف المستقبل': apt.staff_name || 'غير محدد',
          'التاريخ': apt.appointment_date,
          'اليوم': apt.day_of_week,
          'الوقت': apt.appointment_time,
          'حالة الموعد': apt.status,
          'حالة الدفع': apt.payment_status,
          'المبلغ': `${apt.amount} دينار أردني`,
          'الملاحظات': apt.notes || 'لا توجد',
          'تاريخ الإنشاء': new Date(apt.created_at).toLocaleDateString('en-US'),
        })),
        'المواعيد حسب الحالة': appointmentReport?.by_status || [],
        'المواعيد حسب الطبيب': appointmentReport?.by_doctor || [],
        'الإيرادات الشهرية': revenueReport?.by_month || [],
        'طرق الدفع': revenueReport?.payment_methods || [],
      };

      const wb = XLSX.utils.book_new();

      Object.entries(exportData).forEach(([sheetName, data]) => {
        const ws = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      });

      const fileName = `إحصائيات_العيادة_المفصلة_${new Date().toLocaleDateString('en-US').replace(/\//g, '-')}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success('تم تصدير البيانات بنجاح');
    } catch (error) {
      toast.error('فشل في تصدير البيانات');
    }
  };

  const handleDateFilter = (date: string) => {
    setSelectedDate(date);
    const dateObj = new Date(date);
    const start = new Date(dateObj.getFullYear(), dateObj.getMonth(), 1).toISOString().split('T')[0];
    const end = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).toISOString().split('T')[0];

    setStartDate(start);
    setEndDate(end);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">الإحصائيات والتقارير المفصلة</h1>
            <p className="text-gray-600">
              عرض شامل ومفصل لإحصائيات العيادة مع تفاصيل المواعيد والموظفين
            </p>
          </div>
          <button
            onClick={exportToExcel}
            className="btn-primary flex items-center"
          >
            <Download className="w-5 h-5 ml-2" />
            تصدير Excel شامل
          </button>
        </div>
      </div>

      {/* Date Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Filter className="w-5 h-5 ml-2" />
          فلاتر التاريخ
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="form-label">شهر محدد</label>
            <input
              type="month"
              value={selectedDate}
              onChange={(e) => handleDateFilter(e.target.value)}
              className="form-input"
            />
          </div>

          <div>
            <label className="form-label">من تاريخ</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="form-input"
            />
          </div>

          <div>
            <label className="form-label">إلى تاريخ</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="form-input"
            />
          </div>
        </div>

        {(startDate || endDate || selectedDate) && (
          <div className="mt-4 flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              الفلاتر المطبقة:
              {startDate && ` من ${new Date(startDate).toLocaleDateString('en-US')}`}
              {endDate && ` إلى ${new Date(endDate).toLocaleDateString('en-US')}`}
            </span>
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setSelectedDate('');
              }}
              className="text-sm text-red-600 hover:text-red-700"
            >
              مسح الفلاتر
            </button>
          </div>
        )}
      </div>

      {/* Detailed Appointments Table */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <User className="w-5 h-5 ml-2" />
          تفاصيل المواعيد
        </h3>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  #
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center">
                    <User className="w-4 h-4 ml-1" />
                    اسم الطالب
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center">
                    <UserCheck className="w-4 h-4 ml-1" />
                    الطبيب
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center">
                    <Phone className="w-4 h-4 ml-1" />
                    الموظف المستقبل
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 ml-1" />
                    التاريخ واليوم
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 ml-1" />
                    الوقت
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 ml-1" />
                    المبلغ
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {detailedAppointments.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {appointment.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {appointment.student_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {appointment.student_email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {appointment.doctor_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {appointment.doctor_specialization}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {appointment.staff_name || 'غير محدد'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(appointment.appointment_date).toLocaleDateString('en-US')}
                    </div>
                    <div className="text-sm text-gray-500">
                      {appointment.day_of_week}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {appointment.appointment_time}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${appointment.status === 'مؤكد' ? 'bg-green-100 text-green-800' :
                      appointment.status === 'قيد الانتظار' ? 'bg-yellow-100 text-yellow-800' :
                        appointment.status === 'مكتمل' ? 'bg-blue-100 text-blue-800' :
                          'bg-red-100 text-red-800'
                      }`}>
                      {appointment.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {appointment.amount} دينار
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Key Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-blue-100 p-3 rounded-lg ml-4">
                <BarChart className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.total_appointments}</p>
                <p className="text-sm text-gray-600">إجمالي المواعيد</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-green-100 p-3 rounded-lg ml-4">
                <BarChart className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.completed_appointments}</p>
                <p className="text-sm text-gray-600">مواعيد مكتملة</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-yellow-100 p-3 rounded-lg ml-4">
                <BarChart className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.pending_appointments}</p>
                <p className="text-sm text-gray-600">مواعيد معلقة</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-purple-100 p-3 rounded-lg ml-4">
                <BarChart className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.total_revenue} JOD</p>
                <p className="text-sm text-gray-600">إجمالي الإيرادات (دينار أردني)</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-indigo-100 p-3 rounded-lg ml-4">
                <BarChart className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.today_appointments}</p>
                <p className="text-sm text-gray-600">مواعيد اليوم</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="bg-pink-100 p-3 rounded-lg ml-4">
                <BarChart className="w-6 h-6 text-pink-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.active_staff}</p>
                <p className="text-sm text-gray-600">الموظفين النشطين</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments by Status */}
        {appointmentReport && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">المواعيد حسب الحالة</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={appointmentReport.by_status}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ status, count }) => `${status}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {(appointmentReport?.by_status || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Appointments by Doctor */}
        {appointmentReport && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">المواعيد حسب الطبيب</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={appointmentReport?.by_doctor || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="doctor_name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Revenue Report */}
      {revenueReport && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">تقرير الإيرادات الشهرية (دينار أردني)</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={revenueReport?.by_month || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => [`${value} دينار أردني`, 'الإيرادات']} />
              <Bar dataKey="revenue" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Payment Methods */}
      {revenueReport && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">طرق الدفع (دينار أردني)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(revenueReport?.payment_methods || []).map((method: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">{method.method}</span>
                <span className="text-lg font-bold text-primary-600">{method.amount} JOD</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStats;
