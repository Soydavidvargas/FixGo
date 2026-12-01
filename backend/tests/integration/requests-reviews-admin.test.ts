import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CategoryModel } from '../../src/models/category.model.js';
import { RequestModel } from '../../src/models/request.model.js';
import { ReviewModel } from '../../src/models/review.model.js';
import { ServiceModel } from '../../src/models/service.model.js';
import { TechnicianProfileModel } from '../../src/models/technicianProfile.model.js';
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

describe.runIf(mongoUri !== null)(
  'PB-09 Solicitudes, concurrencia, reseñas y administración',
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

    async function setupActorsAndCatalog(app: ReturnType<typeof createApp>) {
      const category = await CategoryModel.create({
        name: 'Plomería',
        slug: 'plomeria',
        description: 'Reparaciones hidráulicas',
        active: true,
      });
      const otherCategory = await CategoryModel.create({
        name: 'Electricidad',
        slug: 'electricidad',
        description: 'Redes eléctricas',
        active: true,
      });
      const service = await ServiceModel.create({
        categoryId: category._id,
        name: 'Fugas de agua',
        description: 'Detección y sellado',
        active: true,
      });
      const otherService = await ServiceModel.create({
        categoryId: otherCategory._id,
        name: 'Tomacorrientes',
        description: 'Instalación eléctrica',
        active: true,
      });

      const pwd = 'PasswordSegura2026!';
      const clientReg = await request(app).post('/api/v1/auth/register').send({
        name: 'Cliente Uno',
        email: 'cliente1@example.com',
        password: pwd,
        role: 'CLIENT',
        consent: true,
      });
      const clientLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'cliente1@example.com',
        password: pwd,
      });
      const clientCookie = clientLogin.headers['set-cookie']![0]!;

      await request(app).post('/api/v1/auth/register').send({
        name: 'Cliente Dos',
        email: 'cliente2@example.com',
        password: pwd,
        role: 'CLIENT',
        consent: true,
      });
      const otherClientLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'cliente2@example.com',
        password: pwd,
      });
      const otherClientCookie = otherClientLogin.headers['set-cookie']![0]!;

      const techReg = await request(app).post('/api/v1/auth/register').send({
        name: 'Técnico Uno',
        email: 'tech1@example.com',
        password: pwd,
        role: 'TECHNICIAN',
        consent: true,
      });
      const techLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'tech1@example.com',
        password: pwd,
      });
      const techCookie = techLogin.headers['set-cookie']![0]!;

      await request(app)
        .put('/api/v1/technicians/me')
        .set('Cookie', techCookie)
        .send({
          specialtyIds: [category._id.toString()],
          departmentCode: '11',
          municipalityCode: '11001',
          available: true,
          bio: 'Plomero certificado',
          experienceYears: 4,
        });

      const adminHash = await hashPassword(pwd);
      const adminUser = await UserModel.create({
        name: 'Admin Único',
        email: 'admin@example.com',
        passwordHash: adminHash,
        role: 'ADMIN',
        active: true,
        consentAt: new Date(),
      });
      const adminLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'admin@example.com',
        password: pwd,
      });
      const adminCookie = adminLogin.headers['set-cookie']![0]!;

      return {
        categoryId: category._id.toString(),
        serviceId: service._id.toString(),
        otherServiceId: otherService._id.toString(),
        clientId: clientReg.body.id as string,
        clientCookie,
        otherClientCookie,
        techId: techReg.body.id as string,
        techCookie,
        adminId: adminUser._id.toString(),
        adminCookie,
      };
    }

    it('stores one request for concurrent equivalent submissions and replays the original receipt', async () => {
      const app = createApp({ env });
      const ctx = await setupActorsAndCatalog(app);
      const key = 'fixgo_qa_replay_key_012345';
      const body = {
        technicianId: ctx.techId,
        serviceId: ctx.serviceId,
        description: 'Fuga en el lavaplatos de prueba',
        location: {
          departmentCode: '11',
          municipalityCode: '11001',
          address: 'Dirección ficticia 101',
        },
      };
      const create = (cookie: string, input = body, idempotencyKey = key) =>
        request(app)
          .post('/api/v1/requests')
          .set('Cookie', cookie)
          .set('Idempotency-Key', idempotencyKey)
          .send(input);

      const [first, concurrent] = await Promise.all([
        create(ctx.clientCookie),
        create(ctx.clientCookie, {
          ...body,
          description: '  ' + body.description + ' ',
          serviceId: body.serviceId.toUpperCase(),
        }),
      ]);
      expect(first.status).toBe(201);
      expect(concurrent.status).toBe(201);
      expect(concurrent.body).toEqual(first.body);
      expect(await RequestModel.countDocuments({ clientId: ctx.clientId })).toBe(1);
      expect(Object.keys(first.body).sort()).toEqual([
        'clientId',
        'createdAt',
        'description',
        'id',
        'location',
        'serviceId',
        'status',
        'statusHistory',
        'technicianId',
        'updatedAt',
      ]);

      await request(app)
        .patch(`/api/v1/requests/${first.body.id}/status`)
        .set('Cookie', ctx.techCookie)
        .send({ status: 'ACCEPTED' })
        .expect(200);
      await ServiceModel.updateOne({ _id: ctx.serviceId }, { active: false });
      const recovered = await create(ctx.clientCookie).expect(201);
      expect(recovered.body).toEqual(first.body);
      const conflict = await create(ctx.clientCookie, {
        ...body,
        description: 'Otra descripción válida',
      }).expect(409);
      expect(conflict.body.code).toBe('IDEMPOTENCY_KEY_CONFLICT');
      await create(ctx.techCookie).expect(403);
      await create(ctx.clientCookie, body, 'short').expect(400);

      await ServiceModel.updateOne({ _id: ctx.serviceId }, { active: true });
      const differentOwner = await create(ctx.otherClientCookie).expect(201);
      expect(differentOwner.body.id).not.toBe(first.body.id);

      await RequestModel.collection.updateOne(
        { _id: (await RequestModel.findById(first.body.id).orFail())._id },
        { $set: { idempotencyExpiresAt: new Date(0) } },
      );
      const expired = await create(ctx.clientCookie).expect(409);
      expect(expired.body.code).toBe('IDEMPOTENCY_KEY_EXPIRED');
      expect(await RequestModel.countDocuments({ clientId: ctx.clientId })).toBe(1);
    }, 20_000);

    it('executes full lifecycle PENDING->ACCEPTED->IN_PROGRESS->COMPLETED, protects private address, and enforces unique review', async () => {
      const app = createApp({ env });
      const ctx = await setupActorsAndCatalog(app);

      // Incompatible specialty rejected (RN-005)
      const incompatibleRes = await request(app)
        .post('/api/v1/requests')
        .set('Cookie', ctx.clientCookie)
        .send({
          technicianId: ctx.techId,
          serviceId: ctx.otherServiceId,
          description: 'Cambio de tomacorriente en habitación principal',
          location: {
            departmentCode: '11',
            municipalityCode: '11001',
            address: 'Calle 80 # 20-10',
          },
        });
      expect(incompatibleRes.status).toBe(400);

      // Create valid request
      const createRes = await request(app)
        .post('/api/v1/requests')
        .set('Cookie', ctx.clientCookie)
        .send({
          technicianId: ctx.techId,
          serviceId: ctx.serviceId,
          description: 'Fuga de agua constante bajo el lavaplatos',
          location: {
            departmentCode: '11',
            municipalityCode: '11001',
            address: 'Carrera 15 # 93-40 Apto 301',
          },
        });
      expect(createRes.status).toBe(201);
      expect(createRes.body.status).toBe('PENDING');
      expect(createRes.body.location.address).toBe('Carrera 15 # 93-40 Apto 301');
      const requestId = createRes.body.id as string;

      // Technician cannot see address while PENDING (RN-012)
      const techListPending = await request(app)
        .get('/api/v1/requests')
        .set('Cookie', ctx.techCookie);
      expect(techListPending.status).toBe(200);
      expect(techListPending.body[0].location.address).toBeUndefined();

      const techDetailPending = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Cookie', ctx.techCookie);
      expect(techDetailPending.status).toBe(200);
      expect(techDetailPending.body.location.address).toBeUndefined();

      // Third party client gets 404 anti-enumeration
      const thirdPartyRes = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Cookie', ctx.otherClientCookie);
      expect(thirdPartyRes.status).toBe(404);

      // Technician accepts -> address becomes visible; changing availability afterwards does NOT block execution (TRD 05)
      const acceptRes = await request(app)
        .patch(`/api/v1/requests/${requestId}/status`)
        .set('Cookie', ctx.techCookie)
        .send({ status: 'ACCEPTED' });
      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.status).toBe('ACCEPTED');
      expect(acceptRes.body.location.address).toBe('Carrera 15 # 93-40 Apto 301');

      await TechnicianProfileModel.updateOne(
        { userId: ctx.techId },
        { $set: { available: false } },
      );

      const inProgressRes = await request(app)
        .patch(`/api/v1/requests/${requestId}/status`)
        .set('Cookie', ctx.techCookie)
        .send({ status: 'IN_PROGRESS' });
      expect(inProgressRes.status).toBe(200);
      expect(inProgressRes.body.status).toBe('IN_PROGRESS');

      // Client cannot cancel after IN_PROGRESS
      const lateCancel = await request(app)
        .patch(`/api/v1/requests/${requestId}/status`)
        .set('Cookie', ctx.clientCookie)
        .send({ status: 'CANCELLED' });
      expect(lateCancel.status).toBe(409);

      const completeRes = await request(app)
        .patch(`/api/v1/requests/${requestId}/status`)
        .set('Cookie', ctx.techCookie)
        .send({ status: 'COMPLETED' });
      expect(completeRes.status).toBe(200);
      expect(completeRes.body.statusHistory).toHaveLength(4);

      // Concurrent review race: one 201, one 409 (RN-009)
      const [rev1, rev2] = await Promise.all([
        request(app)
          .post(`/api/v1/requests/${requestId}/review`)
          .set('Cookie', ctx.clientCookie)
          .send({ rating: 5, comment: 'Excelente servicio puntual' }),
        request(app)
          .post(`/api/v1/requests/${requestId}/review`)
          .set('Cookie', ctx.clientCookie)
          .send({ rating: 4, comment: 'Intento duplicado' }),
      ]);
      expect([rev1.status, rev2.status].sort()).toEqual([201, 409]);
      expect(await ReviewModel.countDocuments({ requestId })).toBe(1);

      // Public reviews hide clientId and requestId (SEC-09)
      const pubReviews = await request(app).get(`/api/v1/technicians/${ctx.techId}/reviews`);
      expect(pubReviews.status).toBe(200);
      expect(pubReviews.body).toHaveLength(1);
      expect(pubReviews.body[0].rating).toBe(5);
      expect(pubReviews.body[0].clientId).toBeUndefined();
      expect(pubReviews.body[0].requestId).toBeUndefined();
    });

    it('resolves concurrent ACCEPTED vs CANCELLED race atomically with single history entry (TRD 05)', async () => {
      const app = createApp({ env });
      const ctx = await setupActorsAndCatalog(app);

      const createRes = await request(app)
        .post('/api/v1/requests')
        .set('Cookie', ctx.clientCookie)
        .send({
          technicianId: ctx.techId,
          serviceId: ctx.serviceId,
          description: 'Grifería con goteo constante en cocina',
          location: {
            departmentCode: '11',
            municipalityCode: '11001',
            address: 'Avenida 19 # 100-20',
          },
        });
      const requestId = createRes.body.id as string;

      const [techAccept, clientCancel] = await Promise.all([
        request(app)
          .patch(`/api/v1/requests/${requestId}/status`)
          .set('Cookie', ctx.techCookie)
          .send({ status: 'ACCEPTED' }),
        request(app)
          .patch(`/api/v1/requests/${requestId}/status`)
          .set('Cookie', ctx.clientCookie)
          .send({ status: 'CANCELLED' }),
      ]);

      expect([techAccept.status, clientCancel.status].sort()).toEqual([200, 409]);
      const persisted = await RequestModel.findById(requestId).lean();
      expect(persisted?.statusHistory).toHaveLength(2);
    });

    it('supports admin catalog CRUD, metrics, request supervision, user deactivation, and last ADMIN protection', async () => {
      const app = createApp({ env });
      const ctx = await setupActorsAndCatalog(app);

      // Non-admin forbidden
      const forbiddenAdmin = await request(app)
        .get('/api/v1/admin/metrics')
        .set('Cookie', ctx.clientCookie);
      expect(forbiddenAdmin.status).toBe(403);

      // Create & update category and service
      const catCreate = await request(app)
        .post('/api/v1/admin/categories')
        .set('Cookie', ctx.adminCookie)
        .send({
          name: 'Cerrajería',
          slug: 'cerrajeria',
          description: 'Apertura y cambio de guardas',
          active: true,
        });
      expect(catCreate.status).toBe(201);

      const dupCat = await request(app)
        .post('/api/v1/admin/categories')
        .set('Cookie', ctx.adminCookie)
        .send({
          name: 'Cerrajería 2',
          slug: 'cerrajeria',
          description: 'Duplicado',
          active: true,
        });
      expect(dupCat.status).toBe(409);

      const listAdminCats = await request(app)
        .get('/api/v1/admin/categories')
        .set('Cookie', ctx.adminCookie);
      expect(listAdminCats.status).toBe(200);
      expect(listAdminCats.body).toHaveLength(3);

      const catUpdate = await request(app)
        .put(`/api/v1/admin/categories/${catCreate.body.id}`)
        .set('Cookie', ctx.adminCookie)
        .send({
          name: 'Cerrajería Residencial',
          slug: 'cerrajeria',
          description: 'Actualizada',
          active: true,
        });
      expect(catUpdate.status).toBe(200);
      expect(catUpdate.body.name).toBe('Cerrajería Residencial');

      const srvCreate = await request(app)
        .post('/api/v1/admin/services')
        .set('Cookie', ctx.adminCookie)
        .send({
          categoryId: catCreate.body.id,
          name: 'Cambio de chapa',
          description: 'Instalación de cerradura de seguridad',
          active: true,
        });
      expect(srvCreate.status).toBe(201);

      const listAdminSrvs = await request(app)
        .get('/api/v1/admin/services')
        .set('Cookie', ctx.adminCookie);
      expect(listAdminSrvs.status).toBe(200);
      expect(listAdminSrvs.body).toHaveLength(3);

      const srvUpdate = await request(app)
        .put(`/api/v1/admin/services/${srvCreate.body.id}`)
        .set('Cookie', ctx.adminCookie)
        .send({
          categoryId: catCreate.body.id,
          name: 'Cambio de cerradura multipunto',
          description: 'Actualizado',
          active: false,
        });
      expect(srvUpdate.status).toBe(200);
      expect(srvUpdate.body.active).toBe(false);

      const listUsers = await request(app)
        .get('/api/v1/admin/users?page=1&limit=10')
        .set('Cookie', ctx.adminCookie);
      expect(listUsers.status).toBe(200);
      expect(listUsers.body).toHaveLength(4);
      expect(
        listUsers.body.every((u: Record<string, unknown>) => u['passwordHash'] === undefined),
      ).toBe(true);

      // Protect last active ADMIN (TRD 03)
      const deactivateSelf = await request(app)
        .patch(`/api/v1/admin/users/${ctx.adminId}/active`)
        .set('Cookie', ctx.adminCookie)
        .send({ active: false });
      expect(deactivateSelf.status).toBe(409);
      expect(deactivateSelf.body.code).toBe('LAST_ADMIN_PROTECTED');

      // Deactivate client revokes client session immediately
      const deactivateClient = await request(app)
        .patch(`/api/v1/admin/users/${ctx.clientId}/active`)
        .set('Cookie', ctx.adminCookie)
        .send({ active: false });
      expect(deactivateClient.status).toBe(200);
      expect(deactivateClient.body.active).toBe(false);

      const blockedMe = await request(app).get('/api/v1/me').set('Cookie', ctx.clientCookie);
      expect(blockedMe.status).toBe(401);

      // Metrics & admin requests
      const metricsRes = await request(app)
        .get('/api/v1/admin/metrics')
        .set('Cookie', ctx.adminCookie);
      expect(metricsRes.status).toBe(200);
      expect(metricsRes.body).toMatchObject({
        activeUsers: 3,
        technicians: 1,
        pendingRequests: 0,
        completedRequests: 0,
      });

      const adminRequests = await request(app)
        .get(`/api/v1/admin/requests?status=PENDING&categoryId=${ctx.categoryId}`)
        .set('Cookie', ctx.adminCookie);
      expect(adminRequests.status).toBe(200);
      expect(Array.isArray(adminRequests.body)).toBe(true);

      const missingTechReviews = await request(app).get(
        '/api/v1/technicians/507f1f77bcf86cd799439099/reviews',
      );
      expect(missingTechReviews.status).toBe(404);
    });

    it('exposes RecommendationsMountDeps to mount Codex router with auth, CLIENT role, rate limit, and active catalog', async () => {
      const { Router } = await import('express');
      const app = createApp({
        env,
        aiRateLimitMax: 2,
        recommendationsRouterFactory: ({
          requireAuth,
          requireClientRole,
          aiRateLimiter,
          getActiveCategories,
        }) => {
          const router = Router();
          router.post(
            '/recommendations',
            requireAuth,
            requireClientRole,
            aiRateLimiter,
            async (_req, res) => {
              const cats = await getActiveCategories();
              res.status(200).json({
                categoryId: cats[0]?.id ?? null,
                explanation: 'Integración validada desde recomendacionesRouterFactory',
                needsClarification: cats.length === 0,
              });
            },
          );
          return router;
        },
      });
      const ctx = await setupActorsAndCatalog(app);

      const unauth = await request(app)
        .post('/api/v1/recommendations')
        .send({ description: 'Tengo una fuga de agua' });
      expect(unauth.status).toBe(401);

      const techForbidden = await request(app)
        .post('/api/v1/recommendations')
        .set('Cookie', ctx.techCookie)
        .send({ description: 'Tengo una fuga de agua' });
      expect(techForbidden.status).toBe(403);

      const clientOk = await request(app)
        .post('/api/v1/recommendations')
        .set('Cookie', ctx.clientCookie)
        .send({ description: 'Tengo una fuga de agua' });
      expect(clientOk.status).toBe(200);
      expect(clientOk.body.categoryId).toBeTruthy();

      await request(app)
        .post('/api/v1/recommendations')
        .set('Cookie', ctx.clientCookie)
        .send({ description: 'Otra fuga' });
      const rateLimited = await request(app)
        .post('/api/v1/recommendations')
        .set('Cookie', ctx.clientCookie)
        .send({ description: 'Tercer intento rápido' });
      expect(rateLimited.status).toBe(429);
    });
  },
);
