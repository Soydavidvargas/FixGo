import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { URL } from 'node:url';
import { createApp } from '../../dist/app.js';
import { connectDatabase, disconnectDatabase } from '../../dist/config/database.js';
import { parseEnv } from '../../dist/config/env.js';
import { createLogger } from '../../dist/config/logger.js';
import { CategoryModel } from '../../dist/models/category.model.js';
import { RequestModel } from '../../dist/models/request.model.js';
import { ServiceModel } from '../../dist/models/service.model.js';
import { TechnicianProfileModel } from '../../dist/models/technicianProfile.model.js';
import { UserModel } from '../../dist/models/user.model.js';
import { hashPassword } from '../../dist/services/auth.service.js';

const uri = new URL(process.env.FIXGO_TEST_MONGODB_URI ?? 'http://invalid');
assert(
  uri.protocol === 'mongodb:' &&
    uri.hostname === '127.0.0.1' &&
    uri.port &&
    uri.port !== '27017' &&
    !uri.username &&
    !uri.password &&
    !uri.search &&
    !uri.hash &&
    /^\/fixgo_test_[a-f\d]{32}$/.test(uri.pathname),
  'La carga requiere MongoDB efímero local y una base exclusiva de pruebas.',
);
const users = 20;
const warmupMs = 3_000;
const durationMs = 15_000;
const password = randomUUID();
const logger = createLogger({ env: 'test', level: 'silent' });
let listener;

function summarize(samples, elapsedSeconds) {
  const times = samples.map(({ elapsed }) => elapsed).sort((a, b) => a - b);
  const percentile = (p) => Number(times[Math.ceil(times.length * p) - 1].toFixed(2));
  const errors = samples.filter(({ ok }) => !ok).length;
  return {
    n: samples.length,
    p50_ms: percentile(0.5),
    p95_ms: percentile(0.95),
    p99_ms: percentile(0.99),
    rps: Number((samples.length / elapsedSeconds).toFixed(2)),
    errors,
    error_pct: Number(((100 * errors) / samples.length).toFixed(2)),
  };
}

try {
  await connectDatabase(uri.href, logger);
  await RequestModel.init();
  const category = await CategoryModel.create({
    name: 'Categoría de carga QA',
    slug: 'carga-qa',
    description: 'Categoría sintética',
    active: true,
  });
  const service = await ServiceModel.create({
    categoryId: category.id,
    name: 'Servicio de carga',
    description: 'Servicio sintético',
    active: true,
  });
  const passwordHash = await hashPassword(password);
  const accounts = await UserModel.insertMany(
    Array.from({ length: users + 1 }, (_, index) => ({
      name: `Cuenta carga ${index}`,
      email: `carga-${index}@example.test`,
      passwordHash,
      role: index === users ? 'TECHNICIAN' : 'CLIENT',
      active: true,
      consentAt: new Date(),
    })),
  );
  const technician = accounts.pop();
  await TechnicianProfileModel.create({
    userId: technician.id,
    specialtyIds: [category.id],
    departmentCode: '05',
    municipalityCode: '05001',
    bio: 'Perfil sintético',
    experienceYears: 2,
    available: true,
  });
  const appOrigin = 'http://localhost:5173';
  const env = parseEnv({
    NODE_ENV: 'production',
    MONGODB_URI: uri.href,
    JWT_SECRET: randomUUID(),
    APP_ORIGIN: appOrigin,
    GEMINI_ENABLED: 'false',
  });
  const app = createApp({ env, logger });
  listener = await new Promise((ready, reject) => {
    const server = app.listen(0, '127.0.0.1', () => ready(server));
    server.once('error', reject);
  });
  const base = `http://127.0.0.1:${listener.address().port}/api/v1`;
  const cookies = [];
  for (const account of accounts) {
    const result = await globalThis.fetch(base + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: appOrigin },
      body: JSON.stringify({ email: account.email, password }),
      signal: globalThis.AbortSignal.timeout(7000),
    });
    assert.equal(result.status, 200);
    const session = result.headers.getSetCookie()[0];
    assert.match(session, /; HttpOnly/i);
    assert.match(session, /; Secure/i);
    assert.match(session, /; SameSite=Lax/i);
    cookies.push(session.split(';')[0]);
    await result.arrayBuffer();
  }

  const operations = [
    { label: 'GET /categories', path: '/categories' },
    { label: 'GET /services', path: '/services?categoryId=' + category.id },
    { label: 'GET /technicians', path: '/technicians?departmentCode=05&municipalityCode=05001' },
    { label: 'GET /me', path: '/me' },
    { label: 'GET /requests', path: '/requests?limit=10' },
    { label: 'POST /requests', path: '/requests', write: true },
  ];
  const body = JSON.stringify({
    technicianId: technician.id,
    serviceId: service.id,
    description: 'Descripción sintética del ensayo local',
    location: { departmentCode: '05', municipalityCode: '05001', address: 'Dirección ficticia QA' },
  });

  async function runFor(ms) {
    const deadline = performance.now() + ms;
    const samples = [];
    await Promise.all(
      cookies.map(async (cookie, worker) => {
        let index = worker;
        while (performance.now() < deadline) {
          const operation = operations[index++ % operations.length];
          const start = performance.now();
          let ok = false;
          try {
            const headers = { Cookie: cookie, Origin: appOrigin };
            const response = await globalThis.fetch(base + operation.path, {
              method: operation.write ? 'POST' : 'GET',
              headers: operation.write
                ? {
                    ...headers,
                    'Content-Type': 'application/json',
                    'Idempotency-Key': randomUUID(),
                  }
                : headers,
              body: operation.write ? body : undefined,
              signal: globalThis.AbortSignal.timeout(7000),
            });
            await response.arrayBuffer();
            ok = response.status === (operation.write ? 201 : 200);
          } catch {
            // Report transport and timeouts in the error rate without printing payloads.
          }
          samples.push({ label: operation.label, elapsed: performance.now() - start, ok });
        }
      }),
    );
    return samples;
  }
  await runFor(warmupMs);
  const started = performance.now();
  const samples = await runFor(durationMs);
  const seconds = (performance.now() - started) / 1000;
  const totals = summarize(samples, seconds);
  process.stdout.write(
    JSON.stringify(
      {
        users,
        elapsed_s: Number(seconds.toFixed(2)),
        warmup_s: warmupMs / 1000,
        totals,
        endpoints: Object.fromEntries(
          operations.map(({ label }) => [
            label,
            summarize(
              samples.filter((sample) => sample.label === label),
              seconds,
            ),
          ]),
        ),
      },
      null,
      2,
    ) + '\n',
  );
  assert.equal(totals.errors, 0, 'La muestra tuvo errores HTTP o de transporte.');
  assert(totals.p95_ms < 2000, 'RNF-007 exige p95 inferior a 2 segundos.');
} finally {
  if (listener) await new Promise((done) => listener.close(done));
  await disconnectDatabase(logger);
}
