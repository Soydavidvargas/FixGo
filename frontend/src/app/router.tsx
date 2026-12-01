import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '@/app/guards';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import {
  LandingRoute,
  LoginRoute,
  RegisterRoute,
  ServicesRoute,
  TechnicianRoute,
} from './publicRoutes';

import {
  ClientDashboardRoute,
  ClientProfileRoute,
  ClientDetailRoute,
  ClientHistoryRoute,
  ClientNewRequestRoute,
} from './clientRoutes';

import {
  TechnicianDashboardRoute,
  TechnicianProfileRoute,
  TechnicianDetailRoute,
  TechnicianHistoryRoute,
} from './technicianRoutes';

import {
  AdminCatalogRoute,
  AdminDashboardRoute,
  AdminRequestsRoute,
  AdminUsersRoute,
} from './adminRoutes';

export function AppRouter() {
  return (
    <Routes>
      {/* Public & Auth routes (TRD §07) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingRoute />} />
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/register" element={<RegisterRoute />} />
        <Route path="/services" element={<ServicesRoute />} />
        <Route path="/technicians/:id" element={<TechnicianRoute />} />
      </Route>

      {/* Client routes (TRD §07) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['CLIENT']} />}>
          <Route element={<DashboardLayout role="CLIENT" />}>
            <Route path="/client" element={<ClientDashboardRoute />} />
            <Route path="/client/profile" element={<ClientProfileRoute />} />
            <Route path="/client/requests" element={<ClientHistoryRoute />} />
            <Route path="/client/requests/new" element={<ClientNewRequestRoute />} />
            <Route path="/client/requests/:id" element={<ClientDetailRoute />} />
          </Route>
        </Route>

        {/* Technician routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['TECHNICIAN']} />}>
          <Route element={<DashboardLayout role="TECHNICIAN" />}>
            <Route path="/technician" element={<TechnicianDashboardRoute />} />
            <Route path="/technician/profile" element={<TechnicianProfileRoute />} />
            <Route path="/technician/requests" element={<TechnicianHistoryRoute />} />
            <Route path="/technician/requests/:id" element={<TechnicianDetailRoute />} />
          </Route>
        </Route>

        {/* Admin routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
          <Route element={<DashboardLayout role="ADMIN" />}>
            <Route path="/admin" element={<AdminDashboardRoute />} />
            <Route path="/admin/users" element={<AdminUsersRoute />} />
            <Route path="/admin/catalog" element={<AdminCatalogRoute />} />
            <Route path="/admin/requests" element={<AdminRequestsRoute />} />
          </Route>
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
