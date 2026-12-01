import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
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
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState label="Verificando sesión..." rows={2} />
      </div>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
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
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingState label="Verificando permisos..." rows={2} />
      </div>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <>{children ?? <Outlet />}</>;
}
