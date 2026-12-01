import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type {
  AuthUser,
  CategoryDto,
  ServiceDto,
  ServiceRequestDto,
  TechnicianDto,
} from '@/contracts/types';
import { ClientDashboardPage } from '@/pages/client/ClientDashboardPage';
import { ClientProfilePage } from '@/pages/client/ClientProfilePage';
import { ClientRequestDetailPage } from '@/pages/client/ClientRequestDetailPage';
import { ClientRequestsPage } from '@/pages/client/ClientRequestsPage';
import { NewRequestPage } from '@/pages/client/NewRequestPage';

const CLIENT_USER: AuthUser = {
  id: 'cli-1',
  name: 'Camila Torres',
  email: 'camila@example.com',
  role: 'CLIENT',
  active: true,
};

const CATEGORIES: CategoryDto[] = [
  {
    id: 'cat-1',
    name: 'Plomería',
    slug: 'plomeria',
    description: 'Fugas y tuberías',
    active: true,
  },
  { id: 'cat-2', name: 'Electricidad', slug: 'electricidad', active: true },
];

const SERVICES: ServiceDto[] = [
  { id: 'svc-1', categoryId: 'cat-1', name: 'Reparación de fugas', active: true },
  { id: 'svc-2', categoryId: 'cat-2', name: 'Revisión de tablero', active: true },
];

const TECHNICIANS: TechnicianDto[] = [
  {
    id: 'tech-1',
    name: 'Carlos Mendoza',
    specialtyIds: ['cat-1'],
    departmentCode: '11',
    municipalityCode: '11001',
    available: true,
    bio: 'Especialista hidráulico.',
  },
];

const PENDING_REQUEST: ServiceRequestDto = {
  id: 'req-1',
  clientId: 'cli-1',
  technicianId: 'tech-1',
  serviceId: 'svc-1',
  description: 'Fuga constante debajo del lavaplatos de la cocina.',
  location: {
    departmentCode: '11',
    municipalityCode: '11001',
    address: 'Calle 45 # 18-24',
  },
  status: 'PENDING',
  statusHistory: [{ status: 'PENDING', changedBy: 'cli-1', changedAt: '2026-12-01T08:00:00.000Z' }],
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
};

const COMPLETED_REQUEST: ServiceRequestDto = {
  ...PENDING_REQUEST,
  id: 'req-2',
  status: 'COMPLETED',
  statusHistory: [
    { status: 'PENDING', changedBy: 'cli-1', changedAt: '2026-12-01T08:00:00.000Z' },
    { status: 'COMPLETED', changedBy: 'tech-1', changedAt: '2026-12-01T10:00:00.000Z' },
  ],
};

describe('Sprint 3 Phase 2 — Client Module Pages', () => {
  it('renders ClientDashboardPage with real derived counts and no invented metrics when unloaded', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ClientDashboardPage user={CLIENT_USER} categories={CATEGORIES} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Panel del cliente' })).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(3);

    rerender(
      <MemoryRouter>
        <ClientDashboardPage
          user={CLIENT_USER}
          categories={CATEGORIES}
          services={SERVICES}
          requests={[PENDING_REQUEST, COMPLETED_REQUEST]}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Reparación de fugas')).toHaveLength(2);
    expect(screen.queryAllByText('—')).toHaveLength(0);
  });

  it('validates ClientProfilePage and submits updated name', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <ClientProfilePage user={CLIENT_USER} onSubmit={onSubmit} />
      </MemoryRouter>,
    );

    const input = screen.getByLabelText(/nombre completo/i);
    await user.clear(input);
    await user.type(input, 'A');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/al menos 2 caracteres/i)).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'Camila Andrea Torres');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Camila Andrea Torres' });
  });

  it('filters ClientRequestsPage by status cleanly', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ClientRequestsPage
          requests={[PENDING_REQUEST, COMPLETED_REQUEST]}
          services={SERVICES}
          technicians={TECHNICIANS}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Reparación de fugas')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Finalizadas' }));
    expect(screen.getAllByText('Reparación de fugas')).toHaveLength(1);
    expect(screen.getByText('Finalizada')).toBeInTheDocument();
  });

  it('supports manual category selection, privacy notice, and full submission in NewRequestPage', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/client/requests/new']}>
        <NewRequestPage
          categories={CATEGORIES}
          services={SERVICES}
          technicians={TECHNICIANS}
          onSubmit={onSubmit}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Selección manual de especialidad activa/i)).toBeInTheDocument();
    expect(
      screen.getByText(/solo se revela al técnico después de que acepte/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Plomería/i }));
    await user.selectOptions(screen.getByLabelText(/Servicio compatible/i), 'svc-1');
    await user.type(
      screen.getByLabelText(/Describe qué necesitas reparar/i),
      'Fuga fuerte debajo del lavaplatos principal.',
    );
    await user.selectOptions(screen.getByLabelText(/Departamento/i), '11');
    await user.selectOptions(screen.getByLabelText(/Municipio/i), '11001');
    await user.type(screen.getByLabelText(/Dirección exacta/i), 'Calle 45 # 18-24');
    await user.click(screen.getByRole('radio', { name: /Seleccionar técnico/i }));
    await user.click(screen.getByRole('button', { name: 'Confirmar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        categoryId: 'cat-1',
        serviceId: 'svc-1',
        technicianId: 'tech-1',
        description: 'Fuga fuerte debajo del lavaplatos principal.',
        departmentCode: '11',
        municipalityCode: '11001',
        address: 'Calle 45 # 18-24',
      });
    });
    await user.click(screen.getByRole('button', { name: /Electricidad/i }));
    expect(screen.getByLabelText(/Servicio compatible/i)).toHaveValue('');
    expect(screen.queryByRole('radio', { name: 'Seleccionado' })).not.toBeInTheDocument();
  });

  it('handles cancellation with ConfirmDialog and 1-5 review submission in ClientRequestDetailPage', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn().mockResolvedValue(undefined);
    const onSubmitReview = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <MemoryRouter>
        <ClientRequestDetailPage
          request={PENDING_REQUEST}
          service={SERVICES[0]}
          technician={TECHNICIANS[0]}
          onCancel={onCancel}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar solicitud' }));
    expect(screen.getByRole('heading', { name: '¿Cancelar esta solicitud?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar solicitud' }));
    expect(onCancel).toHaveBeenCalledWith('req-1');

    rerender(
      <MemoryRouter>
        <ClientRequestDetailPage
          request={COMPLETED_REQUEST}
          service={SERVICES[0]}
          technician={TECHNICIANS[0]}
          onSubmitReview={onSubmitReview}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('radio', { name: '5 estrellas' }));
    await user.type(screen.getByLabelText(/Comentario opcional/i), 'Excelente trabajo.');
    await user.click(screen.getByRole('button', { name: 'Enviar calificación' }));

    await waitFor(() => {
      expect(onSubmitReview).toHaveBeenCalledWith('req-2', {
        rating: 5,
        comment: 'Excelente trabajo.',
      });
    });
  });
});
