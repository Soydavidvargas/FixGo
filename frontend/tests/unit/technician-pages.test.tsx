import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type {
  CategoryDto,
  ReviewDto,
  ServiceDto,
  ServiceRequestDto,
  TechnicianProfileDto,
} from '@/contracts/types';
import { TechnicianDashboardPage } from '@/pages/technician/TechnicianDashboardPage';
import { TechnicianProfilePage } from '@/pages/technician/TechnicianProfilePage';
import { TechnicianRequestDetailPage } from '@/pages/technician/TechnicianRequestDetailPage';
import { TechnicianRequestsPage } from '@/pages/technician/TechnicianRequestsPage';

const CATEGORIES: CategoryDto[] = [
  { id: 'cat-1', name: 'Plomería', slug: 'plomeria', active: true },
  { id: 'cat-2', name: 'Electricidad', slug: 'electricidad', active: true },
];

const SERVICES: ServiceDto[] = [
  { id: 'svc-1', categoryId: 'cat-1', name: 'Cambio de grifería', active: true },
];

const TECH_PROFILE: TechnicianProfileDto = {
  id: 'tech-1',
  name: 'Carlos Mendoza',
  specialtyIds: ['cat-1'],
  departmentCode: '11',
  municipalityCode: '11001',
  available: true,
  bio: 'Técnico especializado en redes hidráulicas.',
  experienceYears: 6,
};

const PENDING_REQ: ServiceRequestDto = {
  id: 'req-10',
  clientId: 'cli-1',
  technicianId: 'tech-1',
  serviceId: 'svc-1',
  description: 'Goteo continuo en llave mezcladora del baño.',
  location: {
    departmentCode: '11',
    municipalityCode: '11001',
    address: 'Carrera 15 # 82-10 Apto 401',
  },
  status: 'PENDING',
  statusHistory: [
    { status: 'PENDING', changedBy: 'cli-1', changedAt: '2026-12-01T08:00:00.000Z' },
  ],
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
};

const ACCEPTED_REQ: ServiceRequestDto = {
  ...PENDING_REQ,
  status: 'ACCEPTED',
};

const IN_PROGRESS_REQ: ServiceRequestDto = {
  ...PENDING_REQ,
  status: 'IN_PROGRESS',
};

const REVIEWS: ReviewDto[] = [
  {
    id: 'rev-1',
    rating: 5,
    comment: 'Muy puntual y limpio al trabajar.',
    createdAt: '2026-11-30T14:00:00.000Z',
  },
];

describe('Sprint 3 Phase 3 — Technician Module Pages', () => {
  it('renders TechnicianDashboardPage with availability switch, real counts, and visible reviews', async () => {
    const user = userEvent.setup();
    const onToggleAvailability = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <TechnicianDashboardPage
          profile={TECH_PROFILE}
          requests={[PENDING_REQ, IN_PROGRESS_REQ]}
          services={SERVICES}
          reviews={REVIEWS}
          onToggleAvailability={onToggleAvailability}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Panel operativo del técnico' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reseñas visibles (1)' })).toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: /Disponibilidad para recibir solicitudes/i }));
    expect(onToggleAvailability).toHaveBeenCalledWith(false);
  });

  it('validates TechnicianProfilePage specialties and submits TechnicianUpdate payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <TechnicianProfilePage categories={CATEGORIES} onSubmit={onSubmit} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Guardar perfil profesional' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Selecciona al menos una especialidad')).toBeInTheDocument();

    await user.click(screen.getByLabelText(/Plomería/i));
    await user.selectOptions(screen.getByLabelText(/Departamento/i), '11');
    await user.selectOptions(screen.getByLabelText(/Municipio/i), '11001');
    await user.clear(screen.getByLabelText(/Años de experiencia declarada/i));
    await user.type(screen.getByLabelText(/Años de experiencia declarada/i), '5');
    await user.type(screen.getByLabelText(/Presentación profesional/i), 'Plomero certificado.');
    await user.click(screen.getByRole('button', { name: 'Guardar perfil profesional' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        specialtyIds: ['cat-1'],
        departmentCode: '11',
        municipalityCode: '11001',
        available: false,
        experienceYears: 5,
        bio: 'Plomero certificado.',
      });
    });
  });

  it('filters TechnicianRequestsPage between pending, in progress and history', async () => {
    const user = userEvent.setup();
    const completedReq: ServiceRequestDto = { ...PENDING_REQ, id: 'req-done', status: 'COMPLETED' };

    render(
      <MemoryRouter>
        <TechnicianRequestsPage requests={[PENDING_REQ, completedReq]} services={SERVICES} />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Cambio de grifería')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Historial' }));
    expect(screen.getAllByText('Cambio de grifería')).toHaveLength(1);
    expect(screen.getByText('Finalizada')).toBeInTheDocument();
  });

  it('enforces address privacy before acceptance and handles state transitions in TechnicianRequestDetailPage', async () => {
    const user = userEvent.setup();
    const onTransitionStatus = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <MemoryRouter>
        <TechnicianRequestDetailPage
          request={PENDING_REQ}
          service={SERVICES[0]}
          onTransitionStatus={onTransitionStatus}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Carrera 15 # 82-10/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/La dirección exacta del cliente permanece protegida hasta que aceptes/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aceptar solicitud' }));
    expect(onTransitionStatus).toHaveBeenCalledWith('req-10', 'ACCEPTED');

    rerender(
      <MemoryRouter>
        <TechnicianRequestDetailPage
          request={ACCEPTED_REQ}
          service={SERVICES[0]}
          onTransitionStatus={onTransitionStatus}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Dirección del servicio: Carrera 15 # 82-10 Apto 401/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Iniciar trabajo' }));
    expect(onTransitionStatus).toHaveBeenCalledWith('req-10', 'IN_PROGRESS');

    rerender(
      <MemoryRouter>
        <TechnicianRequestDetailPage
          request={IN_PROGRESS_REQ}
          service={SERVICES[0]}
          onTransitionStatus={onTransitionStatus}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Finalizar trabajo' }));
    expect(
      screen.getByRole('heading', { name: '¿Marcar trabajo como finalizado?' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sí, finalizar trabajo' }));
    expect(onTransitionStatus).toHaveBeenCalledWith('req-10', 'COMPLETED');
  });
});
