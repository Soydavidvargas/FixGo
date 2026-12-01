import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type {
  AdminMetricsDto,
  AuthUser,
  CategoryDto,
  ServiceDto,
  ServiceRequestDto,
} from '@/contracts/types';
import { AdminCatalogPage } from '@/pages/admin/AdminCatalogPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminRequestsPage } from '@/pages/admin/AdminRequestsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';

const METRICS: AdminMetricsDto = {
  activeUsers: 42,
  technicians: 12,
  pendingRequests: 5,
  completedRequests: 28,
};

const USERS: AuthUser[] = [
  { id: 'u-1', name: 'Ana Admin', email: 'ana@fixgo.co', role: 'ADMIN', active: true },
  { id: 'u-2', name: 'Camila Cliente', email: 'camila@fixgo.co', role: 'CLIENT', active: true },
];

const CATEGORIES: CategoryDto[] = [
  {
    id: 'cat-1',
    name: 'Plomería',
    slug: 'plomeria',
    description: 'Redes hidráulicas',
    active: true,
  },
];

const SERVICES: ServiceDto[] = [
  {
    id: 'svc-1',
    categoryId: 'cat-1',
    name: 'Destape de cañerías',
    description: 'Atención residencial',
    active: true,
  },
];

const REQUESTS: ServiceRequestDto[] = [
  {
    id: 'req-admin-1',
    clientId: 'u-2',
    technicianId: 'tech-1',
    serviceId: 'svc-1',
    description: 'Obstrucción en lavadero de patio.',
    location: { departmentCode: '11', municipalityCode: '11001' },
    status: 'PENDING',
    statusHistory: [
      { status: 'PENDING', changedBy: 'u-2', changedAt: '2026-12-01T08:00:00.000Z' },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

describe('Sprint 3 Phase 4 — Admin Module Pages', () => {
  it('renders AdminDashboardPage with real metrics and dashes when metrics are null', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AdminDashboardPage metrics={null} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Panel administrativo' })).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(4);

    rerender(
      <MemoryRouter>
        <AdminDashboardPage metrics={METRICS} />
      </MemoryRouter>,
    );

    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
  });

  it('requires confirmation dialog to deactivate users including SEC-07 warning for admins', async () => {
    const user = userEvent.setup();
    const onToggleUserActive = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <AdminUsersPage users={USERS} onToggleUserActive={onToggleUserActive} />
      </MemoryRouter>,
    );

    const deactivateButtons = screen.getAllByRole('button', { name: 'Desactivar' });
    await user.click(deactivateButtons[0]!);

    expect(screen.getByRole('heading', { name: /¿Desactivar a Ana Admin\?/i })).toBeInTheDocument();
    expect(
      screen.getByText(/no queda otro administrador activo/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sí, desactivar cuenta' }));
    expect(onToggleUserActive).toHaveBeenCalledWith('u-1', false);
  });

  it('creates category with slug validation and toggles active state with ConfirmDialog', async () => {
    const user = userEvent.setup();
    const onCreateCategory = vi.fn().mockResolvedValue(undefined);
    const onToggleCategoryActive = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <AdminCatalogPage
          categories={CATEGORIES}
          services={SERVICES}
          onCreateCategory={onCreateCategory}
          onToggleCategoryActive={onToggleCategoryActive}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }));
    await user.type(screen.getByLabelText('Nombre'), 'Cerrajería Residencial');
    await user.type(screen.getByLabelText('Descripción'), 'Apertura y cambio de chapas.');
    await user.click(screen.getByRole('button', { name: 'Guardar categoría' }));

    await waitFor(() => {
      expect(onCreateCategory).toHaveBeenCalledWith({
        name: 'Cerrajería Residencial',
        slug: 'cerrajeria-residencial',
        description: 'Apertura y cambio de chapas.',
        active: true,
      });
    });

    await user.click(screen.getByRole('button', { name: 'Desactivar' }));
    expect(screen.getByRole('heading', { name: '¿Desactivar Plomería?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sí, desactivar' }));
    expect(onToggleCategoryActive).toHaveBeenCalledWith(CATEGORIES[0], false);
  });

  it('supervises global requests and expands status timeline in AdminRequestsPage', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AdminRequestsPage
          requests={REQUESTS}
          categories={CATEGORIES}
          services={SERVICES}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Destape de cañerías')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Ver historial de estados/i }));
    expect(screen.getByRole('list', { name: 'Historial de estados' })).toBeInTheDocument();
  });
});
