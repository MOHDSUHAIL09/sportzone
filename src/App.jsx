import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { ArenaProvider } from './context/ArenaContext';
import { UserProvider } from './context/UserContext';

import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import SuperAdminLoginPage from './pages/admin/SuperAdminLoginPage';

import UserRoutes from './routes/UserRoutes';
import AdminRoutes from './routes/AdminRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UserProvider>
          <ArenaProvider>
            <Routes>

              {/* Public User Login Page */}
              <Route
                path="/login"
                element={<LoginPage />}
              />

              {/* Dedicated Admin Login Page */}
              <Route
                path="/admin/login"
                element={<AdminLoginPage />}
              />

              {/* Dedicated Super Admin Login Page */}
              <Route
                path="/superadmin/login"
                element={<SuperAdminLoginPage />}
              />

              {/* Protected Admin & Super Admin Panel Routes */}
              <Route
                path="/admin/*"
                element={<AdminRoutes />}
              />

              {/* Main SportZone Website & User Routes */}
              <Route
                path="/*"
                element={<UserRoutes />}
              />

            </Routes>
          </ArenaProvider>
        </UserProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}