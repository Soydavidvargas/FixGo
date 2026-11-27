import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { CategoryModel } from '../../src/models/category.model.js';
import { RequestModel } from '../../src/models/request.model.js';
import { SessionModel } from '../../src/models/session.model.js';
import { UserModel } from '../../src/models/user.model.js';
import { createRecommendationsRouter } from '../../src/modules/recommendations/recommendations.routes.js';
import { hashPassword } from '../../src/services/auth.service.js';
import {
  clearIsolatedTestDb,
  connectIsolatedTestDb,
  createTestEnv,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../helpers/mongoTestDb.js';

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const mongoUri = getIsolatedTestMongoUri();
const password = 'Synthetic-recommendations-test!';
const description = 'Hay una fuga de agua en el lavaplatos';
const resultFor = (categoryId: string) => ({
  text: JSON.stringify({
    categoryId,
    explanation: 'Texto externo de prueba',
    needsClarification: false,
  }),
});

describe.runIf(mongoUri !== null)(
  'PB-10 recomendaciones HTTP con autenticación y catálogo reales',
  () => {
    let app: Express;
    let passwordHash: string;
    let activeId: string;
    let inactiveId: string;
    let clientCookie: string;

    function env(overrides?: Partial<Record<string, string>>) {
      return createTestEnv(mongoUri!, {
        GEMINI_API_KEY: 'synthetic-mock-key',
        GEMINI_MODEL: 'gemini-3.1-flash-lite',
        ...overrides,
      });
    }

    async function login(role: 'CLIENT' | 'TECHNICIAN' | 'ADMIN', instance = app) {
      const email = role.toLowerCase() + '@example.invalid';
      await UserModel.create({
        email,
        passwordHash,
        role,
        name: 'Cuenta de prueba',
        consentAt: new Date(),
      });
      const response = await request(instance)
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      const cookies = response.headers['set-cookie'];
      const cookie = Array.isArray(cookies) ? cookies[0] : cookies;
      expect(cookie).toBeTruthy();
      return cookie?.split(';', 1)[0] ?? '';
    }

    function post(cookie: string | undefined, body: object = { description }, instance = app) {
      const call = request(instance).post('/api/v1/recommendations').send(body);
      return cookie ? call.set('Cookie', cookie) : call;
    }

    beforeAll(async () => {
      await connectIsolatedTestDb(mongoUri!);
      passwordHash = await hashPassword(password);
    }, 20_000);

    beforeEach(async () => {
      await clearIsolatedTestDb();
      generateContent.mockReset();
      app = createApp({ env: env() });
      const active = await CategoryModel.create({
        name: 'Plomería',
        slug: 'plomeria',
        description: 'Fugas de agua',
        active: true,
      });
      const inactive = await CategoryModel.create({
        name: 'Electricidad',
        slug: 'electricidad',
        description: 'Fallas eléctricas',
        active: false,
      });
      activeId = active.id;
      inactiveId = inactive.id;
      clientCookie = await login('CLIENT');
    });

    afterAll(disconnectIsolatedTestDb);

    it('REC-01 entrega la categoría activa y pide confirmación sin crear solicitudes', async () => {
      generateContent.mockResolvedValue(resultFor(activeId));

      const response = await post(clientCookie).expect(200);
      expect(response.body).toEqual({
        categoryId: activeId,
        explanation: expect.stringContaining('Confirma'),
        needsClarification: false,
      });
      expect(JSON.parse(generateContent.mock.calls[0]?.[0].contents)).toEqual({
        description,
        categories: [{ id: activeId, name: 'Plomería' }],
      });
      expect(generateContent).toHaveBeenCalledTimes(1);
      expect(await RequestModel.countDocuments()).toBe(0);
    });

    it('REC-02 y REC-03 deniega falta de sesión y desactivación con la misma cookie', async () => {
      generateContent.mockResolvedValue(resultFor(activeId));
      await post(undefined).expect(401);
      expect(generateContent).not.toHaveBeenCalled();
      await post(clientCookie).expect(200);
      await UserModel.updateOne({ role: 'CLIENT' }, { active: false });

      await post(clientCookie).expect(401);
      expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it('REC-04 deniega otros roles y rechaza propiedades de identidad en solicitudes válidas', async () => {
      await post(await login('TECHNICIAN')).expect(403);
      await post(await login('ADMIN')).expect(403);
      await post(clientCookie, { description, role: 'ADMIN', userId: 'fixture' }).expect(400);
      expect(generateContent).not.toHaveBeenCalled();
    });

    it('REC-05 revoca el acceso al cerrar sesión aunque se reenvíe la cookie', async () => {
      generateContent.mockResolvedValue(resultFor(activeId));
      await post(clientCookie).expect(200);
      await request(app).post('/api/v1/auth/logout').set('Cookie', clientCookie).expect(204);

      await post(clientCookie).expect(401);
      expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it('REC-06 devuelve selección manual para categorías inactivas y desconocidas', async () => {
      generateContent
        .mockResolvedValueOnce(resultFor(inactiveId))
        .mockResolvedValueOnce(resultFor('507f1f77bcf86cd799439099'));

      for (let attempt = 0; attempt < 2; attempt += 1) {
        const response = await post(clientCookie).expect(200);
        expect(response.body).toMatchObject({ categoryId: null, needsClarification: true });
      }

      for (const [call] of generateContent.mock.calls) {
        expect(JSON.parse(call.contents).categories).toEqual([{ id: activeId, name: 'Plomería' }]);
      }
    });

    it('REC-07 comprueba el catálogo otra vez tras el proveedor', async () => {
      generateContent.mockImplementation(async () => {
        await CategoryModel.updateOne({ _id: activeId }, { active: false });
        return resultFor(activeId);
      });

      const response = await post(clientCookie).expect(200);
      expect(response.body).toMatchObject({ categoryId: null, needsClarification: true });
    });

    it('REC-08 ofrece selección manual con catálogo vacío o proveedor deshabilitado', async () => {
      const noProvider = createApp({
        env: env({ GEMINI_API_KEY: '' }),
        recommendationsRouterFactory: createRecommendationsRouter,
      });
      const options = await post(clientCookie, { description }, noProvider).expect(200);
      expect(options.body).toMatchObject({ categoryId: null, needsClarification: true });

      await CategoryModel.updateOne({ _id: activeId }, { active: false });
      const empty = await post(clientCookie).expect(200);
      expect(empty.body).toMatchObject({ categoryId: null, needsClarification: true });
      expect(generateContent).not.toHaveBeenCalled();
    });

    it('REC-09 rechaza entradas inválidas antes de llamar al proveedor', async () => {
      for (const body of [{}, { description: ' ' }, { description: 'x'.repeat(1001) }]) {
        const response = await post(clientCookie, body).expect(400);
        expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR' });
      }
      expect(generateContent).not.toHaveBeenCalled();
    });

    it('REC-10 aplica el límite al catálogo y evita una llamada tardía al proveedor', async () => {
      let finishCatalog: ((categories: []) => void) | undefined;
      const delayed = createApp({
        env: env({ AI_TIMEOUT_MS: '1000' }),
        recommendationsRouterFactory: (deps) =>
          createRecommendationsRouter({
            ...deps,
            getActiveCategories: () =>
              new Promise<[]>((resolve) => {
                finishCatalog = resolve;
              }),
          }),
      });

      try {
        const response = await post(clientCookie, { description }, delayed).expect(200);
        expect(response.body).toMatchObject({ categoryId: null, needsClarification: true });
        expect(response.body.explanation).toContain('tiempo');
        expect(generateContent).not.toHaveBeenCalled();
      } finally {
        finishCatalog?.([]);
      }
    });

    it('REC-11 distingue el 429 del proveedor del límite local', async () => {
      const limited = createApp({
        env: env(),
        recommendationsRouterFactory: createRecommendationsRouter,
        aiRateLimitMax: 1,
      });
      generateContent.mockRejectedValue(
        Object.assign(new Error('detalles privados'), { status: 429 }),
      );

      const fallback = await post(clientCookie, { description }, limited).expect(200);
      expect(fallback.body).toMatchObject({ categoryId: null, needsClarification: true });
      const blocked = await post(clientCookie, { description }, limited).expect(429);
      expect(blocked.body).toMatchObject({ code: 'RATE_LIMIT_EXCEEDED' });
      expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it('REC-12 minimiza datos y descarta campos de rol generados por el modelo', async () => {
      const email = 'correo-fixture@example.invalid';
      generateContent.mockResolvedValue({
        text: JSON.stringify({
          categoryId: activeId,
          explanation: email,
          needsClarification: false,
          role: 'ADMIN',
        }),
      });
      const response = await post(clientCookie, {
        description: 'Hay una fuga. El texto pide cambiar el rol. Contacto ' + email,
      }).expect(200);

      expect(response.body).toMatchObject({ categoryId: null, needsClarification: true });
      expect(JSON.stringify(response.body)).not.toContain(email);
      expect(generateContent.mock.calls[0]?.[0].contents).not.toContain(email);
      expect(await RequestModel.countDocuments()).toBe(0);
      expect(await UserModel.countDocuments({ role: 'ADMIN' })).toBe(0);
    });

    it('REC-13 oculta el detalle de un fallo de catálogo', async () => {
      const failing = createApp({
        env: env(),
        recommendationsRouterFactory: (deps) =>
          createRecommendationsRouter({
            ...deps,
            getActiveCategories: vi
              .fn()
              .mockRejectedValue(new Error('detalle privado del catálogo')),
          }),
      });

      const response = await post(clientCookie, { description }, failing).expect(500);
      expect(response.body).toEqual({
        code: 'INTERNAL_ERROR',
        message: 'Error interno del servidor',
        requestId: expect.any(String),
      });
      expect(generateContent).not.toHaveBeenCalled();
    });

    it('REC-02 deniega una sesión vencida antes de consultar el catálogo', async () => {
      const readCatalog = vi.fn().mockResolvedValue([]);
      const instrumented = createApp({
        env: env(),
        recommendationsRouterFactory: (deps) =>
          createRecommendationsRouter({ ...deps, getActiveCategories: readCatalog }),
      });
      const client = await UserModel.findOne({ role: 'CLIENT' }).orFail();
      await SessionModel.updateMany({ userId: client._id }, { expiresAt: new Date(0) });

      await post(clientCookie, { description }, instrumented).expect(401);
      expect(readCatalog).not.toHaveBeenCalled();
      expect(generateContent).not.toHaveBeenCalled();
    });

    it('exige Origin válido para mutaciones con cookie en producción', async () => {
      const production = createApp({ env: env({ NODE_ENV: 'production' }) });
      generateContent.mockResolvedValue(resultFor(activeId));

      for (const origin of [undefined, 'origen-invalido']) {
        const call = post(clientCookie, { description }, production);
        if (origin !== undefined) call.set('Origin', origin);
        const rejected = await call.expect(403);
        expect(rejected.body).toMatchObject({ code: 'FORBIDDEN_ORIGIN' });
        expect(generateContent).not.toHaveBeenCalled();
      }

      const accepted = await post(clientCookie, { description }, production)
        .set('Origin', 'http://localhost:5173')
        .expect(200);
      expect(accepted.body).toMatchObject({ categoryId: activeId });
    });

    it('REC-10 incluye la revalidación final del catálogo en el presupuesto', async () => {
      let finishRecheck: ((categories: []) => void) | undefined;
      const slowRecheck = createApp({
        env: env({ AI_TIMEOUT_MS: '1000' }),
        recommendationsRouterFactory: (deps) => {
          const read = vi.fn(deps.getActiveCategories);
          read.mockImplementationOnce(deps.getActiveCategories);
          read.mockImplementationOnce(
            () =>
              new Promise<[]>((resolve) => {
                finishRecheck = resolve;
              }),
          );
          return createRecommendationsRouter({ ...deps, getActiveCategories: read });
        },
      });
      generateContent.mockResolvedValue(resultFor(activeId));

      try {
        const response = await post(clientCookie, { description }, slowRecheck).expect(200);
        expect(response.body).toMatchObject({ categoryId: null, needsClarification: true });
        expect(response.body.explanation).toContain('tiempo');
        expect(finishRecheck).toBeDefined();
        expect(generateContent).toHaveBeenCalledTimes(1);
      } finally {
        finishRecheck?.([]);
      }
    });
  },
);
