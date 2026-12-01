// @vitest-environment node
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../../backend/src/app.js';
import { CategoryModel } from '../../../backend/src/models/category.model.js';
import { ServiceModel } from '../../../backend/src/models/service.model.js';
import { UserModel } from '../../../backend/src/models/user.model.js';
import { hashPassword } from '../../../backend/src/services/auth.service.js';
import {
  clearIsolatedTestDb,
  connectIsolatedTestDb,
  createTestEnv,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../../../backend/tests/helpers/mongoTestDb.js';
import { createApiClient } from '@/lib/apiClient';
import { createAuthApi } from '@/services/auth.api';
import { createCatalogApi } from '@/services/catalog.api';
import { createAdminApi } from '@/services/admin.api';
import { createProfileApi } from '@/services/profile.api';
import { createRequestsApi } from '@/services/requests.api';
import { createTechnicianApi } from '@/services/technician.api';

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
      profile: createProfileApi(client),
      requests: createRequestsApi(client),
      technician: createTechnicianApi(client),
      admin: createAdminApi(client),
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
    const app = createApp({ env, loginRateLimitMax: 30 });
    server = await new Promise<Server>((resolve) => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  }, 20_000);

  beforeEach(clearIsolatedTestDb);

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

  async function registerActor(email: string, role: 'CLIENT' | 'TECHNICIAN') {
    const browser = browserClient();
    const user = await browser.auth.register({
      email,
      name: 'Cuenta de prueba',
      password,
      role,
      consent: true,
    });
    await browser.auth.login({ email, password });
    return { ...browser, user };
  }

  it('recorre la selección manual, solicitudes, cancelación y reseña entre cliente y técnico', async () => {
    const owner = await registerActor('owner-flow@example.com', 'CLIENT');
    const outsider = await registerActor('other-flow@example.com', 'CLIENT');
    const assigned = await registerActor('technician-flow@example.com', 'TECHNICIAN');
    const category = await CategoryModel.create({
      name: 'Electricidad QA',
      slug: 'electricidad-qa',
      active: true,
      description: 'Catálogo ficticio',
    });
    await ServiceModel.create({
      categoryId: category.id,
      name: 'Revisión QA',
      active: true,
      description: 'Servicio ficticio',
    });
    const [manualCategory] = await owner.catalog.categories();
    const [service] = await owner.catalog.services(manualCategory!.id);
    expect((await owner.profile.get()).id).toBe(owner.user.id);
    expect((await owner.profile.update({ name: 'Cliente actualizado' })).name).toBe(
      'Cliente actualizado',
    );
    expect(await assigned.technician.profile()).toEqual({
      id: assigned.user.id,
      name: assigned.user.name,
    });
    const profile = {
      specialtyIds: [manualCategory!.id],
      departmentCode: '05',
      municipalityCode: '05001',
      available: true,
      bio: 'Perfil profesional ficticio',
      experienceYears: 3,
    };
    expect(await assigned.technician.update(profile)).toMatchObject({
      id: assigned.user.id,
      available: true,
    });
    const [technician] = await owner.catalog.technicians({
      categoryId: manualCategory!.id,
      departmentCode: '05',
      municipalityCode: '05001',
    });
    const draft = {
      technicianId: technician!.id,
      serviceId: service!.id,
      description: 'Revisar una instalación ficticia',
      location: {
        departmentCode: '05',
        municipalityCode: '05001',
        address: 'Dirección ficticia de QA 123',
      },
    };
    expect(() => owner.requests.create({ ...draft, description: 'Corta' })).toThrow();
    const created = await owner.requests.create(draft);
    await expect(assigned.requests.create(draft)).rejects.toMatchObject({ status: 403 });
    await expect(outsider.requests.get(created.id)).rejects.toMatchObject({ status: 404 });
    expect(await outsider.requests.list()).toEqual([]);
    expect((await owner.requests.list({ status: 'PENDING' }))[0]?.id).toBe(created.id);
    expect((await assigned.requests.list())[0]?.location).not.toHaveProperty('address');
    expect((await assigned.requests.get(created.id)).location).not.toHaveProperty('address');
    await expect(owner.requests.review(created.id, { rating: 5 })).rejects.toMatchObject({
      status: 409,
    });
    await expect(assigned.requests.updateStatus(created.id, 'COMPLETED')).rejects.toMatchObject({
      status: 409,
      detail: { code: 'INVALID_STATE_TRANSITION' },
    });
    await expect(owner.requests.updateStatus(created.id, 'ACCEPTED')).rejects.toMatchObject({
      status: 403,
    });
    const accepted = await assigned.requests.updateStatus(created.id, 'ACCEPTED');
    expect(accepted.location.address).toBe(draft.location.address);
    await assigned.technician.update({ ...profile, available: false });
    await assigned.requests.updateStatus(created.id, 'IN_PROGRESS');
    await expect(owner.requests.updateStatus(created.id, 'CANCELLED')).rejects.toMatchObject({
      status: 409,
    });
    await assigned.requests.updateStatus(created.id, 'COMPLETED');
    const reviewed = await owner.requests.review(created.id, {
      rating: 5,
      comment: 'Atención de prueba',
    });
    expect(reviewed.requestId).toBe(created.id);
    await expect(owner.requests.review(created.id, { rating: 5 })).rejects.toMatchObject({
      status: 409,
      detail: { code: 'REVIEW_ALREADY_EXISTS' },
    });
    expect(await owner.catalog.reviews(assigned.user.id)).toEqual([
      expect.objectContaining({ id: reviewed.id, rating: 5 }),
    ]);
    const [publicReview] = await owner.catalog.reviews(assigned.user.id);
    expect(publicReview).not.toHaveProperty('requestId');
    expect(publicReview).not.toHaveProperty('clientId');
    expect(
      (await owner.requests.get(created.id)).statusHistory.map(({ status }) => status),
    ).toEqual(['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED']);
    await assigned.technician.update(profile);
    const cancel = await owner.requests.create(draft);
    await assigned.requests.updateStatus(cancel.id, 'ACCEPTED');
    expect((await owner.requests.updateStatus(cancel.id, 'CANCELLED')).status).toBe('CANCELLED');
    const reject = await owner.requests.create(draft);
    const rejected = await assigned.requests.updateStatus(reject.id, 'REJECTED');
    expect(rejected.status).toBe('REJECTED');
    expect(rejected.location).not.toHaveProperty('address');
  });

  it('administra las métricas, el catálogo y los usuarios con el contrato real', async () => {
    const adminEmail = 'admin-module@example.com';
    const admin = browserClient();
    const adminUser = await UserModel.create({
      name: 'Admin QA',
      email: adminEmail,
      role: 'ADMIN',
      consentAt: new Date(),
      active: true,
      passwordHash: await hashPassword(password),
    });
    await admin.auth.login({ email: adminEmail, password });
    const client = await registerActor('managed-user@example.com', 'CLIENT');
    await expect(client.admin.metrics()).rejects.toMatchObject({ status: 403 });
    expect(Object.keys(await admin.admin.metrics()).sort()).toEqual([
      'activeUsers',
      'completedRequests',
      'pendingRequests',
      'technicians',
    ]);
    expect(await admin.admin.requests()).toEqual([]);
    expect(await admin.admin.users({ page: 1, limit: 10 })).toHaveLength(2);
    const payload = {
      name: 'Catálogo QA',
      description: 'Categoría ficticia',
      slug: 'catalogo-qa',
      active: true,
    };
    const category = await admin.admin.saveCategory(payload);
    const service = await admin.admin.saveService({
      name: 'Servicio QA',
      description: 'Servicio ficticio',
      categoryId: category.id,
      active: true,
    });
    expect(await admin.admin.categories()).toEqual([expect.objectContaining({ id: category.id })]);
    expect(await admin.admin.services()).toEqual([expect.objectContaining({ id: service.id })]);
    await admin.admin.saveService(
      {
        name: service.name,
        description: 'Servicio archivado',
        categoryId: category.id,
        active: false,
      },
      service.id,
    );
    await admin.admin.saveCategory({ ...payload, active: false }, category.id);
    expect(await client.catalog.services(category.id)).toEqual([]);
    expect((await admin.admin.categories())[0]?.active).toBe(false);
    expect((await admin.admin.services())[0]?.active).toBe(false);
    await expect(admin.admin.setActive(adminUser.id, false)).rejects.toMatchObject({
      status: 409,
      detail: { code: 'LAST_ADMIN_PROTECTED' },
    });
    expect(await admin.auth.session()).toMatchObject({ id: adminUser.id, active: true });
    await admin.admin.setActive(client.user.id, false);
    await expect(client.profile.get()).rejects.toMatchObject({ status: 401 });
    await admin.admin.setActive(client.user.id, true);
    await expect(client.auth.session()).rejects.toMatchObject({ status: 401 });
    expect(await client.auth.login({ email: client.user.email!, password })).toMatchObject({
      active: true,
    });
  });
});
