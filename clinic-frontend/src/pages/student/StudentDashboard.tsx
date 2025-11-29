import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import BookAppointment from './BookAppointment';
import MyAppointments from './MyAppointments';
import StudentHome from './StudentHome';

const StudentDashboard: React.FC = () => {
  return (
    <DashboardLayout>
      <Routes>
        <Route index element={<StudentHome />} />
        <Route path="book-appointment" element={<BookAppointment />} />
        <Route path="my-appointments" element={<MyAppointments />} />
      </Routes>
    </DashboardLayout>
  );
};

export default StudentDashboard;
