import type { Express, Request, Response } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { ForbiddenError } from '../../src/errors/AppError.js';
import {
  assertOwnership,
  createAuthMiddleware,
  requireRole,
} from '../../src/middlewares/auth.middleware.js';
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

describe.runIf(mongoUri !== null)('PB-07 Autenticación, sesiones revocables y autorización', () => {
  let app: Express;
  let env: ReturnType<typeof createTestEnv>;

  beforeAll(async () => {
    env = createTestEnv(mongoUri!);
    await connectIsolatedTestDb(mongoUri!);

    const requireAuth = createAuthMiddleware(env.JWT_SECRET);
    app = createApp({
      env,
      loginRateLimitMax: 5,
      configureBeforeErrorHandlers: (instance) => {
        instance.get(
          '/api/v1/test-protected/client',
          requireAuth,
          requireRole('CLIENT'),
          (req: Request, res: Response) => {
            res.status(200).json({ userId: req.auth?.userId, role: req.auth?.role });
          },
        );
        instance.get(
          '/api/v1/test-protected/admin',
          requireAuth,
          requireRole('ADMIN'),
          (_req: Request, res: Response) => {
            res.status(200).json({ ok: true });
          },
        );
      },
    });
  }, 20_000);

  beforeEach(async () => {
    await clearIsolatedTestDb();
  });

  afterAll(async () => {
    await disconnectIsolatedTestDb();
  });

  it('registers CLIENT and TECHNICIAN with bcrypt hash and rejects normalized duplicates or ADMIN', async () => {
    const resClient = await request(app).post('/api/v1/auth/register').send({
      name: 'Laura Gómez',
      email: 'Laura.Gomez@Example.COM',
      password: 'PasswordSegura2026!',
      role: 'CLIENT',
      consent: true,
    });

    expect(resClient.status).toBe(201);
    expect(resClient.body).toMatchObject({
      name: 'Laura Gómez',
      email: 'laura.gomez@example.com',
      role: 'CLIENT',
      active: true,
    });
    expect(resClient.body.passwordHash).toBeUndefined();

    const stored = await UserModel.findById(resClient.body.id).select('+passwordHash').lean();
    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$12\$/);

    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Otra Laura',
      email: 'laura.gomez@example.com',
      password: 'PasswordSegura2026!',
      role: 'TECHNICIAN',
      consent: true,
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe('EMAIL_ALREADY_EXISTS');

    const adminAttempt = await request(app).post('/api/v1/auth/register').send({
      name: 'Fake Admin',
      email: 'admin.public@example.com',
      password: 'PasswordSegura2026!',
      role: 'ADMIN',
      consent: true,
    });
    expect(adminAttempt.status).toBe(400);
  });

  it('logs in with HttpOnly SameSite=Lax cookie, enforces roles, and revokes session on logout', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Carlos Técnico',
      email: 'carlos.tech@example.com',
      password: 'PasswordSegura2026!',
      role: 'TECHNICIAN',
      consent: true,
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'CARLOS.TECH@example.com',
      password: 'PasswordSegura2026!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.passwordHash).toBeUndefined();
    const cookies = loginRes.headers['set-cookie'];
    expect(Array.isArray(cookies)).toBe(true);
    const sessionCookie = cookies![0]!;
    expect(sessionCookie).toContain('fixgo_session=');
    expect(sessionCookie).toContain('HttpOnly');
    expect(sessionCookie).toContain('SameSite=Lax');

    const sessionsCount = await SessionModel.countDocuments();
    expect(sessionsCount).toBe(1);

    // Role forbidden for TECHNICIAN on CLIENT and ADMIN routes
    const roleForbidden = await request(app)
      .get('/api/v1/test-protected/client')
      .set('Cookie', sessionCookie);
    expect(roleForbidden.status).toBe(403);

    const adminForbidden = await request(app)
      .get('/api/v1/test-protected/admin')
      .set('Cookie', sessionCookie);
    expect(adminForbidden.status).toBe(403);

    // Logout revokes session in DB and clears cookie
    const logoutRes = await request(app).post('/api/v1/auth/logout').set('Cookie', sessionCookie);
    expect(logoutRes.status).toBe(204);
    expect(await SessionModel.countDocuments()).toBe(0);

    // Reusing old cookie is rejected with 401
    const reuseRes = await request(app)
      .get('/api/v1/test-protected/client')
      .set('Cookie', sessionCookie);
    expect(reuseRes.status).toBe(401);
  });

  it('blocks deactivated user even with an existing valid session cookie (RN-015)', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Ana Cliente',
      email: 'ana.client@example.com',
      password: 'PasswordSegura2026!',
      role: 'CLIENT',
      consent: true,
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'ana.client@example.com',
      password: 'PasswordSegura2026!',
    });
    const cookie = loginRes.headers['set-cookie']![0]!;

    const okRes = await request(app).get('/api/v1/test-protected/client').set('Cookie', cookie);
    expect(okRes.status).toBe(200);

    await UserModel.updateOne({ _id: regRes.body.id }, { $set: { active: false } });

    const blockedRes = await request(app)
      .get('/api/v1/test-protected/client')
      .set('Cookie', cookie);
    expect(blockedRes.status).toBe(401);

    const reloginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'ana.client@example.com',
      password: 'PasswordSegura2026!',
    });
    expect(reloginRes.status).toBe(401);
  });

  it('enforces login rate limit (429) and controlled ADMIN login', async () => {
    const adminPasswordHash = await hashPassword('AdminClaveSegura2026!');
    await UserModel.create({
      name: 'Admin Controlado',
      email: 'admin.controlado@example.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      active: true,
      consentAt: new Date(),
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.controlado@example.com',
      password: 'AdminClaveSegura2026!',
    });
    expect(adminLogin.status).toBe(200);
    const adminCookie = adminLogin.headers['set-cookie']![0]!;

    const adminRouteRes = await request(app)
      .get('/api/v1/test-protected/admin')
      .set('Cookie', adminCookie);
    expect(adminRouteRes.status).toBe(200);

    // Exhaust login rate limit (configured to 5 in test app)
    for (let i = 0; i < 4; i += 1) {
      await request(app).post('/api/v1/auth/login').send({
        email: 'admin.controlado@example.com',
        password: 'WrongPassword123!',
      });
    }
    const limitedRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.controlado@example.com',
      password: 'WrongPassword123!',
    });
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.body.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('assertOwnership rejects non-owners with 404 anti-enumeration unless allowed admin', () => {
    expect(() => assertOwnership('userA', 'userA', 'CLIENT')).not.toThrow();
    expect(() => assertOwnership('userA', 'userB', 'CLIENT')).toThrow();
    expect(() => assertOwnership('userA', 'admin1', 'ADMIN', true)).not.toThrow();
    try {
      assertOwnership('userA', 'userB', 'ADMIN', false);
    } catch (err) {
      expect(err).not.toBeInstanceOf(ForbiddenError);
    }
  });
});
