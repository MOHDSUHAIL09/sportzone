import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { UserProvider } from './context/UserContext';
import { ArenaProvider } from './context/ArenaContext';

import Toast from './components/Toast';

import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import SuperAdminLoginPage from './pages/admin/SuperAdminLoginPage';

import UserRoutes from './routes/UserRoutes';
import AdminRoutes from './routes/AdminRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <ArenaProvider>

          <Toast />

          <Routes>

            <Route
              path="/login"
              element={<LoginPage />}
            />

            <Route
              path="/admin/login"
              element={<AdminLoginPage />}
            />

            <Route
              path="/superadmin/login"
              element={<SuperAdminLoginPage />}
            />

            <Route
              path="/admin/*"
              element={<AdminRoutes />}
            />

            <Route
              path="/*"
              element={<UserRoutes />}
            />

          </Routes>

        </ArenaProvider>
      </UserProvider>
    </BrowserRouter>
  );
}