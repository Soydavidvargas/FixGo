import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { BrandLogo } from '@/components/domain/BrandLogo';
import { ConfirmDialog } from '@/components/domain/ConfirmDialog';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { RequestStatusBadge } from '@/components/domain/RequestStatusBadge';
import { Button } from '@/components/ui/button';
import type { RequestStatus } from '@/contracts/types';
import { getFrontendEnv } from '@/lib/env';

describe('FixGo Design System & Domain Components', () => {
  it('renders BrandLogo with accessible link and subtitle', () => {
    render(
      <MemoryRouter>
        <BrandLogo subtitle="Cliente" />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /fixgo inicio/i });
    expect(link).toHaveAttribute('href', '/');
    expect(screen.getByText('Cliente')).toBeInTheDocument();
  });

  it('renders all six OpenAPI request status badges in Spanish', () => {
    const statuses: Array<[RequestStatus, string]> = [
      ['PENDING', 'Pendiente'],
      ['ACCEPTED', 'Aceptada'],
      ['IN_PROGRESS', 'En progreso'],
      ['COMPLETED', 'Finalizada'],
      ['REJECTED', 'Rechazada'],
      ['CANCELLED', 'Cancelada'],
    ];

    render(
      <div>
        {statuses.map(([status]) => (
          <RequestStatusBadge key={status} status={status} />
        ))}
      </div>,
    );

    for (const [, label] of statuses) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('renders ErrorBanner with retry action and accessible alert role', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ErrorBanner
        error={{ code: 'NETWORK_ERROR', message: 'Sin conexión con el servidor' }}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión con el servidor');
    expect(screen.getByRole('alert')).toHaveTextContent('NETWORK_ERROR');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders EmptyState and LoadingState cleanly', () => {
    render(
      <div>
        <EmptyState
          title="Sin solicitudes"
          description="Aún no has registrado servicios."
          action={<Button>Solicitar servicio</Button>}
        />
        <LoadingState label="Cargando catálogo..." rows={2} />
      </div>,
    );

    expect(screen.getByText('Sin solicitudes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Solicitar servicio' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando catálogo...');
  });

  it('handles ConfirmDialog confirm and keyboard Escape', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="¿Cancelar solicitud?"
        description="Esta acción no elimina el historial."
        confirmLabel="Confirmar cancelación"
        destructive
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('resolves public env defaults without requiring private variables', () => {
    expect(getFrontendEnv().apiBaseUrl).toBe('/api/v1');
  });
});
