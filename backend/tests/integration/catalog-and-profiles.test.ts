import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CategoryModel } from '../../src/models/category.model.js';
import { ServiceModel } from '../../src/models/service.model.js';
import { UserModel } from '../../src/models/user.model.js';
import { seedCatalogAndDemoData } from '../../src/scripts/seed.js';
import { getActiveCategoriesForAI } from '../../src/services/catalog.service.js';
import {
  clearIsolatedTestDb,
  connectIsolatedTestDb,
  createTestEnv,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../helpers/mongoTestDb.js';

const mongoUri = getIsolatedTestMongoUri();

describe.runIf(mongoUri !== null)('PB-08 Perfiles, catálogo y búsqueda de técnicos', () => {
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

  it('runs idempotent seed with 3 categories and 12 services without duplicates', async () => {
    await seedCatalogAndDemoData({ includeDemoAccounts: false });
    await seedCatalogAndDemoData({ includeDemoAccounts: false });

    expect(await CategoryModel.countDocuments()).toBe(3);
    expect(await ServiceModel.countDocuments()).toBe(12);
    expect(await UserModel.countDocuments()).toBe(0);

    await seedCatalogAndDemoData({ includeDemoAccounts: true });
    await seedCatalogAndDemoData({ includeDemoAccounts: true });
    expect(await CategoryModel.countDocuments()).toBe(3);
    expect(await ServiceModel.countDocuments()).toBe(12);
    expect(await UserModel.countDocuments()).toBeGreaterThanOrEqual(3);
  });

  it('GET/PATCH /me updates own name and rejects protected role fields', async () => {
    const app = createApp({ env });
    await request(app).post('/api/v1/auth/register').send({
      name: 'Client Uno',
      email: 'client1@example.com',
      password: 'PasswordSegura2026!',
      role: 'CLIENT',
      consent: true,
    });
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'client1@example.com',
      password: 'PasswordSegura2026!',
    });
    const cookie = login.headers['set-cookie']![0]!;

    const meRes = await request(app).get('/api/v1/me').set('Cookie', cookie);
    expect(meRes.status).toBe(200);
    expect(meRes.body).toMatchObject({ name: 'Client Uno', role: 'CLIENT', active: true });

    const patchRes = await request(app)
      .patch('/api/v1/me')
      .set('Cookie', cookie)
      .send({ name: 'Client Actualizado' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.name).toBe('Client Actualizado');

    const roleAttempt = await request(app)
      .patch('/api/v1/me')
      .set('Cookie', cookie)
      .send({ name: 'Hack', role: 'ADMIN' });
    expect(roleAttempt.status).toBe(400);
  });

  it('manages technician profile, public search by DIVIPOLA/category, and active-only catalog + AI reader', async () => {
    const app = createApp({ env });
    const catPlomeria = await CategoryModel.create({
      name: 'Plomería',
      slug: 'plomeria',
      description: 'Reparación de tuberías y fugas',
      active: true,
    });
    const catInactiva = await CategoryModel.create({
      name: 'Carpintería',
      slug: 'carpinteria',
      description: 'Inactiva temporalmente',
      active: false,
    });

    await ServiceModel.create({
      categoryId: catPlomeria._id,
      name: 'Fugas de agua',
      description: 'Detección y reparación',
      active: true,
    });
    await ServiceModel.create({
      categoryId: catPlomeria._id,
      name: 'Servicio oculto',
      description: 'Inactivo',
      active: false,
    });
    await ServiceModel.create({
      categoryId: catInactiva._id,
      name: 'Puertas madera',
      description: 'Padre inactivo',
      active: true,
    });

    // Public active categories & services + AI helper
    const catsRes = await request(app).get('/api/v1/categories');
    expect(catsRes.status).toBe(200);
    expect(catsRes.body).toHaveLength(1);
    expect(catsRes.body[0].slug).toBe('plomeria');

    const aiCats = await getActiveCategoriesForAI();
    expect(aiCats).toEqual([
      {
        id: catPlomeria._id.toString(),
        name: 'Plomería',
        slug: 'plomeria',
        description: 'Reparación de tuberías y fugas',
      },
    ]);

    const servicesRes = await request(app).get('/api/v1/services');
    expect(servicesRes.status).toBe(200);
    expect(servicesRes.body).toHaveLength(1);
    expect(servicesRes.body[0].name).toBe('Fugas de agua');

    // Register technician and update /technicians/me
    const techReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Mateo Plomero',
      email: 'mateo.plomero@example.com',
      password: 'PasswordSegura2026!',
      role: 'TECHNICIAN',
      consent: true,
    });
    const techLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'mateo.plomero@example.com',
      password: 'PasswordSegura2026!',
    });
    const techCookie = techLogin.headers['set-cookie']![0]!;

    // Reject inactive specialty
    const invalidSpec = await request(app)
      .put('/api/v1/technicians/me')
      .set('Cookie', techCookie)
      .send({
        specialtyIds: [catInactiva._id.toString()],
        departmentCode: '11',
        municipalityCode: '11001',
        available: true,
        bio: 'Plomero certificado',
        experienceYears: 5,
      });
    expect(invalidSpec.status).toBe(400);

    // Valid profile update
    const validUpdate = await request(app)
      .put('/api/v1/technicians/me')
      .set('Cookie', techCookie)
      .send({
        specialtyIds: [catPlomeria._id.toString()],
        departmentCode: '11',
        municipalityCode: '11001',
        available: true,
        bio: 'Plomero con 5 años de experiencia',
        experienceYears: 5,
      });
    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body.id).toBe(techReg.body.id);

    const ownTechRes = await request(app).get('/api/v1/technicians/me').set('Cookie', techCookie);
    expect(ownTechRes.status).toBe(200);
    expect(ownTechRes.body.experienceYears).toBe(5);

    const filteredServices = await request(app).get(
      `/api/v1/services?categoryId=${catPlomeria._id.toString()}`,
    );
    expect(filteredServices.status).toBe(200);
    expect(filteredServices.body).toHaveLength(1);

    const inactiveCatServices = await request(app).get(
      `/api/v1/services?categoryId=${catInactiva._id.toString()}`,
    );
    expect(inactiveCatServices.status).toBe(200);
    expect(inactiveCatServices.body).toHaveLength(0);

    // Public search filters
    const foundRes = await request(app).get(
      `/api/v1/technicians?categoryId=${catPlomeria._id.toString()}&departmentCode=11&municipalityCode=11001`,
    );
    expect(foundRes.status).toBe(200);
    expect(foundRes.body).toHaveLength(1);
    expect(foundRes.body[0]).toMatchObject({
      id: techReg.body.id,
      name: 'Mateo Plomero',
      available: true,
      departmentCode: '11',
      municipalityCode: '11001',
    });
    expect(foundRes.body[0].email).toBeUndefined();

    const otherCity = await request(app).get('/api/v1/technicians?municipalityCode=05001');
    expect(otherCity.status).toBe(200);
    expect(otherCity.body).toHaveLength(0);

    const detailRes = await request(app).get(`/api/v1/technicians/${techReg.body.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.id).toBe(techReg.body.id);
    expect(detailRes.body.email).toBeUndefined();
  });
});
