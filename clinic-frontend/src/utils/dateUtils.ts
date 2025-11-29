/**
 * Date utility functions for consistent formatting throughout the app
 */

// Arabic month names
const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

const ARABIC_WEEKDAYS = [
  'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'
];

/**
 * Format a date as "30 نوفمبر 2025"
 */
export const formatArabicDate = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  const day = dateObj.getDate();
  const month = ARABIC_MONTHS[dateObj.getMonth()];
  const year = dateObj.getFullYear();
  
  return `${day} ${month} ${year}`;
};

/**
 * Format a date with day of week as "الأحد، 30 نوفمبر 2025"
 */
export const formatArabicDateWithWeekday = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  const day = dateObj.getDate();
  const month = ARABIC_MONTHS[dateObj.getMonth()];
  const year = dateObj.getFullYear();
  const weekday = ARABIC_WEEKDAYS[dateObj.getDay()];
  
  return `${weekday}، ${day} ${month} ${year}`;
};

/**
 * Format a date for display in lists and tables as "30 نوفمبر 2025"
 */
export const formatDateForList = (date: Date | string): string => {
  return formatArabicDate(date);
};

/**
 * Format a date for display in forms and inputs
 */
export const formatDateForInput = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toISOString().split('T')[0]; // YYYY-MM-DD format
};

/**
 * Format a datetime for appointment displays as "30 نوفمبر 2025 - 2:30 م"
 */
export const formatAppointmentDateTime = (dateTime: Date | string): string => {
  const dateObj = typeof dateTime === 'string' ? new Date(dateTime) : dateTime;
  
  const date = formatArabicDate(dateObj);
  
  // Format time in 12-hour format with AM/PM
  const time = dateObj.toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  
  return `${date} - ${time}`;
};

/**
 * Format just the time part as "2:30 م"
 */
export const formatTime = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  return dateObj.toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

/**
 * Format a date for file names as "2025-11-30"
 */
export const formatDateForFileName = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toISOString().split('T')[0];
};

/**
 * Get relative date text like "اليوم", "غداً", "أمس"
 */
export const getRelativeDateText = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const targetDate = new Date(dateObj);
  targetDate.setHours(0, 0, 0, 0);
  
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'اليوم';
  if (diffDays === 1) return 'غداً';
  if (diffDays === -1) return 'أمس';
  if (diffDays > 1) return `خلال ${diffDays} أيام`;
  if (diffDays < -1) return `منذ ${Math.abs(diffDays)} أيام`;
  
  return formatArabicDate(dateObj);
};
