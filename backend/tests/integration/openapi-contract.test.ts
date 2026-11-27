import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { loadOpenApiSpec, type OpenApiDocument } from '../../src/config/openapi.js';
import { CategoryModel } from '../../src/models/category.model.js';
import { ServiceModel } from '../../src/models/service.model.js';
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

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Se esperaba un objeto en openapi.yaml');
  }
  return value as Record<string, unknown>;
}

function resolveRef(spec: OpenApiDocument, node: unknown): Record<string, unknown> {
  let current = asRecord(node);
  const seen = new Set<string>();
  while (typeof current['$ref'] === 'string') {
    const ref = current['$ref'];
    if (!ref.startsWith('#/') || seen.has(ref)) {
      throw new Error(`Referencia OpenAPI inválida: ${ref}`);
    }
    seen.add(ref);
    current = ref
      .slice(2)
      .split('/')
      .map((s) => s.replaceAll('~1', '/').replaceAll('~0', '~'))
      .reduce<Record<string, unknown>>((acc, key) => asRecord(acc[key]), spec);
  }
  return current;
}

function assertMatchesOpenApiSchema(
  spec: OpenApiDocument,
  rawSchema: unknown,
  value: unknown,
  location: string,
): void {
  const schema = resolveRef(spec, rawSchema);

  if (schema['nullable'] === true && value === null) {
    return;
  }

  if (Array.isArray(schema['oneOf'])) {
    const matched = schema['oneOf'].some((candidate) => {
      try {
        assertMatchesOpenApiSchema(spec, candidate, value, location);
        return true;
      } catch {
        return false;
      }
    });
    expect(matched, `${location} debe cumplir oneOf`).toBe(true);
    return;
  }

  if (Array.isArray(schema['enum'])) {
    expect(schema['enum'], `${location} enum`).toContain(value);
  }

  const schemaType = schema['type'];
  if (schemaType === 'object') {
    expect(
      typeof value === 'object' && value !== null && !Array.isArray(value),
      `${location} debe ser objeto`,
    ).toBe(true);
    const obj = value as Record<string, unknown>;
    const required = Array.isArray(schema['required']) ? (schema['required'] as string[]) : [];
    for (const key of required) {
      expect(obj[key], `${location}.${key} requerido`).not.toBeUndefined();
    }
    const props = schema['properties'] ? asRecord(schema['properties']) : {};
    for (const [key, propSchema] of Object.entries(props)) {
      if (obj[key] !== undefined) {
        assertMatchesOpenApiSchema(spec, propSchema, obj[key], `${location}.${key}`);
      }
    }
    if (schema['additionalProperties'] === false) {
      for (const key of Object.keys(obj)) {
        expect(Object.hasOwn(props, key), `${location}.${key} no permitido`).toBe(true);
      }
    }
    return;
  }

  if (schemaType === 'array') {
    expect(Array.isArray(value), `${location} debe ser array`).toBe(true);
    const arr = value as unknown[];
    if (schema['items'] !== undefined) {
      for (let i = 0; i < arr.length; i += 1) {
        assertMatchesOpenApiSchema(spec, schema['items'], arr[i], `${location}[${i}]`);
      }
    }
    return;
  }

  if (schemaType === 'string') {
    expect(typeof value, `${location} debe ser string`).toBe('string');
    return;
  }

  if (schemaType === 'boolean') {
    expect(typeof value, `${location} debe ser boolean`).toBe('boolean');
    return;
  }

  if (schemaType === 'integer') {
    expect(Number.isInteger(value), `${location} debe ser integer`).toBe(true);
    return;
  }

  if (schemaType === 'number') {
    expect(typeof value === 'number' && Number.isFinite(value), `${location} debe ser number`).toBe(
      true,
    );
  }
}

describe.runIf(mongoUri !== null)('Contrato OpenAPI 3.0 y las 29 operaciones HTTP', () => {
  beforeAll(async () => {
    await connectIsolatedTestDb(mongoUri!);
  }, 20_000);

  beforeEach(async () => {
    await clearIsolatedTestDb();
  });

  afterAll(async () => {
    await disconnectIsolatedTestDb();
  });

  it('mantiene openapi.yaml en UTF-8 limpio con 29 operaciones y 413 en todas las rutas con requestBody', () => {
    const raw = fs.readFileSync(OPENAPI_PATH, 'utf8');
    expect(raw).not.toMatch(/Ã|Â|â€|\uFFFD/);

    const spec = loadOpenApiSpec();
    const paths = asRecord(spec['paths']);
    const operations: string[] = [];
    const opsWithBody: string[] = [];

    for (const [routePath, pathItem] of Object.entries(paths)) {
      for (const [method, rawOp] of Object.entries(asRecord(pathItem))) {
        if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue;
        const opKey = `${method.toUpperCase()} ${routePath}`;
        operations.push(opKey);
        const op = asRecord(rawOp);
        const responses = asRecord(op['responses']);
        if (op['requestBody']) {
          opsWithBody.push(opKey);
          expect(responses['413'], `Falta 413 en ${opKey}`).toBeDefined();
          const resp413 = resolveRef(spec, responses['413']);
          const json413 = asRecord(asRecord(resp413['content'])['application/json']);
          const errSchema = resolveRef(spec, json413['schema']);
          expect(errSchema['required']).toEqual(expect.arrayContaining(['code', 'message']));
          expect(Object.keys(asRecord(errSchema['properties']))).toEqual(
            expect.arrayContaining(['code', 'message', 'requestId']),
          );
        }
      }
    }

    expect(operations).toHaveLength(29);
    expect(opsWithBody).toHaveLength(13);
  });

  it('verifica las 29 operaciones OpenAPI con respuestas exitosas conformes al esquema', async () => {
    const spec = loadOpenApiSpec();
    const app = createApp({ env: createTestEnv(mongoUri!, { GEMINI_ENABLED: 'false' }) });
    const password = 'ContractPassword2026!';
    const verifiedOps = new Set<string>();

    function verifyResponseSchema(
      method: string,
      openApiPath: string,
      status: number,
      body: unknown,
    ): void {
      const opKey = `${method.toUpperCase()} ${openApiPath}`;
      const paths = asRecord(spec['paths']);
      const op = asRecord(asRecord(paths[openApiPath])[method.toLowerCase()]);
      const responses = asRecord(op['responses']);
      const respSpec = resolveRef(spec, responses[String(status)]);
      if (status !== 204) {
        const json = asRecord(asRecord(respSpec['content'])['application/json']);
        assertMatchesOpenApiSchema(spec, json['schema'], body, `${opKey} (${status})`);
      }
      verifiedOps.add(opKey);
    }

    // Seed inicial mínimo + ADMIN controlado
    const initialCat = await CategoryModel.create({
      name: 'Plomería',
      slug: 'plomeria',
      description: 'Reparaciones hidráulicas',
      active: true,
    });
    const initialSvc = await ServiceModel.create({
      categoryId: initialCat._id,
      name: 'Destape de tuberías',
      description: 'Servicio de destape',
      active: true,
    });
    await UserModel.create({
      name: 'Admin Contrato',
      email: 'admin.contract@example.com',
      passwordHash: await hashPassword(password),
      role: 'ADMIN',
      active: true,
      consentAt: new Date(),
    });

    // 1. GET /health
    const healthRes = await request(app).get('/api/v1/health').expect(200);
    verifyResponseSchema('get', '/health', 200, healthRes.body);

    // 2. POST /auth/register (CLIENT y TECHNICIAN)
    const regClient = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Cliente Contrato',
        email: 'client.contract@example.com',
        password,
        role: 'CLIENT',
        consent: true,
      })
      .expect(201);
    verifyResponseSchema('post', '/auth/register', 201, regClient.body);

    const regTech = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Técnico Contrato',
        email: 'tech.contract@example.com',
        password,
        role: 'TECHNICIAN',
        consent: true,
      })
      .expect(201);
    const techId = String(regTech.body.id);

    const regTargetUser = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Usuario Estado',
        email: 'toggle.contract@example.com',
        password,
        role: 'CLIENT',
        consent: true,
      })
      .expect(201);
    const toggleUserId = String(regTargetUser.body.id);

    // 3. POST /auth/login
    const clientLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'client.contract@example.com', password })
      .expect(200);
    verifyResponseSchema('post', '/auth/login', 200, clientLogin.body);
    const clientCookie = clientLogin.headers['set-cookie']![0]!;

    const techLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'tech.contract@example.com', password })
      .expect(200);
    const techCookie = techLogin.headers['set-cookie']![0]!;

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin.contract@example.com', password })
      .expect(200);
    const adminCookie = adminLogin.headers['set-cookie']![0]!;

    // 4. GET /me
    const getMe = await request(app).get('/api/v1/me').set('Cookie', clientCookie).expect(200);
    verifyResponseSchema('get', '/me', 200, getMe.body);

    // 5. PATCH /me
    const patchMe = await request(app)
      .patch('/api/v1/me')
      .set('Cookie', clientCookie)
      .send({ name: 'Cliente Contrato Editado' })
      .expect(200);
    verifyResponseSchema('patch', '/me', 200, patchMe.body);

    // 6. PUT /technicians/me
    const putTechMe = await request(app)
      .put('/api/v1/technicians/me')
      .set('Cookie', techCookie)
      .send({
        specialtyIds: [initialCat.id],
        departmentCode: '11',
        municipalityCode: '11001',
        available: true,
        bio: 'Técnico verificado para contrato OpenAPI',
        experienceYears: 5,
      })
      .expect(200);
    verifyResponseSchema('put', '/technicians/me', 200, putTechMe.body);

    // 7. GET /technicians/me
    const getTechMe = await request(app)
      .get('/api/v1/technicians/me')
      .set('Cookie', techCookie)
      .expect(200);
    verifyResponseSchema('get', '/technicians/me', 200, getTechMe.body);

    // 8. GET /categories
    const getCats = await request(app).get('/api/v1/categories').expect(200);
    verifyResponseSchema('get', '/categories', 200, getCats.body);

    // 9. GET /services
    const getServices = await request(app)
      .get('/api/v1/services')
      .query({ categoryId: initialCat.id })
      .expect(200);
    verifyResponseSchema('get', '/services', 200, getServices.body);

    // 10. GET /technicians
    const getTechs = await request(app)
      .get('/api/v1/technicians')
      .query({ categoryId: initialCat.id, departmentCode: '11', municipalityCode: '11001' })
      .expect(200);
    verifyResponseSchema('get', '/technicians', 200, getTechs.body);

    // 11. GET /technicians/{id}
    const getTechById = await request(app).get(`/api/v1/technicians/${techId}`).expect(200);
    verifyResponseSchema('get', '/technicians/{id}', 200, getTechById.body);

    // 12. POST /recommendations (en modo manual GEMINI_ENABLED=false)
    const postRec = await request(app)
      .post('/api/v1/recommendations')
      .set('Cookie', clientCookie)
      .send({ description: 'Tengo una fuga de agua debajo del lavaplatos' })
      .expect(200);
    verifyResponseSchema('post', '/recommendations', 200, postRec.body);

    // 13. POST /requests
    const postReq = await request(app)
      .post('/api/v1/requests')
      .set('Cookie', clientCookie)
      .send({
        technicianId: techId,
        serviceId: initialSvc.id,
        description: 'Reparación de tubería en cocina principal',
        location: {
          departmentCode: '11',
          municipalityCode: '11001',
          address: 'Calle 72 # 10-34 Apto 201',
        },
      })
      .expect(201);
    verifyResponseSchema('post', '/requests', 201, postReq.body);
    const requestId = String(postReq.body.id);

    // 14. GET /requests
    const getReqs = await request(app)
      .get('/api/v1/requests')
      .set('Cookie', clientCookie)
      .expect(200);
    verifyResponseSchema('get', '/requests', 200, getReqs.body);

    // 15. GET /requests/{id}
    const getReqById = await request(app)
      .get(`/api/v1/requests/${requestId}`)
      .set('Cookie', clientCookie)
      .expect(200);
    verifyResponseSchema('get', '/requests/{id}', 200, getReqById.body);

    // 16. PATCH /requests/{id}/status (ACCEPTED -> IN_PROGRESS -> COMPLETED)
    const patchAccepted = await request(app)
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('Cookie', techCookie)
      .send({ status: 'ACCEPTED' })
      .expect(200);
    verifyResponseSchema('patch', '/requests/{id}/status', 200, patchAccepted.body);
    await request(app)
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('Cookie', techCookie)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
    await request(app)
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('Cookie', techCookie)
      .send({ status: 'COMPLETED' })
      .expect(200);

    // 17. POST /requests/{id}/review
    const postReview = await request(app)
      .post(`/api/v1/requests/${requestId}/review`)
      .set('Cookie', clientCookie)
      .send({ rating: 5, comment: 'Excelente puntualidad y acabado' })
      .expect(201);
    verifyResponseSchema('post', '/requests/{id}/review', 201, postReview.body);

    // 18. GET /technicians/{id}/reviews
    const getReviews = await request(app)
      .get(`/api/v1/technicians/${techId}/reviews`)
      .expect(200);
    verifyResponseSchema('get', '/technicians/{id}/reviews', 200, getReviews.body);

    // 19. POST /admin/categories
    const postAdminCat = await request(app)
      .post('/api/v1/admin/categories')
      .set('Cookie', adminCookie)
      .send({
        name: 'Carpintería',
        slug: 'carpinteria',
        description: 'Muebles y puertas',
        active: true,
      })
      .expect(201);
    verifyResponseSchema('post', '/admin/categories', 201, postAdminCat.body);
    const adminCatId = String(postAdminCat.body.id);

    // 20. GET /admin/categories
    const getAdminCats = await request(app)
      .get('/api/v1/admin/categories')
      .set('Cookie', adminCookie)
      .expect(200);
    verifyResponseSchema('get', '/admin/categories', 200, getAdminCats.body);

    // 21. PUT /admin/categories/{id}
    const putAdminCat = await request(app)
      .put(`/api/v1/admin/categories/${adminCatId}`)
      .set('Cookie', adminCookie)
      .send({
        name: 'Carpintería Residencial',
        slug: 'carpinteria-residencial',
        description: 'Muebles, closets y puertas',
        active: true,
      })
      .expect(200);
    verifyResponseSchema('put', '/admin/categories/{id}', 200, putAdminCat.body);

    // 22. POST /admin/services
    const postAdminSvc = await request(app)
      .post('/api/v1/admin/services')
      .set('Cookie', adminCookie)
      .send({
        categoryId: adminCatId,
        name: 'Ajuste de puertas',
        description: 'Calibración de bisagras y cerraduras',
        active: true,
      })
      .expect(201);
    verifyResponseSchema('post', '/admin/services', 201, postAdminSvc.body);
    const adminSvcId = String(postAdminSvc.body.id);

    // 23. GET /admin/services
    const getAdminSvcs = await request(app)
      .get('/api/v1/admin/services')
      .set('Cookie', adminCookie)
      .expect(200);
    verifyResponseSchema('get', '/admin/services', 200, getAdminSvcs.body);

    // 24. PUT /admin/services/{id}
    const putAdminSvc = await request(app)
      .put(`/api/v1/admin/services/${adminSvcId}`)
      .set('Cookie', adminCookie)
      .send({
        categoryId: adminCatId,
        name: 'Ajuste de puertas y marcos',
        description: 'Calibración integral',
        active: false,
      })
      .expect(200);
    verifyResponseSchema('put', '/admin/services/{id}', 200, putAdminSvc.body);

    // 25. GET /admin/users
    const getAdminUsers = await request(app)
      .get('/api/v1/admin/users')
      .set('Cookie', adminCookie)
      .expect(200);
    verifyResponseSchema('get', '/admin/users', 200, getAdminUsers.body);

    // 26. PATCH /admin/users/{id}/active
    const patchUserActive = await request(app)
      .patch(`/api/v1/admin/users/${toggleUserId}/active`)
      .set('Cookie', adminCookie)
      .send({ active: false })
      .expect(200);
    verifyResponseSchema('patch', '/admin/users/{id}/active', 200, patchUserActive.body);

    // 27. GET /admin/metrics
    const getMetrics = await request(app)
      .get('/api/v1/admin/metrics')
      .set('Cookie', adminCookie)
      .expect(200);
    verifyResponseSchema('get', '/admin/metrics', 200, getMetrics.body);

    // 28. GET /admin/requests
    const getAdminReqs = await request(app)
      .get('/api/v1/admin/requests')
      .set('Cookie', adminCookie)
      .expect(200);
    verifyResponseSchema('get', '/admin/requests', 200, getAdminReqs.body);

    // 29. POST /auth/logout
    await request(app).post('/api/v1/auth/logout').set('Cookie', clientCookie).expect(204);
    verifyResponseSchema('post', '/auth/logout', 204, undefined);

    expect(verifiedOps.size).toBe(29);
  });
});
