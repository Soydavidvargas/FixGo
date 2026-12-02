import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ClipboardList, House, LayoutGrid, Menu, UserRound, X } from 'lucide-react';
import { BrandLogo } from '@/components/domain/BrandLogo';
import { useAuth } from '@/contracts/auth.contract';
import { getDefaultRouteForRole } from '@/lib/roles';
import '@/styles/premium.css';

export interface PublicLayoutProps {
  children?: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();
  const { status, user } = useAuth();
  const signedIn = status === 'authenticated' && user !== null;
  const clientNav = signedIn && user.role === 'CLIENT';
  const panel = signedIn ? getDefaultRouteForRole(user.role) : '';

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'start' });
  }, [pathname, hash]);

  const links = (onNavigate?: () => void) => (
    <>
      <NavLink end to="/" onClick={onNavigate}>
        Inicio
      </NavLink>
      <NavLink to="/services" onClick={onNavigate}>
        Servicios y técnicos
      </NavLink>
      <Link to="/#como-funciona" onClick={onNavigate}>
        Cómo funciona
      </Link>
    </>
  );

  const account = (onNavigate?: () => void) =>
    signedIn ? (
      <Link className="market-button" to={panel} onClick={onNavigate}>
        Ir a mi panel
      </Link>
    ) : (
      <>
        <Link className="market-login" to="/login" onClick={onNavigate}>
          Iniciar sesión
        </Link>
        <Link className="market-button" to="/register" onClick={onNavigate}>
          Registrarme
        </Link>
      </>
    );

  const close = () => setMobileMenuOpen(false);
  return (
    <div className={'market-shell' + (clientNav ? ' market-shell-client' : '')}>
      <a href="#main-content" className="market-skip">
        Ir al contenido principal
      </a>
      <header
        className="market-header"
        onKeyDown={(event) => {
          if (mobileMenuOpen && event.key === 'Escape') {
            close();
            menuButton.current?.focus();
          }
        }}
      >
        <div className="market-container market-header-inner">
          <BrandLogo to="/" premium />
          <nav aria-label="Navegación principal" className="market-desktop-links">
            {links()}
          </nav>
          <div className="market-desktop-account">{account()}</div>
          <button
            ref={menuButton}
            type="button"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="market-menu-button"
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" size={21} />
            ) : (
              <Menu aria-hidden="true" size={21} />
            )}
          </button>
        </div>
        <nav
          id="public-mobile-menu"
          aria-label="Menú móvil"
          className="market-container market-mobile-menu"
          hidden={!mobileMenuOpen}
        >
          {links(close)}
          {account(close)}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="market-container market-main">
        {children ?? <Outlet />}
      </main>

      <footer className="market-footer">
        <div className="market-container market-footer-inner">
          <div>
            <BrandLogo to="/" size="sm" premium />
            <p>Servicios a domicilio en Colombia.</p>
          </div>
          <nav aria-label="Enlaces del pie de página">
            <Link to="/services">Explorar servicios</Link>
            <Link to="/#como-funciona">Cómo funciona</Link>
            <Link to="/register?role=TECHNICIAN">Soy técnico</Link>
          </nav>
          <p>Tratamiento de datos personales conforme a la Ley 1581 de 2012 (Colombia).</p>
        </div>
      </footer>

      {clientNav && (
        <nav aria-label="Accesos de cliente" className="market-bottom-nav">
          <NavLink end to="/">
            <House aria-hidden="true" />
            Inicio
          </NavLink>
          <NavLink to="/services">
            <LayoutGrid aria-hidden="true" />
            Servicios
          </NavLink>
          <NavLink to="/client/requests">
            <ClipboardList aria-hidden="true" />
            Solicitudes
          </NavLink>
          <NavLink to="/client/profile">
            <UserRound aria-hidden="true" />
            Perfil
          </NavLink>
        </nav>
      )}
    </div>
  );
}
