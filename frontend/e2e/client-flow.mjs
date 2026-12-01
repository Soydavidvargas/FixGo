import assert from 'node:assert/strict';
import console from 'node:console';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { URL, pathToFileURL } from 'node:url';
import express from 'express';
import { createApp } from '../../backend/dist/app.js';
import { connectDatabase, disconnectDatabase } from '../../backend/dist/config/database.js';
import { parseEnv } from '../../backend/dist/config/env.js';
import { createLogger } from '../../backend/dist/config/logger.js';
import { CategoryModel } from '../../backend/dist/models/category.model.js';
import { RequestModel } from '../../backend/dist/models/request.model.js';
import { ServiceModel } from '../../backend/dist/models/service.model.js';
import { TechnicianProfileModel } from '../../backend/dist/models/technicianProfile.model.js';
import { UserModel } from '../../backend/dist/models/user.model.js';
import { hashPassword } from '../../backend/dist/services/auth.service.js';

const mongo = new URL(process.env.FIXGO_TEST_MONGODB_URI ?? 'http://invalid');
assert(
  mongo.protocol === 'mongodb:' &&
    mongo.hostname === '127.0.0.1' &&
    mongo.port &&
    mongo.port !== '27017' &&
    !mongo.username &&
    !mongo.password &&
    !mongo.search &&
    !mongo.hash &&
    /^\/fixgo_test_[a-f\d]{32}$/.test(mongo.pathname),
  'MongoDB de E2E debe ser efímero y local.',
);
const dist = resolve('frontend/dist');
const index = resolve(dist, 'index.html');
assert(existsSync(index), 'Ejecuta primero npm run build:frontend y npm run build.');
const { chromium } = await import(
  process.env.FIXGO_PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.FIXGO_PLAYWRIGHT_MODULE).href
    : 'playwright'
);

const logger = createLogger({ env: 'test', level: 'silent' });
const host = express();
const listener = await new Promise((ready, reject) => {
  const server = host.listen(0, '127.0.0.1', () => ready(server));
  server.once('error', reject);
});
let browser;
try {
  const origin = 'http://127.0.0.1:' + listener.address().port;
  const env = parseEnv({
    NODE_ENV: 'test',
    MONGODB_URI: mongo.href,
    JWT_SECRET: 'fixture-solo-para-navegacion-aislada',
    APP_ORIGIN: origin,
    GEMINI_ENABLED: 'false',
    GEMINI_API_KEY: '',
    GEMINI_MODEL: '',
  });
  await connectDatabase(mongo.href, logger);
  const api = createApp({ env, logger });
  host.use((req, res, next) => (req.path.startsWith('/api/') ? api(req, res, next) : next()));
  host.use(express.static(dist));
  host.get(/.*/, (_req, res) => res.sendFile(index));

  const category = await CategoryModel.create({
    name: 'Electricidad E2E',
    slug: 'electricidad-e2e',
    description: 'Categoría ficticia',
    active: true,
  });
  const service = await ServiceModel.create({
    categoryId: category.id,
    name: 'Revisión eléctrica E2E',
    description: 'Servicio ficticio',
    active: true,
  });
  const password = 'FixtureCliente-E2E-2026!';
  const passwordHash = await hashPassword(password);
  const client = await UserModel.create({
    name: 'Cliente E2E',
    email: 'client-e2e@example.com',
    passwordHash,
    role: 'CLIENT',
    active: true,
    consentAt: new Date(),
  });
  const technician = await UserModel.create({
    name: 'Técnico E2E',
    email: 'technician-e2e@example.com',
    passwordHash,
    role: 'TECHNICIAN',
    active: true,
    consentAt: new Date(),
  });
  await TechnicianProfileModel.create({
    userId: technician.id,
    specialtyIds: [category.id],
    departmentCode: '05',
    municipalityCode: '05001',
    bio: 'Perfil ficticio',
    experienceYears: 2,
    available: true,
  });

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const providerRequests = [];
  await context.route('**/*', (route) => {
    const target = new URL(route.request().url());
    if (target.hostname.endsWith('googleapis.com')) providerRequests.push(target.hostname);
    return target.origin === origin ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  await page.goto(origin + '/client/requests/new');
  await page.waitForURL('**/login');
  await page.getByLabel(/correo electrónico/i).fill(client.email);
  await page.getByLabel(/^contraseña/i).fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.waitForURL('**/client/requests/new');
  await page.getByRole('button', { name: 'Electricidad E2E' }).click();
  await page.locator('#request-service').selectOption(service.id);
  await page.locator('#request-description').fill('Revisar una instalación eléctrica de prueba.');
  await page.locator('#new-request-department').selectOption('05');
  await page.locator('#new-request-municipality').selectOption('05001');
  await page.locator('#request-address').fill('Dirección ficticia QA 123');
  await page.getByRole('button', { name: 'Seleccionar técnico' }).click();
  await page.getByRole('button', { name: 'Confirmar solicitud' }).click();
  await page.getByText('Solicitud registrada correctamente').waitFor({ state: 'visible' });

  await page.getByRole('link', { name: 'Ver detalle y seguimiento' }).click();
  await page.getByText('Seguimiento de estados').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Cancelar solicitud' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /cancelar solicitud/i })
    .click();
  await page.getByText('Cancelada', { exact: true }).first().waitFor({ state: 'visible' });
  assert.equal(await RequestModel.countDocuments({ clientId: client.id }), 1);
  assert.equal((await RequestModel.findOne({ clientId: client.id }).lean()).status, 'CANCELLED');
  assert.equal(providerRequests.length, 0);
  console.log(
    'E2E cliente: login, selección manual, creación real, detalle y cancelación aprobados.',
  );
} finally {
  await browser?.close();
  await new Promise((done) => listener.close(done));
  await disconnectDatabase(logger);
}
