import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ConnectedApp } from '@/app/App';

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

function renderAt(path: string) {
  window.history.replaceState(null, '', path);
  return render(<ConnectedApp />);
}

it('conecta el formulario de login con la sesión y reanuda la ruta protegida del rol', async () => {
  const send = vi.fn<typeof fetch>(async (url) => {
    if (url === '/api/v1/me') return Response.json({}, { status: 401 });
    if (url === '/api/v1/auth/login') {
      return Response.json({ id: 'qa', name: 'Cuenta QA', active: true, role: 'CLIENT' });
    }
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/client/requests');
  await actor.type(await screen.findByLabelText(/correo electrónico/i), 'qa@example.com');
  await actor.type(screen.getByLabelText(/^contraseña/i), 'fixture-password');
  await actor.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  expect(await screen.findByRole('heading', { name: 'Mis solicitudes' })).toBeVisible();
  expect(send).toHaveBeenCalledWith(
    '/api/v1/auth/login',
    expect.objectContaining({
      credentials: 'include',
      method: 'POST',
      body: '{"email":"qa@example.com","password":"fixture-password"}',
    }),
  );
});

it('reinicia el municipio al cambiar de departamento y conserva los códigos en la consulta', async () => {
  let oldSignal: AbortSignal | null | undefined;
  let releaseOld: ((response: Response) => void) | undefined;
  const send = vi.fn<typeof fetch>(async (input, options) => {
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname === '/api/v1/me') return Response.json({}, { status: 401 });
    if (
      url.pathname === '/api/v1/technicians' &&
      url.searchParams.get('municipalityCode') === '11001'
    ) {
      oldSignal = options?.signal;
      return new Promise((resolve) => {
        releaseOld = resolve;
      });
    }
    if (
      url.pathname === '/api/v1/technicians' &&
      url.searchParams.get('municipalityCode') === '05001'
    ) {
      return Response.json([
        { id: 'tech-1', name: 'Técnica QA', departmentCode: '05', municipalityCode: '05001' },
      ]);
    }
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/services?departmentCode=11&municipalityCode=11001');
  const department = await screen.findByLabelText(/departamento/i);
  await waitFor(() => expect(oldSignal).toBeDefined());
  await actor.selectOptions(department, '05');
  await waitFor(() => expect(screen.getByLabelText(/municipio/i)).toHaveValue(''));
  await actor.selectOptions(screen.getByLabelText(/municipio/i), '05001');
  expect(await screen.findByRole('heading', { name: 'Técnica QA' })).toBeVisible();
  expect(oldSignal?.aborted).toBe(true);
  await act(async () => {
    releaseOld?.(Response.json([{ id: 'old', name: 'Resultado anterior' }]));
  });
  expect(screen.queryByRole('heading', { name: 'Resultado anterior' })).not.toBeInTheDocument();
  expect(send).toHaveBeenCalledWith(
    '/api/v1/technicians?departmentCode=05&municipalityCode=05001&page=1&limit=20',
    expect.objectContaining({ credentials: 'include' }),
  );
});

it('muestra un perfil público parcial sin sugerir disponibilidad ni métricas', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (url) => {
      if (url === '/api/v1/me') return Response.json({}, { status: 401 });
      if (url === '/api/v1/technicians/tech-1')
        return Response.json({ id: 'tech-1', name: 'Técnico QA' });
      return Response.json([]);
    }),
  );
  renderAt('/technicians/tech-1');
  expect(await screen.findByRole('heading', { name: 'Técnico QA' })).toBeVisible();
  expect(screen.getByText('Ubicación aún no registrada')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Perfil profesional por completar' })).toBeDisabled();
  expect(await screen.findByText('Aún no hay reseñas públicas')).toBeVisible();
  expect(screen.queryByText(/promedio|años de experiencia/i)).not.toBeInTheDocument();
});

it('envía los campos del registro sin la confirmación local y abre el login', async () => {
  const send = vi.fn<typeof fetch>(async (url) => {
    if (url === '/api/v1/auth/register') {
      return Response.json(
        { id: 'qa', name: 'Cliente de prueba', active: true, role: 'CLIENT' },
        { status: 201 },
      );
    }
    return Response.json({}, { status: 401 });
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/register');
  await actor.type(screen.getByLabelText(/^nombre/i), 'Cliente de prueba');
  await actor.type(screen.getByLabelText(/correo electrónico/i), 'qa@example.com');
  await actor.type(screen.getByLabelText(/^contraseña/i), 'fixture-password');
  await actor.type(screen.getByLabelText(/confirmar contraseña/i), 'fixture-password');
  await actor.click(screen.getByRole('checkbox'));
  await actor.click(screen.getByRole('button', { name: 'Crear cuenta' }));
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  const register = send.mock.calls.find(([url]) => url === '/api/v1/auth/register');
  expect(JSON.parse(String(register?.[1]?.body))).toEqual({
    name: 'Cliente de prueba',
    email: 'qa@example.com',
    password: 'fixture-password',
    role: 'CLIENT',
    consent: true,
  });
});

it('mantiene la ruta protegida si falla /me y reintenta antes de mostrar el panel', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockImplementation(async () => Response.json([]))
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(
      Response.json({ id: 'qa', name: 'Cuenta QA', active: true, role: 'CLIENT' }),
    );
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/client');
  expect(await screen.findByText('No pudimos verificar tu sesión')).toBeVisible();
  expect(window.location.pathname).toBe('/client');
  await actor.click(screen.getByRole('button', { name: /reintentar/i }));
  expect(await screen.findByRole('heading', { name: 'Panel del cliente' })).toBeVisible();
  expect(send.mock.calls.filter(([url]) => url === '/api/v1/me')).toHaveLength(2);
});

it('mantiene abierto el formulario de catálogo cuando el servidor rechaza un duplicado', async () => {
  const send = vi.fn<typeof fetch>(async (url, options) => {
    if (url === '/api/v1/me') {
      return Response.json({ id: 'admin', name: 'Admin QA', role: 'ADMIN', active: true });
    }
    if (url === '/api/v1/admin/categories' && options?.method === 'POST') {
      return Response.json(
        { code: 'DUPLICATE_KEY', message: 'La categoría ya existe.' },
        { status: 409 },
      );
    }
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/admin/catalog');
  await actor.click(await screen.findByRole('button', { name: 'Nueva categoría' }));
  const dialog = within(screen.getByRole('dialog'));
  await actor.type(dialog.getByLabelText('Nombre'), 'Plomería QA');
  await actor.type(dialog.getByLabelText('Descripción'), 'Categoría de prueba');
  await actor.click(dialog.getByRole('button', { name: 'Guardar categoría' }));
  expect(await dialog.findByText('La categoría ya existe.')).toBeVisible();
  expect(dialog.getByLabelText('Nombre')).toHaveValue('Plomería QA');
  expect(send.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
});

it('la primera lectura administrativa rechazada por sesión revocada vuelve al login', async () => {
  const send = vi.fn<typeof fetch>(async (url) => {
    if (url === '/api/v1/me') {
      return Response.json({ id: 'admin', name: 'Admin QA', role: 'ADMIN', active: true });
    }
    return Response.json({ code: 'UNAUTHORIZED', message: 'Sesión revocada.' }, { status: 401 });
  });
  vi.stubGlobal('fetch', send);
  renderAt('/admin');
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Panel administrativo' })).not.toBeInTheDocument();
});
