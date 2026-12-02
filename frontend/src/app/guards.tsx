import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { useAuth } from '@/contracts/auth.contract';
import type { UserRole } from '@/contracts/types';
import { getDefaultRouteForRole } from '@/lib/roles';

export interface ProtectedRouteProps {
  children?: ReactNode;
}

/**
 * UX-only route guard requiring an authenticated session.
 * Backend remains authoritative for 401/403 enforcement.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, user, error, refreshSession } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <main className="premium-session mx-auto max-w-3xl px-4 py-12">
        <LoadingState label="Verificando sesión..." rows={2} />
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="premium-session mx-auto max-w-2xl px-4 py-12">
        <ErrorBanner
          title="No pudimos verificar tu sesión"
          error={error ?? 'Error temporal al comprobar tu sesión.'}
          onRetry={() => void refreshSession()}
        />
      </main>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <>{children ?? <Outlet />}</>;
}

export interface RoleRouteProps {
  allowedRoles: UserRole[];
  children?: ReactNode;
}

/**
 * UX-only role guard redirecting mismatched roles to their respective home dashboard.
 */
export function RoleRoute({ allowedRoles, children }: RoleRouteProps) {
  const { status, user, error, refreshSession } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <main className="premium-session mx-auto max-w-3xl px-4 py-12">
        <LoadingState label="Verificando permisos..." rows={2} />
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="premium-session mx-auto max-w-2xl px-4 py-12">
        <ErrorBanner
          title="No pudimos verificar tus permisos"
          error={error ?? 'Error temporal al comprobar tu sesión.'}
          onRetry={() => void refreshSession()}
        />
      </main>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate to={getDefaultRouteForRole(user.role)} replace state={{ accessDenied: true }} />
    );
  }

  return <>{children ?? <Outlet />}</>;
}
