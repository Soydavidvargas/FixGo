import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ServiceIllustration } from '@/components/domain/ServiceIllustration';
import { DivipolaSelector } from '@/components/domain/DivipolaSelector';
import { TechnicianCard } from '@/components/domain/TechnicianCard';
import type { CategoryDto, ReviewDto, ServiceDto, TechnicianDto } from '@/contracts/types';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ServicesCatalogPage } from '@/pages/public/ServicesCatalogPage';
import { TechnicianPublicProfilePage } from '@/pages/public/TechnicianPublicProfilePage';

const SAMPLE_CATEGORIES: CategoryDto[] = [
  {
    id: 'cat-1',
    name: 'Plomería',
    slug: 'plomeria',
    description: 'Fugas y tuberías',
    active: true,
  },
  {
    id: 'cat-2',
    name: 'Electricidad',
    slug: 'electricidad',
    description: 'Instalaciones eléctricas',
    active: true,
  },
];

const SAMPLE_SERVICES: ServiceDto[] = [
  {
    id: 'svc-1',
    categoryId: 'cat-1',
    name: 'Destape de tuberías',
    description: 'Desobstrucción doméstica',
    active: true,
  },
];

const SAMPLE_TECHNICIAN: TechnicianDto = {
  id: 'tech-1',
  name: 'Carlos Andrés Mendoza',
  specialtyIds: ['cat-1'],
  departmentCode: '11',
  municipalityCode: '11001',
  available: true,
  bio: 'Especialista hidráulico residencial.',
  experienceYears: 7,
};

const SAMPLE_REVIEWS: ReviewDto[] = [
  {
    id: 'rev-1',
    rating: 5,
    comment: 'Excelente servicio y puntualidad.',
    createdAt: '2026-11-20T12:00:00.000Z',
  },
];

describe('Sprint 3 Phase 2 — Public Module Pages & Components', () => {
  it('renders the supplied active categories and the hero search trigger', async () => {
    const user = userEvent.setup();
    const onStartSearch = vi.fn();

    render(
      <MemoryRouter>
        <LandingPage categories={SAMPLE_CATEGORIES} onStartSearch={onStartSearch} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Tu hogar, en buenas manos.' })).toBeInTheDocument();
    expect(screen.getByText('Electricidad')).toBeInTheDocument();
    expect(screen.getByText('Plomería')).toBeInTheDocument();
    expect(screen.queryByText('Mantenimiento')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Describe qué necesitas reparar'), 'Fuga en lavaplatos');
    await user.click(screen.getByRole('button', { name: 'Encontrar mi servicio' }));
    expect(onStartSearch).toHaveBeenCalledWith('Fuga en lavaplatos');
  });

  it('resets municipalityCode when departmentCode changes in DivipolaSelector', async () => {
    const user = userEvent.setup();
    const onDepartmentChange = vi.fn();
    const onMunicipalityChange = vi.fn();

    render(
      <DivipolaSelector
        departmentCode="11"
        municipalityCode="11001"
        onDepartmentChange={onDepartmentChange}
        onMunicipalityChange={onMunicipalityChange}
      />,
    );

    await user.selectOptions(screen.getByLabelText(/departamento/i), '05');
    expect(onDepartmentChange).toHaveBeenCalledWith('05');
    expect(onMunicipalityChange).toHaveBeenCalledWith('');
  });

  it('renders ServicesCatalogPage with active categories, services and TechnicianCard', async () => {
    const user = userEvent.setup();
    const onFiltersChange = vi.fn();

    render(
      <MemoryRouter>
        <ServicesCatalogPage
          categories={SAMPLE_CATEGORIES}
          services={SAMPLE_SERVICES}
          technicians={[SAMPLE_TECHNICIAN]}
          onFiltersChange={onFiltersChange}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Destape de tuberías')).toBeInTheDocument();
    expect(screen.getByText('Carlos Andrés Mendoza')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Plomería' }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      categoryId: 'cat-1',
      departmentCode: '',
      municipalityCode: '',
    });
  });

  it('filters real catalog fixtures by accent-insensitive search and clears the search', async () => {
    const user = userEvent.setup();
    const electricity: ServiceDto = {
      id: 'svc-2',
      categoryId: 'cat-2',
      name: 'Instalación de luminarias',
      active: true,
    };

    render(
      <MemoryRouter initialEntries={['/services?q=tuberias']}>
        <ServicesCatalogPage
          categories={SAMPLE_CATEGORIES}
          services={[...SAMPLE_SERVICES, electricity]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Destape de tuberías' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: electricity.name })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByRole('heading', { name: electricity.name })).toBeVisible();
    const search = screen.getByRole('searchbox', { name: /buscar por nombre/i });
    await user.type(search, 'electricidad');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.queryByRole('heading', { name: 'Destape de tuberías' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /solicitar este servicio: instalación de luminarias/i }),
    ).toHaveAttribute('href', '/client/requests/new?categoryId=cat-2&serviceId=svc-2');
  });

  it('draws a distinct local illustration for every published seed service', () => {
    const names = [
      'Luminarias',
      'Tomacorrientes',
      'Fallas eléctricas',
      'Mantenimiento eléctrico',
      'Fugas',
      'Grifería',
      'Destape de tuberías',
      'Sanitarios',
      'Pintura',
      'Montaje de muebles',
      'Puertas',
      'Mantenimiento general',
    ];
    const { container } = render(
      <>
        {names.map((name) => (
          <ServiceIllustration key={name} name={name} />
        ))}
      </>,
    );
    const illustrations = [...container.querySelectorAll('svg')];
    expect(illustrations).toHaveLength(12);
    expect(
      new Set(illustrations.map((item) => item.querySelector('path')?.getAttribute('d'))).size,
    ).toBe(12);
    expect(illustrations.every((item) => item.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('renders TechnicianCard and TechnicianPublicProfilePage without private fields', () => {
    render(
      <MemoryRouter>
        <TechnicianCard technician={SAMPLE_TECHNICIAN} categories={SAMPLE_CATEGORIES} />
        <TechnicianPublicProfilePage
          technician={SAMPLE_TECHNICIAN}
          categories={SAMPLE_CATEGORIES}
          reviews={SAMPLE_REVIEWS}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { name: 'Carlos Andrés Mendoza' })).toHaveLength(2);
    expect(screen.getByText(/Excelente servicio y puntualidad/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Solicitar servicio con este técnico/i }),
    ).toHaveAttribute('href', '/client/requests/new?technicianId=tech-1');
  });

  it('validates LoginPage inputs, password visibility toggle, and submits cleanly', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <LoginPage onSubmit={onSubmit} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));
    expect(screen.getByText('Ingresa un correo electrónico válido')).toBeInTheDocument();

    const pwdInput = screen.getByLabelText(/contraseña/i, { selector: 'input' });
    expect(pwdInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(pwdInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/correo electrónico/i), 'cliente@example.com');
    await user.type(pwdInput, 'ClaveSegura2026!');
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'cliente@example.com',
      password: 'ClaveSegura2026!',
    });
  });

  it('enforces role restriction (CLIENT/TECHNICIAN) and Ley 1581 consent in RegisterPage', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <RegisterPage onSubmit={onSubmit} />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/administrador/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /técnico especialista/i }));
    await user.type(screen.getByLabelText(/nombre completo/i), 'Laura Gómez');
    await user.type(screen.getByLabelText(/correo electrónico/i), 'laura@example.com');
    await user.type(
      screen.getByLabelText(/^contraseña/i, { selector: 'input' }),
      'ClaveSegura2026!',
    );
    await user.type(screen.getByLabelText(/confirmar contraseña/i), 'ClaveSegura2026!');

    // Submit without consent -> blocked
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Debes aceptar la política de tratamiento de datos/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Laura Gómez',
      email: 'laura@example.com',
      password: 'ClaveSegura2026!',
      role: 'TECHNICIAN',
      consent: true,
    });
  });

  it('handles minimal OpenAPI DTOs without invented metrics when optional fields are omitted', () => {
    const minimalTech: TechnicianDto = {
      id: 'tech-min',
      name: 'Diana Marcela Ruiz',
    };
    const minimalCategories: CategoryDto[] = [
      {
        id: 'cat-min',
        name: 'Pintura',
        slug: 'pintura',
        active: true,
      },
    ];
    const minimalServices: ServiceDto[] = [
      {
        id: 'svc-min',
        categoryId: 'cat-min',
        name: 'Pintura interior',
        active: true,
      },
    ];
    const minimalReviews: ReviewDto[] = [
      {
        id: 'rev-min',
        rating: 4,
      },
    ];

    render(
      <MemoryRouter>
        <ServicesCatalogPage
          categories={minimalCategories}
          services={minimalServices}
          technicians={[minimalTech]}
        />
        <TechnicianPublicProfilePage
          technician={minimalTech}
          categories={minimalCategories}
          reviews={minimalReviews}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Diana Marcela Ruiz')).toHaveLength(2);
    expect(screen.getByText('Ubicación no registrada')).toBeInTheDocument();
    expect(screen.getByText('Ubicación aún no registrada')).toBeInTheDocument();
    expect(screen.getAllByText('Perfil por completar')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Perfil profesional por completar' })).toBeDisabled();
    expect(screen.getByRole('heading', { name: 'Reseñas mostradas (1)' })).toBeInTheDocument();
    expect(screen.getByText('Servicio disponible bajo solicitud en FixGo.')).toBeInTheDocument();
  });
});
