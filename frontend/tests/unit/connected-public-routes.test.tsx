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

const requestId = '1234567890abcdef01234567';
const requestFixture = {
  id: requestId,
  clientId: '2234567890abcdef01234567',
  technicianId: '3234567890abcdef01234567',
  serviceId: '4234567890abcdef01234567',
  status: 'PENDING',
  description: 'Instalación de prueba por revisar',
  location: { departmentCode: '05', municipalityCode: '05001' },
  statusHistory: [],
};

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

it('reconcilia la cancelación rechazada porque la solicitud ya está en ejecución', async () => {
  const path = '/api/v1/requests/' + requestId;
  let changed = false;
  const send = vi.fn<typeof fetch>(async (url, options) => {
    if (url === '/api/v1/me') {
      return Response.json({ id: requestFixture.clientId, name: 'Cliente QA', role: 'CLIENT', active: true });
    }
    if (url === path + '/status' && options?.method === 'PATCH') {
      changed = true;
      return Response.json({ code: 'INVALID_STATE_TRANSITION', message: 'La solicitud ya inició.' }, { status: 409 });
    }
    if (url === path) return Response.json({ ...requestFixture, status: changed ? 'IN_PROGRESS' : 'PENDING' });
    if (String(url).includes('/technicians/')) return Response.json({ id: requestFixture.technicianId, name: 'Técnico QA' });
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/client/requests/' + requestId);
  await actor.click(await screen.findByRole('button', { name: 'Cancelar solicitud' }));
  await actor.click(screen.getByRole('button', { name: 'Sí, cancelar solicitud' }));
  expect(await screen.findByText('La solicitud ya inició.')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Cancelar solicitud' })).not.toBeInTheDocument());
  const mutations = send.mock.calls.filter(([url]) => url === path + '/status');
  expect(mutations).toHaveLength(1);
  expect(mutations[0]?.[1]?.body).toBe('{"status":"CANCELLED"}');
});

it('muestra solo solicitudes terminales al filtrar el historial técnico', async () => {
  const terminal = { ...requestFixture, id: '5234567890abcdef01234567', status: 'COMPLETED', description: 'Solicitud ya terminada' };
  const send = vi.fn<typeof fetch>(async (url) => {
    if (url === '/api/v1/me') {
      return Response.json({ id: 'qa', name: 'Técnico QA', role: 'TECHNICIAN', active: true });
    }
    if (String(url).startsWith('/api/v1/requests?')) return Response.json([requestFixture, terminal]);
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/technician/requests');
  expect(await screen.findByText(requestFixture.description)).toBeVisible();
  const filters = screen.getByRole('navigation', { name: 'Filtrar solicitudes de técnico' });
  await actor.click(within(filters).getByRole('button', { name: 'Historial' }));
  await waitFor(() => expect(screen.queryByText(requestFixture.description)).not.toBeInTheDocument());
  expect(await screen.findByText(terminal.description)).toBeVisible();
  expect(send).toHaveBeenCalledWith('/api/v1/requests?page=1&limit=100', expect.anything());
});

it('reintenta la consulta administrativa fallida sin fabricar indicadores', async () => {
  let metricsCalls = 0;
  const send = vi.fn<typeof fetch>(async (url) => {
    if (url === '/api/v1/me') {
      return Response.json({ id: 'qa', name: 'Admin QA', role: 'ADMIN', active: true });
    }
    if (url === '/api/v1/admin/metrics') {
      metricsCalls++;
      if (metricsCalls === 1) throw new TypeError('Conexión interrumpida');
      return Response.json({ activeUsers: 12 });
    }
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/admin');
  expect(await screen.findByText('No fue posible conectar con FixGo.')).toBeVisible();
  const error = screen.getByRole('alert');
  await actor.click(within(error).getByRole('button', { name: 'Reintentar' }));
  const metrics = screen.getByRole('region', { name: 'Indicadores operativos reales' });
  expect(await within(metrics).findByText('12')).toBeVisible();
  expect(within(metrics).getAllByText('—')).toHaveLength(3);
  expect(metricsCalls).toBe(2);
});

it('asigna una clave nueva a una solicitud corregida tras un rechazo explícito', async () => {
  const category = { id: '6234567890abcdef01234567', name: 'Electricidad QA', slug: 'electricidad-qa', active: true };
  const service = { id: requestFixture.serviceId, name: 'Revisión QA', categoryId: category.id, active: true };
  const technician = {
    id: requestFixture.technicianId,
    name: 'Técnico QA',
    specialtyIds: [category.id],
    departmentCode: '05',
    municipalityCode: '05001',
    available: true,
  };
  const keys: Array<string | null> = [];
  const descriptions: string[] = [];
  const send = vi.fn<typeof fetch>(async (input, options) => {
    const path = new URL(String(input), 'http://localhost').pathname;
    if (path === '/api/v1/me') return Response.json({ id: requestFixture.clientId, name: 'Cliente QA', role: 'CLIENT', active: true });
    if (path === '/api/v1/categories') return Response.json([category]);
    if (path === '/api/v1/services') return Response.json([service]);
    if (path === '/api/v1/technicians') return Response.json([technician]);
    if (path === '/api/v1/requests' && options?.method === 'POST') {
      keys.push(new Headers(options.headers).get('Idempotency-Key'));
      descriptions.push(JSON.parse(String(options.body)).description);
      if (keys.length === 1) {
        return Response.json({ code: 'TECHNICIAN_UNAVAILABLE', message: 'El técnico no está disponible.' }, { status: 409 });
      }
      return Response.json(requestFixture, { status: 201 });
    }
    return Response.json([]);
  });
  vi.stubGlobal('fetch', send);
  const actor = userEvent.setup();
  renderAt('/client/requests/new');
  await actor.click(await screen.findByRole('button', { name: category.name }));
  await screen.findByRole('option', { name: service.name });
  await actor.selectOptions(screen.getByLabelText(/servicio compatible/i), service.id);
  await actor.type(screen.getByLabelText(/describe qué necesitas/i), 'Instalación de prueba por revisar');
  await actor.selectOptions(screen.getByLabelText(/departamento/i), '05');
  await actor.selectOptions(screen.getByLabelText(/municipio/i), '05001');
  await actor.type(screen.getByLabelText(/dirección exacta/i), 'Dirección ficticia 101');
  await actor.click(await screen.findByRole('radio', { name: 'Seleccionar técnico' }));
  await actor.click(screen.getByRole('button', { name: 'Confirmar solicitud' }));
  expect(await screen.findByText('El técnico no está disponible.')).toBeVisible();
  expect(keys).toHaveLength(1);
  await actor.type(screen.getByLabelText(/describe qué necesitas/i), ' después de corregir los datos');
  await actor.click(screen.getByRole('button', { name: 'Confirmar solicitud' }));
  expect(await screen.findByText('Solicitud registrada correctamente')).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[0]).toMatch(/^[\da-f-]{36}$/i);
  expect(keys[1]).toMatch(/^[\da-f-]{36}$/i);
  expect(keys[0]).not.toBe(keys[1]);
  expect(descriptions).toEqual([
    'Instalación de prueba por revisar',
    'Instalación de prueba por revisar después de corregir los datos',
  ]);
});
