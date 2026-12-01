import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import yaml from 'yaml';
import { createApp } from '../../src/app.js';
import { ConflictError } from '../../src/errors/AppError.js';
import { RequestModel } from '../../src/models/request.model.js';
import { SessionModel } from '../../src/models/session.model.js';
import { UserModel } from '../../src/models/user.model.js';
import { setUserActiveAdmin } from '../../src/services/admin.service.js';
import { hashPassword } from '../../src/services/auth.service.js';
import {
  clearIsolatedTestDb,
  connectIsolatedTestDb,
  createTestEnv,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../helpers/mongoTestDb.js';

const mongoUri = getIsolatedTestMongoUri();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OPENAPI_PATH = path.resolve(__dirname, '../../../openapi.yaml');

describe.runIf(mongoUri !== null)(
  'Hardening Sprint 2: SEC-07 concurrencia ADMIN, HTTP 413 y SEC-05',
  () => {
    let env: ReturnType<typeof createTestEnv>;

    beforeAll(async () => {
      env = createTestEnv(mongoUri!);
      await connectIsolatedTestDb(mongoUri!);
    }, 20_000);

    beforeEach(async () => {
      await clearIsolatedTestDb();
    });

    afterAll(async () => {
      await disconnectIsolatedTestDb();
    });

    async function createAdminWithCookie(app: ReturnType<typeof createApp>, email: string) {
      const password = 'AdminPasswordSegura2026!';
      const passwordHash = await hashPassword(password);
      const admin = await UserModel.create({
        name: `Admin ${email}`,
        email,
        passwordHash,
        role: 'ADMIN',
        active: true,
        consentAt: new Date(),
      });
      const login = await request(app)
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      const cookie = login.headers['set-cookie']![0]!;
      return { id: admin._id.toString(), cookie };
    }

    it('SEC-07: prevents concurrent deactivation from leaving 0 active ADMIN accounts (2 admins race)', async () => {
      const app = createApp({ env });
      const adminA = await createAdminWithCookie(app, 'admin.a@example.com');
      const adminB = await createAdminWithCookie(app, 'admin.b@example.com');

      const [resA, resB] = await Promise.all([
        request(app)
          .patch(`/api/v1/admin/users/${adminA.id}/active`)
          .set('Cookie', adminB.cookie)
          .send({ active: false }),
        request(app)
          .patch(`/api/v1/admin/users/${adminB.id}/active`)
          .set('Cookie', adminA.cookie)
          .send({ active: false }),
      ]);

      expect([resA.status, resB.status].sort()).toEqual([200, 409]);
      const conflictRes = resA.status === 409 ? resA : resB;
      expect(conflictRes.body).toMatchObject({
        code: 'LAST_ADMIN_PROTECTED',
        requestId: expect.any(String),
      });

      const activeAdmins = await UserModel.countDocuments({ role: 'ADMIN', active: true });
      expect(activeAdmins).toBe(1);
    });

    it('SEC-07: guarantees at least 1 active ADMIN remains when 3 admins are deactivated concurrently', async () => {
      const app = createApp({ env });
      const admin1 = await createAdminWithCookie(app, 'admin.1@example.com');
      const admin2 = await createAdminWithCookie(app, 'admin.2@example.com');
      const admin3 = await createAdminWithCookie(app, 'admin.3@example.com');

      const results = await Promise.all([
        request(app)
          .patch(`/api/v1/admin/users/${admin1.id}/active`)
          .set('Cookie', admin2.cookie)
          .send({ active: false }),
        request(app)
          .patch(`/api/v1/admin/users/${admin2.id}/active`)
          .set('Cookie', admin3.cookie)
          .send({ active: false }),
        request(app)
          .patch(`/api/v1/admin/users/${admin3.id}/active`)
          .set('Cookie', admin1.cookie)
          .send({ active: false }),
      ]);

      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([200, 200, 409]);
      expect(await UserModel.countDocuments({ role: 'ADMIN', active: true })).toBe(1);
    });

    it('OAS-15: enforces 32 KB limit on POST endpoints with standard 413 Error payload and OpenAPI alignment', async () => {
      const app = createApp({ env });
      const oversized = JSON.stringify({
        email: 'test@example.com',
        password: 'x'.repeat(35 * 1024),
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('Content-Type', 'application/json')
        .send(oversized);

      expect(res.status).toBe(413);
      expect(Object.keys(res.body).sort()).toEqual(['code', 'message', 'requestId']);
      expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
      expect(res.body.message).not.toContain('entity.too.large');
      expect(res.body.message).not.toContain('stack');

      // OpenAPI declares 413 Error on every operation with requestBody
      const spec = yaml.parse(fs.readFileSync(OPENAPI_PATH, 'utf8')) as {
        paths: Record<
          string,
          Record<string, { requestBody?: unknown; responses: Record<string, unknown> }>
        >;
      };
      for (const methods of Object.values(spec.paths)) {
        for (const op of Object.values(methods)) {
          if (op.requestBody) {
            expect(op.responses['413']).toBeDefined();
          }
        }
      }
    });

    it('SEC-05: disables Swagger UI and OpenAPI JSON in production by default unless ENABLE_SWAGGER=true', async () => {
      const prodEnv = createTestEnv(mongoUri!, {
        NODE_ENV: 'production',
        JWT_SECRET: 'production-secret-key-at-least-32-characters-long',
      });
      const prodApp = createApp({ env: prodEnv });

      const docsRes = await request(prodApp).get('/api/v1/docs/');
      expect(docsRes.status).toBe(404);
      const jsonRes = await request(prodApp).get('/api/v1/openapi.json');
      expect(jsonRes.status).toBe(404);
    });

    it('SEC-07 (lease expired before ownership check): rejects stale operation and keeps 1 ADMIN + active session after reconnect', async () => {
      const app = createApp({ env });
      const adminA = await createAdminWithCookie(app, 'lease.a@example.com');
      const adminB = await createAdminWithCookie(app, 'lease.b@example.com');

      const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

      const staleAttempt = setUserActiveAdmin(adminA.id, false, {
        lockOptions: { ttlMs: 80, acquireTimeoutMs: 2000 },
        beforeWriteHook: async () => {
          await delay(160);
        },
      });

      await delay(95);
      const winningAttempt = setUserActiveAdmin(adminB.id, false, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });

      const [staleResult, winningResult] = await Promise.allSettled([staleAttempt, winningAttempt]);
      expect(staleResult.status).toBe('rejected');
      if (staleResult.status === 'rejected') {
        expect(staleResult.reason).toBeInstanceOf(ConflictError);
        expect((staleResult.reason as ConflictError).code).toBe('ADMIN_LOCK_EXPIRED');
      }
      expect(winningResult.status).toBe('fulfilled');

      await disconnectIsolatedTestDb();
      await connectIsolatedTestDb(mongoUri!);

      const activeAdmins = await UserModel.find({ role: 'ADMIN', active: true }).lean();
      expect(activeAdmins).toHaveLength(1);
      expect(activeAdmins[0]?._id.toString()).toBe(adminA.id);
      expect(await SessionModel.countDocuments({ userId: adminA.id })).toBe(1);
      expect(await SessionModel.countDocuments({ userId: adminB.id })).toBe(0);

      await request(app).get('/api/v1/me').set('Cookie', adminA.cookie).expect(200);
      await request(app).get('/api/v1/me').set('Cookie', adminB.cookie).expect(401);
    });

    it('SEC-07 (fencing token after ownership check): prevents MongoDB write if another operation acquires newer fencingToken', async () => {
      const app = createApp({ env });
      const adminA = await createAdminWithCookie(app, 'fence.a@example.com');
      const adminB = await createAdminWithCookie(app, 'fence.b@example.com');

      const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

      const staleAttempt = setUserActiveAdmin(adminA.id, false, {
        lockOptions: { ttlMs: 80, acquireTimeoutMs: 2000 },
        afterOwnershipCheckHook: async () => {
          await delay(160);
        },
      });

      await delay(95);
      const winningAttempt = setUserActiveAdmin(adminB.id, false, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });

      const [staleResult, winningResult] = await Promise.allSettled([staleAttempt, winningAttempt]);
      expect(staleResult.status).toBe('rejected');
      if (staleResult.status === 'rejected') {
        expect(staleResult.reason).toBeInstanceOf(ConflictError);
        expect((staleResult.reason as ConflictError).code).toBe('ADMIN_LOCK_EXPIRED');
      }
      expect(winningResult.status).toBe('fulfilled');

      await disconnectIsolatedTestDb();
      await connectIsolatedTestDb(mongoUri!);

      const activeAdmins = await UserModel.find({ role: 'ADMIN', active: true }).lean();
      expect(activeAdmins).toHaveLength(1);
      expect(activeAdmins[0]?._id.toString()).toBe(adminA.id);
      await request(app).get('/api/v1/me').set('Cookie', adminA.cookie).expect(200);
      await request(app).get('/api/v1/me').set('Cookie', adminB.cookie).expect(401);
    });

    it('SEC-07 (stale deactivation of initially inactive ADMIN): prevents leaving 0 active ADMIN after reactivation + peer deactivation', async () => {
      const app = createApp({ env });
      const password = 'AdminPasswordSegura2026!';
      const passwordHash = await hashPassword(password);
      const inactiveAdminA = await UserModel.create({
        name: 'Admin Inactivo A',
        email: 'inactive.a@example.com',
        passwordHash,
        role: 'ADMIN',
        active: false,
        consentAt: new Date(),
      });
      const adminB = await createAdminWithCookie(app, 'active.b@example.com');

      const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

      const staleDeactivatePromise = setUserActiveAdmin(inactiveAdminA._id.toString(), false, {
        lockOptions: { ttlMs: 80, acquireTimeoutMs: 2000 },
        afterOwnershipCheckHook: async () => {
          await delay(220);
        },
      }).then(
        () => ({ ok: true as const }),
        (reason: unknown) => ({ ok: false as const, reason }),
      );

      await delay(95);
      await setUserActiveAdmin(inactiveAdminA._id.toString(), true, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });
      const loginA = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'inactive.a@example.com', password })
        .expect(200);
      const cookieA = loginA.headers['set-cookie']![0]!;

      await setUserActiveAdmin(adminB.id, false, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });

      const staleDeactivateResult = await staleDeactivatePromise;
      expect(staleDeactivateResult.ok).toBe(false);
      if (!staleDeactivateResult.ok) {
        expect(staleDeactivateResult.reason).toBeInstanceOf(ConflictError);
        expect((staleDeactivateResult.reason as ConflictError).code).toBe('ADMIN_LOCK_EXPIRED');
      }

      await disconnectIsolatedTestDb();
      await connectIsolatedTestDb(mongoUri!);

      const activeAdmins = await UserModel.find({ role: 'ADMIN', active: true }).lean();
      expect(activeAdmins).toHaveLength(1);
      expect(activeAdmins[0]?._id.toString()).toBe(inactiveAdminA._id.toString());
      await request(app).get('/api/v1/me').set('Cookie', cookieA).expect(200);
      await request(app).get('/api/v1/me').set('Cookie', adminB.cookie).expect(401);
    });

    it('SEC-07 (stale activation): refuses stale activation without downgrading adminFenceToken or reviving deactivated ADMIN', async () => {
      const app = createApp({ env });
      const password = 'AdminPasswordSegura2026!';
      const passwordHash = await hashPassword(password);
      const inactiveAdminA = await UserModel.create({
        name: 'Admin Inactivo Fence',
        email: 'fence.reactivate@example.com',
        passwordHash,
        role: 'ADMIN',
        active: false,
        consentAt: new Date(),
      });
      const adminB = await createAdminWithCookie(app, 'fence.peer@example.com');

      const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

      // Caso 1: activación obsoleta no degrada adminFenceToken tras operaciones posteriores
      const staleActivatePromise = setUserActiveAdmin(inactiveAdminA._id.toString(), true, {
        lockOptions: { ttlMs: 80, acquireTimeoutMs: 2000 },
        afterOwnershipCheckHook: async () => {
          await delay(220);
        },
      }).then(
        () => ({ ok: true as const }),
        (reason: unknown) => ({ ok: false as const, reason }),
      );

      await delay(95);
      await setUserActiveAdmin(inactiveAdminA._id.toString(), true, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });
      await setUserActiveAdmin(adminB.id, false, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });

      const staleActivateResult = await staleActivatePromise;
      expect(staleActivateResult.ok).toBe(false);
      if (!staleActivateResult.ok) {
        expect(staleActivateResult.reason).toBeInstanceOf(ConflictError);
        expect((staleActivateResult.reason as ConflictError).code).toBe('ADMIN_LOCK_EXPIRED');
      }

      const persistedA = await UserModel.findById(inactiveAdminA._id)
        .select('+adminFenceToken')
        .lean()
        .orFail();
      expect(persistedA.adminFenceToken).toBeGreaterThanOrEqual(3);

      // Caso 2: activación obsoleta sobre ADMIN activo no lo revive si fue desactivado mientras esperaba
      await setUserActiveAdmin(adminB.id, true, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });

      const staleRevivePromise = setUserActiveAdmin(adminB.id, true, {
        lockOptions: { ttlMs: 80, acquireTimeoutMs: 2000 },
        afterOwnershipCheckHook: async () => {
          await delay(200);
        },
      }).then(
        () => ({ ok: true as const }),
        (reason: unknown) => ({ ok: false as const, reason }),
      );

      await delay(95);
      await setUserActiveAdmin(adminB.id, false, {
        lockOptions: { ttlMs: 1000, acquireTimeoutMs: 2000 },
      });

      const staleReviveResult = await staleRevivePromise;
      expect(staleReviveResult.ok).toBe(false);
      if (!staleReviveResult.ok) {
        expect(staleReviveResult.reason).toBeInstanceOf(ConflictError);
        expect((staleReviveResult.reason as ConflictError).code).toBe('ADMIN_LOCK_EXPIRED');
      }

      await disconnectIsolatedTestDb();
      await connectIsolatedTestDb(mongoUri!);

      const activeAdmins = await UserModel.find({ role: 'ADMIN', active: true }).lean();
      expect(activeAdmins).toHaveLength(1);
      expect(activeAdmins[0]?._id.toString()).toBe(inactiveAdminA._id.toString());
      expect(await UserModel.findById(adminB.id).orFail()).toMatchObject({ active: false });
    });

    it('operates in manual fallback mode when GEMINI_ENABLED=false or without GEMINI_API_KEY', async () => {
      for (const overrides of [
        {
          GEMINI_ENABLED: 'false',
          GEMINI_API_KEY: 'synthetic-ignored-key',
          GEMINI_MODEL: 'gemini-3.1-flash-lite',
        },
        {
          GEMINI_API_KEY: '',
          GEMINI_MODEL: '',
        },
      ]) {
        await clearIsolatedTestDb();
        const manualApp = createApp({ env: createTestEnv(mongoUri!, overrides) });
        const password = 'ClientPassword2026!';
        const reg = await request(manualApp)
          .post('/api/v1/auth/register')
          .send({
            name: 'Cliente Manual',
            email: 'manual@example.com',
            password,
            role: 'CLIENT',
            consent: true,
          })
          .expect(201);
        expect(reg.body.role).toBe('CLIENT');

        const login = await request(manualApp)
          .post('/api/v1/auth/login')
          .send({ email: 'manual@example.com', password })
          .expect(200);
        const cookie = login.headers['set-cookie']![0]!;

        const rec = await request(manualApp)
          .post('/api/v1/recommendations')
          .set('Cookie', cookie)
          .send({ description: 'Necesito revisar un cortocircuito en la cocina' })
          .expect(200);

        expect(rec.body).toEqual({
          categoryId: null,
          needsClarification: true,
          explanation: expect.any(String),
        });
        expect(await RequestModel.countDocuments()).toBe(0);
      }
    });
  },
);
