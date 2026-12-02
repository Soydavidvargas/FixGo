import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AppRouter } from '@/app/router';
import { AuthContext, DEFAULT_AUTH_VALUE, type AuthContextValue } from '@/contracts/auth.contract';
import { ApiFailure } from '@/lib/apiClient';

function renderAtRoute(route: string, authValue: AuthContextValue = DEFAULT_AUTH_VALUE) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[route]}>
        <AppRouter />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('Layouts, Role Guards & TRD §07 Routing', () => {
  it('renders PublicLayout with skip link and mobile menu toggle', async () => {
    const user = userEvent.setup();
    renderAtRoute('/');

    expect(screen.getByRole('link', { name: 'Ir al contenido principal' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getByRole('heading', { name: 'Tu hogar, en buenas manos.' })).toBeInTheDocument();

    const menuButton = screen.getByRole('button', { name: 'Abrir menú' });
    await user.click(menuButton);
    expect(screen.getByRole('navigation', { name: 'Menú móvil' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(menuButton).toHaveFocus();
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Menú móvil' })).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected role routes to /login', () => {
    renderAtRoute('/client');
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('redirects mismatched roles to their own home dashboard', async () => {
    renderAtRoute('/admin', {
      status: 'authenticated',
      user: {
        id: 'u1',
        name: 'Camila Cliente',
        email: 'camila@example.com',
        role: 'CLIENT',
        active: true,
      },
      refreshSession: async () => undefined,
      logout: async () => undefined,
    });

    expect(await screen.findByRole('heading', { name: 'Panel del cliente' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Acceso restringido');
  });

  it('renders role dashboard navigation and triggers logout cleanly', async () => {
    const user = userEvent.setup();
    const logout = vi.fn().mockResolvedValue(undefined);

    renderAtRoute('/technician/requests', {
      status: 'authenticated',
      user: {
        id: 't1',
        name: 'Carlos Técnico',
        email: 'carlos@example.com',
        role: 'TECHNICIAN',
        active: true,
      },
      refreshSession: async () => undefined,
      logout,
    });

    expect(
      await screen.findByRole('heading', { name: 'Solicitudes recibidas' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegación Técnico' })).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /cerrar sesión/i })[0]!);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('shows recoverable ErrorBanner and stays in dashboard when logout fails', async () => {
    const user = userEvent.setup();
    const logout = vi.fn().mockRejectedValue(new ApiFailure('network'));

    renderAtRoute('/technician/requests', {
      status: 'authenticated',
      user: {
        id: 't2',
        name: 'Lucía Técnica',
        role: 'TECHNICIAN',
        active: true,
      },
      refreshSession: async () => undefined,
      logout,
    });

    await user.click(screen.getAllByRole('button', { name: /cerrar sesión/i })[0]!);

    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Error al cerrar sesión')).toBeInTheDocument();
    const banner = screen.getByText('Error al cerrar sesión').closest('[role="alert"]');
    expect(banner).not.toBeNull();
    expect(
      within(banner as HTMLElement).getByText('No fue posible conectar con FixGo.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Solicitudes recibidas' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
  });

  it('keeps the client profile reachable from the mobile dock and marks only the current route', () => {
    render(
      <MemoryRouter initialEntries={['/client/requests/new']}>
        <DashboardLayout role="CLIENT">
          <h1>Nueva solicitud</h1>
        </DashboardLayout>
      </MemoryRouter>,
    );
    const dock = within(screen.getByRole('navigation', { name: 'Navegación móvil inferior' }));
    expect(dock.getByRole('link', { name: 'Mi perfil' })).toHaveAttribute(
      'href',
      '/client/profile',
    );
    expect(dock.getByRole('link', { name: 'Solicitar', current: 'page' })).toBeInTheDocument();
    expect(dock.getByRole('link', { name: 'Solicitudes' })).not.toHaveAttribute('aria-current');
  });

  it('renders 404 NotFoundPage on unknown routes', async () => {
    renderAtRoute('/ruta-inexistente');
    expect(await screen.findByText('Página no encontrada')).toBeInTheDocument();
  });
});
