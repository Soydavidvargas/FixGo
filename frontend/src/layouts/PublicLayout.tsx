import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/domain/BrandLogo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contracts/auth.contract';
import { getDefaultRouteForRole } from '@/lib/roles';
import { cn } from '@/lib/utils';

export interface PublicLayoutProps {
  children?: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { status, user } = useAuth();
  const isAuthenticated = status === 'authenticated' && user !== null;

  return (
    <div className="flex min-h-screen flex-col bg-background text-on-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-on-primary"
      >
        Ir al contenido principal
      </a>

      <header className="sticky top-0 z-40 border-b border-outline-variant/60 bg-surface-container-lowest/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />

          <nav aria-label="Navegación principal" className="hidden items-center gap-6 md:flex">
            <NavLink
              to="/services"
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors hover:text-primary',
                  isActive ? 'text-primary font-semibold' : 'text-on-surface-variant',
                )
              }
            >
              Servicios y técnicos
            </NavLink>
            <Link
              to="/#como-funciona"
              className="text-sm font-medium text-on-surface-variant transition-colors hover:text-primary"
            >
              Cómo funciona
            </Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Button asChild size="sm">
                <Link to={getDefaultRouteForRole(user.role)}>Ir a mi panel</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Iniciar sesión</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Registrarme</Link>
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-outline-variant/70 text-on-surface hover:bg-surface-container-low md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen ? (
          <nav
            id="public-mobile-menu"
            aria-label="Menú móvil"
            className="border-t border-outline-variant/60 bg-surface-container-lowest px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-2">
              <Link
                to="/services"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-on-surface hover:bg-surface-container-low"
              >
                Servicios y técnicos
              </Link>
              {isAuthenticated ? (
                <Button asChild onClick={() => setMobileMenuOpen(false)}>
                  <Link to={getDefaultRouteForRole(user.role)}>Ir a mi panel</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="secondary" onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/login">Iniciar sesión</Link>
                  </Button>
                  <Button asChild onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/register">Registrarme</Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children ?? <Outlet />}
      </main>

      <footer className="border-t border-outline-variant/60 bg-surface-container-lowest">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-on-surface-variant sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <BrandLogo to="/" size="sm" />
            <span>· Plataforma colombiana de servicios domiciliarios</span>
          </div>
          <p>Tratamiento de datos personales conforme a la Ley 1581 de 2012 (Colombia).</p>
        </div>
      </footer>
    </div>
  );
}
