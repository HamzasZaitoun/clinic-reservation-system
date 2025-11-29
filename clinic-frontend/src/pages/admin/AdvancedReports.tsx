import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import {
  Calendar,
  Download,
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Clock,
  Activity,
  FileText,
  BarChart3,
  PieChart as PieChartIcon,
  Filter,
  RefreshCw,
  Eye,
  Target
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import reportService, {
  AdvancedStatistics,
  DailyReport,
  EmployeePerformance
} from '../../services/reportService';
import { formatArabicDate } from '../../utils/dateUtils';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F97316', '#84CC16'];

const AdvancedReports: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'performance' | 'exports'>('overview');
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  
  const [statistics, setStatistics] = useState<AdvancedStatistics | null>(null);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [employeePerformance, setEmployeePerformance] = useState<EmployeePerformance | null>(null);

  // Load data
  const loadAdvancedStatistics = async () => {
    setLoading(true);
    try {
      const data = await reportService.getAdvancedStatistics({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        includeTrends: true,
        includePerformance: true
      });
      setStatistics(data);
    } catch (error) {
      console.error('Failed to load advanced statistics:', error);
      toast.error('فشل في تحميل الإحصائيات المتقدمة');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployeePerformance = async () => {
    setLoading(true);
    try {
      const data = await reportService.getEmployeePerformance({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });
      setEmployeePerformance(data);
    } catch (error) {
      console.error('Failed to load employee performance:', error);
      toast.error('فشل في تحميل تقرير أداء الموظفين');
    } finally {
      setLoading(false);
    }
  };

  const loadDailyReport = async () => {
    setLoading(true);
    try {
      const data = await reportService.getDailyReport(dateRange.endDate);
      setDailyReport(data);
    } catch (error) {
      console.error('Failed to load daily report:', error);
      toast.error('فشل في تحميل التقرير اليومي');
    } finally {
      setLoading(false);
    }
  };

  // Export functions
  const exportDailyReport = async () => {
    try {
      const blob = await reportService.exportDailyReport(dateRange.endDate);
      if (blob) {
        reportService.downloadBlob(blob, `daily_report_${dateRange.endDate}.xlsx`);
        toast.success('تم تصدير التقرير اليومي بنجاح');
      }
    } catch (error) {
      toast.error('فشل في تصدير التقرير اليومي');
    }
  };

  const exportComprehensiveReport = async () => {
    try {
      const blob = await reportService.exportComprehensiveReport({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });
      if (blob) {
        reportService.downloadBlob(
          blob,
          `comprehensive_report_${dateRange.startDate}_to_${dateRange.endDate}.xlsx`
        );
        toast.success('تم تصدير التقرير الشامل بنجاح');
      }
    } catch (error) {
      toast.error('فشل في تصدير التقرير الشامل');
    }
  };

  const exportEmployeePerformance = async () => {
    try {
      const blob = await reportService.exportEmployeePerformance({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });
      if (blob) {
        reportService.downloadBlob(
          blob,
          `employee_performance_${dateRange.startDate}_to_${dateRange.endDate}.xlsx`
        );
        toast.success('تم تصدير تقرير أداء الموظفين بنجاح');
      }
    } catch (error) {
      toast.error('فشل في تصدير تقرير أداء الموظفين');
    }
  };

  useEffect(() => {
    if (activeTab === 'overview' || activeTab === 'analytics') {
      loadAdvancedStatistics();
    }
    if (activeTab === 'performance') {
      loadEmployeePerformance();
    }
    if (activeTab === 'overview') {
      loadDailyReport();
    }
  }, [activeTab, dateRange]);

  // Overview Tab
  const OverviewTab = () => (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="إجمالي المواعيد"
            value={statistics.basic_statistics.total_appointments}
            trend={statistics.trend_analysis.appointment_trend}
            icon={<Calendar className="w-6 h-6" />}
            color="blue"
          />
          <MetricCard
            title="معدل الإنجاز"
            value={`${statistics.basic_statistics.completion_rate.toFixed(1)}%`}
            trend={statistics.trend_analysis.appointment_trend}
            icon={<Target className="w-6 h-6" />}
            color="green"
          />
          <MetricCard
            title="إجمالي الإيرادات"
            value={statistics.revenue_analytics.total_revenue}
            formatter={reportService.formatCurrency}
            trend={statistics.trend_analysis.revenue_trend}
            icon={<DollarSign className="w-6 h-6" />}
            color="yellow"
          />
          <MetricCard
            title="متوسط الإشغال"
            value={`${statistics.performance_metrics.average_utilization.toFixed(1)}%`}
            trend={null}
            icon={<Activity className="w-6 h-6" />}
            color="purple"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Distribution Chart */}
        {statistics && (
          <ChartCard
            title="التوزيع اليومي للمواعيد"
            icon={<BarChart3 className="w-5 h-5" />}
          >
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={reportService.processChartData(statistics.advanced_analytics.daily_distribution)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tickFormatter={(date) => new Date(date).getDate().toString()} />
                <YAxis />
                <Tooltip 
                  labelFormatter={(date) => `التاريخ: ${formatArabicDate(new Date(date))}`}
                  formatter={(value) => [reportService.formatNumber(value as number), 'المواعيد']}
                />
                <Area type="monotone" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Hourly Distribution Chart */}
        {statistics && (
          <ChartCard
            title="التوزيع الزمني للمواعيد"
            icon={<Clock className="w-5 h-5" />}
          >
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={reportService.processHourlyData(statistics.advanced_analytics.hourly_distribution)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip formatter={(value) => [reportService.formatNumber(value as number), 'المواعيد']} />
                <Bar dataKey="appointments" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Status Distribution */}
      {statistics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="توزيع حالات المواعيد"
            icon={<PieChartIcon className="w-5 h-5" />}
          >
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={reportService.processChartData(statistics.basic_statistics.status_breakdown)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {reportService.processChartData(statistics.basic_statistics.status_breakdown).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={reportService.getStatusColor(entry.name)} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Top Doctors Performance */}
          <ChartCard
            title="أداء أفضل 5 أطباء"
            icon={<Users className="w-5 h-5" />}
          >
            <div className="space-y-3">
              {statistics.advanced_analytics.doctor_performance.slice(0, 5).map((doctor, index) => (
                <div key={doctor.doctor_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{doctor.doctor_name}</div>
                      <div className="text-sm text-gray-500">{doctor.specialization}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{reportService.formatNumber(doctor.appointments_count)}</div>
                    <div className="text-sm text-gray-500">موعد</div>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      )}
    </div>
  );

  // Analytics Tab
  const AnalyticsTab = () => (
    <div className="space-y-6">
      {statistics && (
        <>
          {/* Revenue Trends */}
          <ChartCard
            title="اتجاه الإيرادات"
            icon={<TrendingUp className="w-5 h-5" />}
          >
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={reportService.processChartData(statistics.revenue_analytics.daily_revenue_trend)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tickFormatter={(date) => new Date(date).getDate().toString()} />
                <YAxis tickFormatter={(value) => `${value} د.أ`} />
                <Tooltip 
                  labelFormatter={(date) => `التاريخ: ${formatArabicDate(new Date(date))}`}
                  formatter={(value) => [reportService.formatCurrency(value as number), 'الإيرادات']}
                />
                <Line type="monotone" dataKey="value" stroke="#10B981" strokeWidth={3} dot={{ fill: '#10B981' }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Doctor Utilization */}
          <ChartCard
            title="معدلات إشغال الأطباء"
            icon={<Activity className="w-5 h-5" />}
          >
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={statistics.performance_metrics.doctor_utilization} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="doctor_name" type="category" width={120} />
                <Tooltip formatter={(value) => [`${(value as number).toFixed(1)}%`, 'معدل الإشغال']} />
                <Bar dataKey="utilization_rate" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Performance Scores */}
          <ChartCard
            title="نقاط أداء الأطباء"
            icon={<Target className="w-5 h-5" />}
          >
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={statistics.performance_metrics.doctor_utilization}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="doctor_name" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip 
                  formatter={(value, name) => [
                    (value as number).toFixed(2), 
                    name === 'efficiency_score' ? 'نقاط الكفاءة' : 'معدل الإشغال'
                  ]}
                />
                <Area type="monotone" dataKey="efficiency_score" stackId="1" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.6} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </>
      )}
    </div>
  );

  // Performance Tab
  const PerformanceTab = () => (
    <div className="space-y-6">
      {employeePerformance && (
        <>
          {/* Performance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <MetricCard
              title="إجمالي الأطباء"
              value={employeePerformance.summary.total_doctors}
              icon={<Users className="w-6 h-6" />}
              color="blue"
            />
            <MetricCard
              title="إجمالي الموظفين"
              value={employeePerformance.summary.total_staff}
              icon={<Users className="w-6 h-6" />}
              color="green"
            />
            <MetricCard
              title="متوسط أداء الأطباء"
              value={`${employeePerformance.summary.average_doctor_performance.toFixed(1)}`}
              icon={<Target className="w-6 h-6" />}
              color="purple"
            />
            <MetricCard
              title="متوسط أداء الموظفين"
              value={`${employeePerformance.summary.average_staff_performance.toFixed(1)}`}
              icon={<Target className="w-6 h-6" />}
              color="orange"
            />
          </div>

          {/* Doctor Performance Table */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">أداء الأطباء</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الطبيب
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        التخصص
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        إجمالي المواعيد
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        معدل الإنجاز
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الإيرادات
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        نقاط الأداء
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {employeePerformance.doctor_performance.map((doctor) => (
                      <tr key={doctor.employee_id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {doctor.employee_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {doctor.specialization}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {reportService.formatNumber(doctor.metrics.total_appointments)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {reportService.formatPercentage(doctor.metrics.completion_rate)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {reportService.formatCurrency(doctor.metrics.total_revenue)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              doctor.performance_score >= 80 ? 'bg-green-100 text-green-800' :
                              doctor.performance_score >= 60 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {doctor.performance_score.toFixed(1)}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Staff Performance */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">أداء الموظفين</h3>
              <div className="space-y-4">
                {employeePerformance.staff_performance.map((staff) => (
                  <div key={staff.employee_id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center justify-center w-10 h-10 bg-blue-100 text-blue-600 rounded-full">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{staff.employee_name}</div>
                        <div className="text-sm text-gray-500">موظف إدارة</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-8">
                      <div className="text-center">
                        <div className="text-sm font-medium text-gray-900">
                          {reportService.formatNumber(staff.metrics.appointments_confirmed)}
                        </div>
                        <div className="text-xs text-gray-500">تأكيدات</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-medium text-gray-900">
                          {reportService.formatNumber(staff.metrics.cancellations_processed)}
                        </div>
                        <div className="text-xs text-gray-500">إلغاءات</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-medium text-gray-900">
                          {staff.metrics.efficiency_score.toFixed(1)}
                        </div>
                        <div className="text-xs text-gray-500">الكفاءة</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  // Exports Tab
  const ExportsTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ExportCard
          title="التقرير اليومي"
          description={`تقرير مفصل ليوم ${formatArabicDate(new Date(dateRange.endDate))}`}
          icon={<Calendar className="w-8 h-8" />}
          onExport={exportDailyReport}
          loading={loading}
        />
        <ExportCard
          title="التقرير الشامل"
          description={`تقرير شامل للفترة من ${formatArabicDate(new Date(dateRange.startDate))} إلى ${formatArabicDate(new Date(dateRange.endDate))}`}
          icon={<FileText className="w-8 h-8" />}
          onExport={exportComprehensiveReport}
          loading={loading}
        />
        <ExportCard
          title="تقرير أداء الموظفين"
          description={`تحليل أداء الموظفين للفترة من ${formatArabicDate(new Date(dateRange.startDate))} إلى ${formatArabicDate(new Date(dateRange.endDate))}`}
          icon={<Users className="w-8 h-8" />}
          onExport={exportEmployeePerformance}
          loading={loading}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">التقارير والإحصائيات المتقدمة</h1>
          <p className="text-gray-600">تحليل شامل لبيانات العيادة والأداء</p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => {
              if (activeTab === 'overview' || activeTab === 'analytics') loadAdvancedStatistics();
              if (activeTab === 'performance') loadEmployeePerformance();
              if (activeTab === 'overview') loadDailyReport();
            }}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ml-2 ${loading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center space-x-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <div className="flex items-center space-x-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'overview', label: 'نظرة عامة', icon: <Eye className="w-5 h-5" /> },
            { key: 'analytics', label: 'التحليلات', icon: <BarChart3 className="w-5 h-5" /> },
            { key: 'performance', label: 'الأداء', icon: <Target className="w-5 h-5" /> },
            { key: 'exports', label: 'التصدير', icon: <Download className="w-5 h-5" /> }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-96">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="mr-2">جاري التحميل...</span>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && <OverviewTab />}
            {activeTab === 'analytics' && <AnalyticsTab />}
            {activeTab === 'performance' && <PerformanceTab />}
            {activeTab === 'exports' && <ExportsTab />}
          </>
        )}
      </div>
    </div>
  );
};

// Component definitions
const MetricCard: React.FC<{
  title: string;
  value: number | string;
  formatter?: (value: number) => string;
  trend?: { trend: string; growth_rate: number } | null;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'yellow' | 'purple' | 'red' | 'orange';
}> = ({ title, value, formatter, trend, icon, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    purple: 'bg-purple-50 text-purple-600',
    red: 'bg-red-50 text-red-600',
    orange: 'bg-orange-50 text-orange-600'
  };

  const formattedValue = typeof value === 'number' && formatter 
    ? formatter(value) 
    : typeof value === 'number' 
      ? reportService.formatNumber(value)
      : value;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <div className="ml-4">
          <h3 className="text-sm font-medium text-gray-500">{title}</h3>
          <div className="flex items-center">
            <p className="text-2xl font-semibold text-gray-900">{formattedValue}</p>
            {trend && (
              <div className={`ml-2 flex items-center text-sm ${
                trend.trend === 'increasing' ? 'text-green-600' :
                trend.trend === 'decreasing' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {trend.trend === 'increasing' ? <TrendingUp className="w-4 h-4" /> : 
                 trend.trend === 'decreasing' ? <TrendingDown className="w-4 h-4" /> : null}
                <span className="ml-1">{Math.abs(trend.growth_rate).toFixed(1)}%</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ChartCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, icon, children }) => (
  <div className="bg-white rounded-lg shadow">
    <div className="p-6">
      <div className="flex items-center space-x-2 mb-4">
        {icon}
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
      </div>
      {children}
    </div>
  </div>
);

const ExportCard: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  onExport: () => Promise<void>;
  loading: boolean;
}> = ({ title, description, icon, onExport, loading }) => (
  <div className="bg-white rounded-lg shadow p-6">
    <div className="text-center">
      <div className="mx-auto h-12 w-12 text-blue-600">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-medium text-gray-900">{title}</h3>
      <p className="mt-2 text-sm text-gray-500">{description}</p>
      <button
        onClick={onExport}
        disabled={loading}
        className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
      >
        <Download className="w-4 h-4 ml-2" />
        تصدير Excel
      </button>
    </div>
  </div>
);

export default AdvancedReports;
