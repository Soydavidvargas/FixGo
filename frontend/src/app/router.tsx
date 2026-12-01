import { Suspense, lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '@/app/guards';
import { LoadingState } from '@/components/domain/LoadingState';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import {
  LandingRoute,
  LoginRoute,
  RegisterRoute,
  ServicesRoute,
  TechnicianRoute,
} from './publicRoutes';

const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

const ClientDashboardRoute = lazy(() =>
  import('./clientRoutes').then((m) => ({ default: m.ClientDashboardRoute })),
);
const ClientProfileRoute = lazy(() =>
  import('./clientRoutes').then((m) => ({ default: m.ClientProfileRoute })),
);
const ClientHistoryRoute = lazy(() =>
  import('./clientRoutes').then((m) => ({ default: m.ClientHistoryRoute })),
);
const ClientNewRequestRoute = lazy(() =>
  import('./clientRoutes').then((m) => ({ default: m.ClientNewRequestRoute })),
);
const ClientDetailRoute = lazy(() =>
  import('./clientRoutes').then((m) => ({ default: m.ClientDetailRoute })),
);

const TechnicianDashboardRoute = lazy(() =>
  import('./technicianRoutes').then((m) => ({ default: m.TechnicianDashboardRoute })),
);
const TechnicianProfileRoute = lazy(() =>
  import('./technicianRoutes').then((m) => ({ default: m.TechnicianProfileRoute })),
);
const TechnicianHistoryRoute = lazy(() =>
  import('./technicianRoutes').then((m) => ({ default: m.TechnicianHistoryRoute })),
);
const TechnicianDetailRoute = lazy(() =>
  import('./technicianRoutes').then((m) => ({ default: m.TechnicianDetailRoute })),
);

const AdminDashboardRoute = lazy(() =>
  import('./adminRoutes').then((m) => ({ default: m.AdminDashboardRoute })),
);
const AdminUsersRoute = lazy(() =>
  import('./adminRoutes').then((m) => ({ default: m.AdminUsersRoute })),
);
const AdminCatalogRoute = lazy(() =>
  import('./adminRoutes').then((m) => ({ default: m.AdminCatalogRoute })),
);
const AdminRequestsRoute = lazy(() =>
  import('./adminRoutes').then((m) => ({ default: m.AdminRequestsRoute })),
);

function withRouteFallback(node: ReactNode): ReactNode {
  return <Suspense fallback={<LoadingState label="Cargando vista..." rows={3} />}>{node}</Suspense>;
}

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
            <Route path="/client" element={withRouteFallback(<ClientDashboardRoute />)} />
            <Route path="/client/profile" element={withRouteFallback(<ClientProfileRoute />)} />
            <Route path="/client/requests" element={withRouteFallback(<ClientHistoryRoute />)} />
            <Route
              path="/client/requests/new"
              element={withRouteFallback(<ClientNewRequestRoute />)}
            />
            <Route path="/client/requests/:id" element={withRouteFallback(<ClientDetailRoute />)} />
          </Route>
        </Route>

        {/* Technician routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['TECHNICIAN']} />}>
          <Route element={<DashboardLayout role="TECHNICIAN" />}>
            <Route path="/technician" element={withRouteFallback(<TechnicianDashboardRoute />)} />
            <Route
              path="/technician/profile"
              element={withRouteFallback(<TechnicianProfileRoute />)}
            />
            <Route
              path="/technician/requests"
              element={withRouteFallback(<TechnicianHistoryRoute />)}
            />
            <Route
              path="/technician/requests/:id"
              element={withRouteFallback(<TechnicianDetailRoute />)}
            />
          </Route>
        </Route>

        {/* Admin routes (TRD §07) */}
        <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
          <Route element={<DashboardLayout role="ADMIN" />}>
            <Route path="/admin" element={withRouteFallback(<AdminDashboardRoute />)} />
            <Route path="/admin/users" element={withRouteFallback(<AdminUsersRoute />)} />
            <Route path="/admin/catalog" element={withRouteFallback(<AdminCatalogRoute />)} />
            <Route path="/admin/requests" element={withRouteFallback(<AdminRequestsRoute />)} />
          </Route>
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={withRouteFallback(<NotFoundPage />)} />
      </Route>
    </Routes>
  );
}
