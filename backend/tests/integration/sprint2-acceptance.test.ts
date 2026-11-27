import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { loadOpenApiSpec, type OpenApiDocument } from '../../src/config/openapi.js';
import { SessionModel } from '../../src/models/session.model.js';
import { UserModel } from '../../src/models/user.model.js';
import { hashPassword } from '../../src/services/auth.service.js';
import {
  clearIsolatedTestDb,
  connectIsolatedTestDb,
  createTestEnv,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../helpers/mongoTestDb.js';

const mongoUri = getIsolatedTestMongoUri();
const verifyBackendFixes = process.env['FIXGO_VERIFY_SPRINT2_BACKEND_FIXES'] === '1';
const password = 'Synthetic-audit-admin-password!';
const errorShape = {
  code: expect.any(String),
  message: expect.any(String),
  requestId: expect.any(String),
};

if (verifyBackendFixes && !mongoUri) {
  throw new Error('La revisión de correcciones requiere FIXGO_TEST_MONGODB_URI aislada');
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Se esperaba un objeto del contrato OpenAPI');
  }
  return value as Record<string, unknown>;
}

function resolveLocalObject(spec: OpenApiDocument, value: unknown): Record<string, unknown> {
  let result = asRecord(value);
  const visited = new Set<string>();
  while (typeof result['$ref'] === 'string') {
    const ref = result['$ref'];
    if (!ref.startsWith('#/') || visited.has(ref))
      throw new Error('Referencia OpenAPI no resoluble');
    visited.add(ref);
    result = ref
      .slice(2)
      .split('/')
      .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'))
      .reduce((part, key) => asRecord(part[key]), spec);
  }
  return result;
}

function registrationJson(bytes: number) {
  const prefix = '{"name":"Cuenta sintética","email":"size-audit@example.invalid","extension":"';
  const suffix = '"}';
  const padding = bytes - Buffer.byteLength(prefix + suffix, 'utf8');
  return prefix + 'é'.repeat(Math.floor(padding / 2)) + 'x'.repeat(padding % 2) + suffix;
}

describe.runIf(mongoUri !== null)('Aceptación Sprint 2: límites HTTP y administración', () => {
  let app: Express;
  let passwordHash: string;

  async function createAdmin(suffix: string) {
    const email = 'audit-admin-' + suffix + '@example.invalid';
    const user = await UserModel.create({
      email,
      name: 'Administrador de prueba',
      role: 'ADMIN',
      active: true,
      consentAt: new Date(),
      passwordHash,
    });
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    const cookies = response.headers['set-cookie'];
    const cookie = Array.isArray(cookies) ? cookies[0] : cookies;
    if (!cookie) throw new Error('Login de fixture sin cookie');
    return { id: user.id, cookie: cookie.split(';', 1)[0]!, setCookie: cookie };
  }

  function deactivate(admin: { id: string; cookie: string }) {
    return request(app)
      .patch('/api/v1/admin/users/' + admin.id + '/active')
      .set('Cookie', admin.cookie)
      .send({ active: false });
  }

  beforeAll(async () => {
    await connectIsolatedTestDb(mongoUri!);
    passwordHash = await hashPassword(password);
  }, 20_000);

  beforeEach(async () => {
    await clearIsolatedTestDb();
    app = createApp({ env: createTestEnv(mongoUri!) });
  });

  afterAll(disconnectIsolatedTestDb);

  it('preserva el último ADMIN y su sesión si la desactivación es rechazada', async () => {
    const admin = await createAdmin('only');

    const response = await deactivate(admin).expect(409);
    expect(response.body).toEqual({ ...errorShape, code: 'LAST_ADMIN_PROTECTED' });
    expect(await UserModel.findById(admin.id).orFail()).toMatchObject({ active: true });
    expect(await SessionModel.countDocuments({ userId: admin.id })).toBe(1);
    const active = await request(app).get('/api/v1/me').set('Cookie', admin.cookie).expect(200);
    expect(active.body).toMatchObject({ id: admin.id, role: 'ADMIN', active: true });
    expect(active.body).not.toHaveProperty('passwordHash');
  });

  it('emite la cookie de sesión Secure en la configuración de producción', async () => {
    app = createApp({
      env: createTestEnv(mongoUri!, {
        NODE_ENV: 'production',
        APP_ORIGIN: 'https://fixgo.example.invalid',
      }),
    });

    const admin = await createAdmin('secure');
    expect(admin.setCookie).toMatch(/(?:^|;\s*)Secure(?:;|$)/i);
    expect(admin.setCookie).toMatch(/(?:^|;\s*)HttpOnly(?:;|$)/i);
    expect(admin.setCookie).toMatch(/(?:^|;\s*)SameSite=Lax(?:;|$)/i);
  });

  it('aplica el límite de 32 KiB en bytes UTF-8 en una ruta de escritura real', async () => {
    const atLimit = registrationJson(32 * 1024);
    const overLimit = registrationJson(32 * 1024 + 1);
    expect(Buffer.byteLength(atLimit, 'utf8')).toBe(32 * 1024);
    expect(Buffer.byteLength(overLimit, 'utf8')).toBe(32 * 1024 + 1);

    const invalid = await request(app)
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send(atLimit)
      .expect(400);
    expect(invalid.body).toEqual({ ...errorShape, code: 'VALIDATION_ERROR' });

    const oversized = await request(app)
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send(overLimit)
      .expect('Content-Type', /application\/json/)
      .expect(413);
    expect(oversized.body).toEqual({ ...errorShape, code: 'PAYLOAD_TOO_LARGE' });
    expect(oversized.text).not.toContain('size-audit@example.invalid');
    expect(await UserModel.countDocuments()).toBe(0);
  });

  describe.runIf(verifyBackendFixes)(
    'Contrato de aceptación de las correcciones de Antigravity',
    () => {
      it('conserva un ADMIN y su sesión ante dos cambios autorizados concurrentes', async () => {
        const admins = [await createAdmin('first'), await createAdmin('second')];
        const responses = await Promise.all(admins.map(deactivate));
        expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);

        await disconnectIsolatedTestDb();
        await connectIsolatedTestDb(mongoUri!);
        const active = await UserModel.find({ role: 'ADMIN', active: true }).lean();
        expect(active).toHaveLength(1);
        const survivor = admins.find(({ id }) => id === active[0]?._id.toString());
        const inactive = admins.find(({ id }) => id !== survivor?.id);
        if (!survivor || !inactive) throw new Error('No se preservó el estado de los dos fixtures');

        expect(await UserModel.findById(inactive.id).orFail()).toMatchObject({ active: false });
        expect(await SessionModel.countDocuments({ userId: survivor.id })).toBe(1);
        expect(await SessionModel.countDocuments({ userId: inactive.id })).toBe(0);
        await request(app).get('/api/v1/me').set('Cookie', survivor.cookie).expect(200);
        await request(app).get('/api/v1/me').set('Cookie', inactive.cookie).expect(401);
      });

      it('rechaza municipios inexistentes aunque coincida el prefijo departamental', async () => {
        const endpoint = '/api/v1/technicians';
        await request(app)
          .get(endpoint)
          .query({ departmentCode: '11', municipalityCode: '11001' })
          .expect(200);
        for (const query of [
          { departmentCode: '11', municipalityCode: '11999' },
          { departmentCode: '05', municipalityCode: '11001' },
        ]) {
          const rejected = await request(app).get(endpoint).query(query).expect(400);
          expect(rejected.body).toEqual({ ...errorShape, code: 'VALIDATION_ERROR' });
        }
      });

      it('declara HTTP 413 y el esquema Error para las operaciones con cuerpo JSON', () => {
        const spec = loadOpenApiSpec();
        const paths = asRecord(spec['paths']);
        const operations: string[] = [];

        for (const [path, item] of Object.entries(paths)) {
          for (const [method, rawOperation] of Object.entries(asRecord(item))) {
            if (!['post', 'put', 'patch', 'delete'].includes(method)) continue;
            const body = asRecord(rawOperation)['requestBody'];
            if (!body) continue;
            const media = asRecord(resolveLocalObject(spec, body)['content']);
            if (!media['application/json']) continue;
            const operation = method.toUpperCase() + ' ' + path;
            operations.push(operation);

            const responses = asRecord(asRecord(rawOperation)['responses']);
            expect(responses['413'], operation).toBeDefined();
            const response = resolveLocalObject(spec, responses['413']);
            const json = asRecord(asRecord(response['content'])['application/json']);
            const schema = resolveLocalObject(spec, json['schema']);
            expect(schema, operation).toMatchObject({
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
              },
              required: expect.arrayContaining(['code', 'message']),
            });
          }
        }

        expect(operations).toContain('POST /auth/register');
        expect(operations).toContain('POST /recommendations');
      });
    },
  );
});
