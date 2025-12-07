import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/header';

import RoleRoute from './routes/roleRoute.jsx';

import Home from './pages/guest/home.jsx';
import GuestSchedule from './pages/guest/guestSchedule.jsx';
import Login from './pages/guest/login.jsx'; 
import Register from './pages/guest/register.jsx';

import PatientSchedule from './pages/patient/patientSchedule.jsx';
import PatientHistory from './pages/patient/patientHistory.jsx';

import DoctorSchedule from './pages/doctor/doctorSchedule.jsx';
import DoctorRecords from './pages/doctor/doctorRecords.jsx';
import MedicalFiles from './pages/doctor/doctorMedicalFiles.jsx';
import DoctorPatientHistory from './pages/doctor/doctorPatientHistory.jsx';
import DoctorTemplates from './pages/doctor/doctorTemplates.jsx';

import AdminSchedule from './pages/admin/adminSchedule.jsx';
import AdminDoctorSchedule from './pages/admin/adminDoctorSchedule.jsx';

import { AuthProvider } from './contexts/authContext';

export default function Main() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Header />
        <Routes>
          {/* Guest */}
          <Route path="/guest" element={<Home />} />
          <Route path="/guest/schedule/:date?" element={<GuestSchedule />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Patient */}
          <Route
            path="/patients/:id?/schedule/:date?"
            element={
              <RoleRoute role="patient">
                <PatientSchedule />
              </RoleRoute>
            }
          />
          <Route
            path="/patients/:id?/records"
            element={
              <RoleRoute role="patient">
                <PatientHistory />
              </RoleRoute>
            }
          />

          {/* Doctor */}
          <Route
            path="/doctors/:id/schedule/:date?"
            element={
              <RoleRoute role="doctor">
                <DoctorSchedule />
              </RoleRoute>
            }
          />
          <Route
            path="/doctors/:id/records/:rid?"
            element={
              <RoleRoute role="doctor">
                <DoctorRecords />
              </RoleRoute>
            }
          />
          <Route
            path="/doctors/:id/patients-list"
            element={
              <RoleRoute role="doctor">
                <DoctorPatientHistory />
              </RoleRoute>
            }
          />
          <Route
            path="/doctors/:id/records/patients/:pid"
            element={
              <RoleRoute role="doctor">
                <DoctorPatientHistory />
              </RoleRoute>
            }
          />
          <Route
            path="/doctors/:id/:records/:rid/files/:fid?"
            element={
              <RoleRoute role="doctor">
                <MedicalFiles />
              </RoleRoute>
            }
          />
          <Route
            path="/doctors/:id/templates/:name?"
            element={
              <RoleRoute role="doctor">
                <DoctorTemplates />
              </RoleRoute>
            }
          />

          {/* Admin */}
          <Route
            path="/admin/schedule/:date?"
            element={
              <RoleRoute role="admin">
                <AdminSchedule />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/doctors/:id?/schedule/:date?"
            element={
              <RoleRoute role="admin">
                <AdminDoctorSchedule />
              </RoleRoute>
            }
          />

          {/* Unauthorized */}
          <Route path="/unauthorized" element={<h2>Немає доступу</h2>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/guest" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}