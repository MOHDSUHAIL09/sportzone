import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AdminRouteGuard from '../components/admin/AdminRouteGuard';
import AdminLayout from '../components/admin/AdminLayout';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminHierarchyPage from '../pages/admin/AdminHierarchyPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminCreateUserPage from '../pages/admin/AdminCreateUserPage';
import { AdminFundTransferPage } from '../pages/admin/AdminFundPages';
import {
  AdminAccountStatementPage,
  AdminToUserReportPage,
  AdminTransferHistoryPage,
  SuperAdminCreditsReportPage,
  UserActivityReportPage,
} from '../pages/admin/AdminHistoryPages';
import { AdminCurrentBetPage } from '../pages/admin/AdminReadOnlyPages';
import {
  AdminButtonValuesPage,
  AdminChangePasswordPage,
  AdminWithdrawalSettingsPage,
} from '../pages/admin/AdminConfigPages';

export default function AdminRoutes() {
  return (
    <AdminRouteGuard>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage defaultStatus="all" />} />
          <Route path="create-user" element={<AdminCreateUserPage />} />
          <Route path="active-users" element={<AdminUsersPage defaultStatus="active" />} />
          <Route path="blocked-users" element={<AdminUsersPage defaultStatus="blocked" />} />
          <Route path="fund-transfer" element={<AdminFundTransferPage />} />
          <Route path="transfer-history" element={<AdminTransferHistoryPage />} />
          <Route path="withdrawal-settings" element={<AdminWithdrawalSettingsPage />} />
          <Route path="reports/admin-hierarchy" element={<AdminHierarchyPage />} />
          <Route path="reports/superadmin-credits" element={<SuperAdminCreditsReportPage />} />
          <Route path="reports/admin-transfers" element={<AdminToUserReportPage />} />
          <Route path="reports/user-activity" element={<UserActivityReportPage />} />
          <Route path="account-statement" element={<AdminAccountStatementPage />} />
          <Route path="current-bet" element={<AdminCurrentBetPage />} />
          <Route path="button-values" element={<AdminButtonValuesPage />} />
          <Route path="change-password" element={<AdminChangePasswordPage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
      </Routes>
    </AdminRouteGuard>
  );
}
