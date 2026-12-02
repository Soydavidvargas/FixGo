import { useRef, useState, type ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ClipboardList,
  FolderKanban,
  Home,
  LogOut,
  PlusCircle,
  Search,
  UserCheck,
  UserCircle,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/domain/BrandLogo';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contracts/auth.contract';
import type { UserRole } from '@/contracts/types';
import { cn } from '@/lib/utils';
import { errorMessage } from '@/lib/apiClient';

interface NavItem {
  label: string;
  to: string;
  icon: typeof Home;
  end?: boolean;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  CLIENT: [
    { label: 'Inicio', to: '/client', icon: Home, end: true },
    { label: 'Explorar', to: '/services', icon: Search },
    { label: 'Solicitar', to: '/client/requests/new', icon: PlusCircle },
    { label: 'Solicitudes', to: '/client/requests', icon: ClipboardList },
    { label: 'Mi perfil', to: '/client/profile', icon: UserCircle },
  ],
  TECHNICIAN: [
    { label: 'Inicio', to: '/technician', icon: Home, end: true },
    { label: 'Solicitudes', to: '/technician/requests', icon: Briefcase },
    { label: 'Perfil pro', to: '/technician/profile', icon: UserCheck },
  ],
  ADMIN: [
    { label: 'Dashboard', to: '/admin', icon: Home, end: true },
    { label: 'Usuarios', to: '/admin/users', icon: Users },
    { label: 'Catálogo', to: '/admin/catalog', icon: FolderKanban },
    { label: 'Solicitudes', to: '/admin/requests', icon: ClipboardList },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  CLIENT: 'Cliente',
  TECHNICIAN: 'Técnico',
  ADMIN: 'Administrador',
};

export interface DashboardLayoutProps {
  role: UserRole;
  children?: ReactNode;
}

export function DashboardLayout({ role, children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const items = ROLE_NAV[role];
  const activeItem =
    items.find((item) => item.to === pathname) ??
    items.find((item) => !item.end && pathname.startsWith(item.to + '/'));
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setLoggingOut] = useState(false);
  const loggingOut = useRef(false);

  const handleLogout = async () => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
      void navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(errorMessage(error));
    } finally {
      loggingOut.current = false;
      setLoggingOut(false);
    }
  };

  return (
    <div className={'workbench workbench-' + role.toLowerCase()}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-on-primary"
      >
        Ir al contenido principal
      </a>

      {/* Desktop Sidebar */}
      <aside aria-label="Menú lateral" className="workbench-sidebar">
        <div className="workbench-brand">
          <BrandLogo to="/" subtitle={ROLE_LABEL[role]} premium />
        </div>

        <nav aria-label={`Navegación ${ROLE_LABEL[role]}`} className="workbench-sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item === activeItem ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
                  item === activeItem
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant/60 p-4">
          <div className="mb-3 rounded-xl bg-surface-container-low p-3">
            <p className="truncate text-sm font-semibold text-on-surface">
              {user?.name ?? ROLE_LABEL[role]}
            </p>
            <p className="truncate text-xs text-on-surface-variant">{user?.email ?? ''}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="w-full justify-start"
            disabled={isLoggingOut}
            onClick={() => void handleLogout()}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isLoggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
          </Button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="workbench-header">
          <div className="workbench-mobile-brand">
            <BrandLogo to="/" size="sm" premium />
          </div>
          <div className="workbench-role">
            <Badge variant="secondary">{ROLE_LABEL[role]}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-on-surface sm:inline">
              {user?.name ?? ROLE_LABEL[role]}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Cerrar sesión"
              disabled={isLoggingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{isLoggingOut ? 'Saliendo...' : 'Salir'}</span>
            </Button>
          </div>
        </header>

        <main id="main-content" className="workbench-main" tabIndex={-1}>
          <ErrorBanner
            error={logoutError}
            title="Error al cerrar sesión"
            onRetry={() => void handleLogout()}
            className="mb-6"
          />
          {state?.accessDenied === true && (
            <ErrorBanner
              error="Tu cuenta no tiene permiso para abrir esa sección."
              title="Acceso restringido"
              className="mb-4"
            />
          )}
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Mobile Bottom Navigation (360px+ safe) */}
      <nav aria-label="Navegación móvil inferior" className="workbench-dock">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={item === activeItem ? 'page' : undefined}
              className={cn(
                'flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors',
                item === activeItem ? 'workbench-tab-active' : 'text-on-surface-variant',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="workbench-tab-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
