import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '@/app/guards';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AdminCatalogPage } from '@/pages/admin/AdminCatalogPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminRequestsPage } from '@/pages/admin/AdminRequestsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { ClientDashboardPage } from '@/pages/client/ClientDashboardPage';
import { ClientProfilePage } from '@/pages/client/ClientProfilePage';
import { ClientRequestDetailPage } from '@/pages/client/ClientRequestDetailPage';
import { ClientRequestsPage } from '@/pages/client/ClientRequestsPage';
import { NewRequestPage } from '@/pages/client/NewRequestPage';
import { TechnicianDashboardPage } from '@/pages/technician/TechnicianDashboardPage';
import { TechnicianProfilePage } from '@/pages/technician/TechnicianProfilePage';
import { TechnicianRequestDetailPage } from '@/pages/technician/TechnicianRequestDetailPage';
import { TechnicianRequestsPage } from '@/pages/technician/TechnicianRequestsPage';
import { LandingRoute, LoginRoute, RegisterRoute, ServicesRoute, TechnicianRoute } from './publicRoutes';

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
            <Route path="/client" element={<ClientDashboardPage />} />
            <Route path="/client/profile" element={<ClientProfilePage />} />
            <Route path="/client/requests" element={<ClientRequestsPage />} />
            <Route path="/client/requests/new" element={<NewRequestPage />} />
            <Route path="/client/requests/:id" element={<ClientRequestDetailPage />} />
          </Route>
        </Route>

        {/* Technician routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['TECHNICIAN']} />}>
          <Route element={<DashboardLayout role="TECHNICIAN" />}>
            <Route path="/technician" element={<TechnicianDashboardPage />} />
            <Route path="/technician/profile" element={<TechnicianProfilePage />} />
            <Route path="/technician/requests" element={<TechnicianRequestsPage />} />
            <Route path="/technician/requests/:id" element={<TechnicianRequestDetailPage />} />
          </Route>
        </Route>

        {/* Admin routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
          <Route element={<DashboardLayout role="ADMIN" />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
            <Route path="/admin/requests" element={<AdminRequestsPage />} />
          </Route>
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
