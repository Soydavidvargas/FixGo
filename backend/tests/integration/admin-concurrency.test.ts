import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import yaml from 'yaml';
import { createApp } from '../../src/app.js';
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
  },
);
