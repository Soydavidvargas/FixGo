import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '@/app/guards';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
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
            <Route
              path="/admin"
              element={
                <PlaceholderPage
                  title="Panel administrativo"
                  description="Métricas operativas reales de usuarios, técnicos y solicitudes."
                  phaseLabel="Fase 5 · Administración"
                  routePath="/admin"
                  stitchRef="02"
                />
              }
            />
            <Route
              path="/admin/users"
              element={
                <PlaceholderPage
                  title="Gestión de usuarios"
                  description="Activa o desactiva cuentas protegiendo siempre al último administrador activo."
                  phaseLabel="Fase 5 · Administración"
                  routePath="/admin/users"
                  stitchRef="03"
                />
              }
            />
            <Route
              path="/admin/catalog"
              element={
                <PlaceholderPage
                  title="Catálogo de categorías y servicios"
                  description="Administra categorías y servicios sin eliminación física de históricos."
                  phaseLabel="Fase 5 · Administración"
                  routePath="/admin/catalog"
                  stitchRef="01"
                />
              }
            />
            <Route
              path="/admin/requests"
              element={
                <PlaceholderPage
                  title="Supervisión de solicitudes"
                  description="Consulta global por estado y categoría con trazabilidad de historial."
                  phaseLabel="Fase 5 · Administración"
                  routePath="/admin/requests"
                  stitchRef="04"
                />
              }
            />
          </Route>
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
