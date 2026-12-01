// @vitest-environment node
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../../backend/src/app.js';
import { CategoryModel } from '../../../backend/src/models/category.model.js';
import { ServiceModel } from '../../../backend/src/models/service.model.js';
import { UserModel } from '../../../backend/src/models/user.model.js';
import { hashPassword } from '../../../backend/src/services/auth.service.js';
import {
  connectIsolatedTestDb,
  createTestEnv,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../../../backend/tests/helpers/mongoTestDb.js';
import { createApiClient } from '@/lib/apiClient';
import { createAuthApi } from '@/services/auth.api';
import { createCatalogApi } from '@/services/catalog.api';

const mongoUri = getIsolatedTestMongoUri();
if (process.env['FIXGO_REQUIRE_FRONTEND_BACKEND_TESTS'] === '1' && !mongoUri) {
  throw new Error('Se requiere una base MongoDB aislada para estas pruebas.');
}

const origin = 'http://localhost:5173';
const password = 'Fixgo-QA-fixture-110!';

describe.runIf(mongoUri !== null)('frontend y API real con MongoDB aislado', () => {
  let server: Server | undefined;
  let base: string;

  function browserClient() {
    let cookie = '';
    let lastSetCookie = '';
    const client = createApiClient(base, async (url, options) => {
      expect(options?.credentials).toBe('include');
      const headers = new Headers(options?.headers);
      headers.set('Origin', origin);
      if (cookie) headers.set('Cookie', cookie);
      const response = await fetch(url, { ...options, headers });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) {
        lastSetCookie = setCookie;
        cookie = setCookie.split(';', 1)[0] ?? '';
      }
      return response;
    });
    return {
      client,
      auth: createAuthApi(client),
      catalog: createCatalogApi(client),
      get cookie() {
        return cookie;
      },
      get lastSetCookie() {
        return lastSetCookie;
      },
    };
  }

  beforeAll(async () => {
    await connectIsolatedTestDb(mongoUri!);
    const env = createTestEnv(mongoUri!, {
      GEMINI_ENABLED: 'false',
      GEMINI_API_KEY: '',
      GEMINI_MODEL: '',
      APP_ORIGIN: origin,
    });
    const app = createApp({ env });
    server = await new Promise<Server>((resolve) => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  }, 20_000);

  afterAll(async () => {
    if (server)
      await new Promise<void>((resolve, reject) => {
        server!.close((error) => (error ? reject(error) : resolve()));
      });
    await disconnectIsolatedTestDb();
  });

  it('registra al cliente, recupera su sesión HttpOnly, aplica roles y revoca la cookie al salir', async () => {
    const browser = browserClient();
    const email = 'auth-client@example.com';
    const user = await browser.auth.register({
      email,
      name: 'Cliente QA',
      password,
      role: 'CLIENT',
      consent: true,
    });
    expect(user.role).toBe('CLIENT');
    await expect(browser.auth.session()).rejects.toMatchObject({ status: 401 });
    await expect(browser.auth.login({ email, password })).resolves.toMatchObject({ id: user.id });
    expect(browser.lastSetCookie).toMatch(/\bHttpOnly\b/i);
    expect(browser.lastSetCookie).toMatch(/SameSite=Lax/i);
    expect(await browser.auth.session()).toMatchObject({ id: user.id, active: true });
    const manual = await browser.client.request('/recommendations', {
      method: 'POST',
      body: { description: 'Necesito revisar una tubería de la cocina' },
      session: 'protected',
      decode: (data) => data,
    });
    expect(manual).toMatchObject({ categoryId: null, needsClarification: true });
    await expect(
      browser.client.request('/admin/metrics', { session: 'protected', decode: (data) => data }),
    ).rejects.toMatchObject({ status: 403 });
    const oldCookie = browser.cookie;
    await expect(browser.auth.logout()).resolves.toBeUndefined();
    const replay = await fetch(`${base}/me`, { headers: { Cookie: oldCookie } });
    expect(replay.status).toBe(401);
    await expect(browser.auth.session()).rejects.toMatchObject({ status: 401 });
  });

  it('carga solo catálogo activo y busca técnicos por localidad, conservando id y campos ausentes', async () => {
    const browser = browserClient();
    const email = 'public-tech@example.com';
    const actor = await browser.auth.register({
      email,
      name: 'Técnico QA',
      password,
      role: 'TECHNICIAN',
      consent: true,
    });
    expect(await browser.catalog.technician(actor.id)).toEqual({ id: actor.id, name: actor.name });
    const category = await CategoryModel.create({
      slug: 'qa-plomeria',
      name: 'Plomería QA',
      active: true,
      description: 'Catálogo ficticio',
    });
    const inactive = await CategoryModel.create({
      slug: 'qa-inactive',
      name: 'Inactiva QA',
      active: false,
      description: 'Categoría de prueba',
    });
    const [service] = await ServiceModel.create([
      {
        categoryId: category._id,
        name: 'Tuberías QA',
        active: true,
        description: 'Servicio ficticio',
      },
      { categoryId: inactive._id, name: 'Oculto QA', active: true, description: 'Servicio oculto' },
    ]);
    expect((await browser.catalog.categories()).map(({ id }) => id)).toEqual([category.id]);
    expect((await browser.catalog.services(category.id)).map(({ id }) => id)).toEqual([
      service!.id,
    ]);
    expect(await browser.catalog.services(inactive.id)).toEqual([]);

    await browser.auth.login({ email, password });
    await browser.client.request('/technicians/me', {
      method: 'PUT',
      body: {
        specialtyIds: [category.id],
        departmentCode: '05',
        municipalityCode: '05001',
        available: true,
        bio: 'Perfil técnico ficticio',
        experienceYears: 2,
      },
      session: 'protected',
      decode: (data) => data,
    });
    const result = await browser.catalog.technicians({
      categoryId: category.id,
      departmentCode: '05',
      municipalityCode: '05001',
    });
    expect(result).toEqual([expect.objectContaining({ id: actor.id, municipalityCode: '05001' })]);
    expect(result[0]).not.toHaveProperty('userId');
    expect(result[0]).not.toHaveProperty('ratingAverage');
    expect(result[0]).not.toHaveProperty('reviewCount');
    expect(
      await browser.catalog.technicians({ departmentCode: '11', municipalityCode: '11001' }),
    ).toEqual([]);
    await expect(
      browser.catalog.technicians({ departmentCode: '05', municipalityCode: '11999' }),
    ).rejects.toMatchObject({ status: 400 });
    expect(await browser.catalog.reviews(actor.id)).toEqual([]);
  });

  it('la API invalida la sesión de una cuenta desactivada por un administrador', async () => {
    const browser = browserClient();
    const email = 'inactive-client@example.com';
    const actor = await browser.auth.register({
      email,
      name: 'Cliente QA',
      password,
      role: 'CLIENT',
      consent: true,
    });
    await browser.auth.login({ email, password });
    const admin = browserClient();
    const adminEmail = 'admin-fixture@example.com';
    await UserModel.create({
      name: 'Admin QA',
      email: adminEmail,
      role: 'ADMIN',
      consentAt: new Date(),
      active: true,
      passwordHash: await hashPassword(password),
    });
    await admin.auth.login({ email: adminEmail, password });
    await admin.client.request(`/admin/users/${actor.id}/active`, {
      method: 'PATCH',
      body: { active: false },
      session: 'protected',
      decode: (data) => data,
    });
    await expect(browser.auth.session()).rejects.toMatchObject({ status: 401 });
  });
});
