import { useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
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
  const items = ROLE_NAV[role];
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
    <div className="flex min-h-screen bg-background text-on-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-on-primary"
      >
        Ir al contenido principal
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Menú lateral"
        className="hidden w-64 shrink-0 flex-col border-r border-outline-variant/60 bg-surface-container-lowest lg:flex"
      >
        <div className="flex h-16 items-center border-b border-outline-variant/60 px-5">
          <BrandLogo to="/" subtitle={ROLE_LABEL[role]} />
        </div>

        <nav aria-label={`Navegación ${ROLE_LABEL[role]}`} className="flex-1 space-y-1 p-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end ?? false}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-lowest/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <BrandLogo to="/" size="sm" />
          </div>
          <div className="hidden items-center gap-2 lg:flex">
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

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8"
        >
          <ErrorBanner
            error={logoutError}
            title="Error al cerrar sesión"
            onRetry={() => void handleLogout()}
            className="mb-6"
          />
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Mobile Bottom Navigation (360px+ safe) */}
      <nav
        aria-label="Navegación móvil inferior"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-outline-variant/70 bg-surface-container-lowest px-1 py-1.5 lg:hidden"
      >
        {items.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end ?? false}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-primary font-semibold' : 'text-on-surface-variant',
                )
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-16 truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
