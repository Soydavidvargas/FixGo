import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '@/app/guards';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ServicesCatalogPage } from '@/pages/public/ServicesCatalogPage';
import { TechnicianPublicProfilePage } from '@/pages/public/TechnicianPublicProfilePage';

export function AppRouter() {
  return (
    <Routes>
      {/* Public & Auth routes (TRD §07) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/services" element={<ServicesCatalogPage />} />
        <Route path="/technicians/:id" element={<TechnicianPublicProfilePage />} />
      </Route>

      {/* Client routes (TRD §07) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['CLIENT']} />}>
          <Route element={<DashboardLayout role="CLIENT" />}>
            <Route
              path="/client"
              element={
                <PlaceholderPage
                  title="Panel del cliente"
                  description="Resumen de solicitudes recientes, categorías activas y acceso rápido a nueva solicitud."
                  phaseLabel="Fase 3 · Cliente"
                  routePath="/client"
                  stitchRef="07"
                />
              }
            />
            <Route
              path="/client/profile"
              element={
                <PlaceholderPage
                  title="Mi perfil"
                  description="Consulta y actualiza tu nombre y datos de cuenta."
                  phaseLabel="Fase 3 · Cliente"
                  routePath="/client/profile"
                  stitchRef="12"
                />
              }
            />
            <Route
              path="/client/requests"
              element={
                <PlaceholderPage
                  title="Mis solicitudes"
                  description="Historial completo, estados y seguimiento de tus servicios."
                  phaseLabel="Fase 3 · Cliente"
                  routePath="/client/requests"
                  stitchRef="13"
                />
              }
            />
            <Route
              path="/client/requests/new"
              element={
                <PlaceholderPage
                  title="Solicitar servicio"
                  description="Describe tu necesidad, confirma categoría (modo manual disponible) y selecciona técnico."
                  phaseLabel="Fase 3 · Cliente"
                  routePath="/client/requests/new"
                  stitchRef="18 / 19 / 05"
                />
              }
            />
            <Route
              path="/client/requests/:id"
              element={
                <PlaceholderPage
                  title="Detalle de solicitud"
                  description="Seguimiento de historial, cancelación previa a inicio y calificación."
                  phaseLabel="Fase 3 · Cliente"
                  routePath="/client/requests/:id"
                  stitchRef="08"
                />
              }
            />
          </Route>
        </Route>

        {/* Technician routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['TECHNICIAN']} />}>
          <Route element={<DashboardLayout role="TECHNICIAN" />}>
            <Route
              path="/technician"
              element={
                <PlaceholderPage
                  title="Panel operativo del técnico"
                  description="Disponibilidad actual, solicitudes pendientes y trabajos activos."
                  phaseLabel="Fase 4 · Técnico"
                  routePath="/technician"
                  stitchRef="20 / 21"
                />
              }
            />
            <Route
              path="/technician/profile"
              element={
                <PlaceholderPage
                  title="Perfil profesional"
                  description="Configura tus especialidades activas, municipio DIVIPOLA, experiencia y disponibilidad."
                  phaseLabel="Fase 4 · Técnico"
                  routePath="/technician/profile"
                  stitchRef="23"
                />
              }
            />
            <Route
              path="/technician/requests"
              element={
                <PlaceholderPage
                  title="Solicitudes recibidas"
                  description="Acepta, rechaza o gestiona las órdenes asignadas."
                  phaseLabel="Fase 4 · Técnico"
                  routePath="/technician/requests"
                  stitchRef="24"
                />
              }
            />
            <Route
              path="/technician/requests/:id"
              element={
                <PlaceholderPage
                  title="Detalle y ejecución de trabajo"
                  description="Progreso de solicitud, historial y dirección privada desbloqueada tras aceptación."
                  phaseLabel="Fase 4 · Técnico"
                  routePath="/technician/requests/:id"
                  stitchRef="22"
                />
              }
            />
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
