import { PassThrough } from 'node:stream';
import type { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';

const testEnv = parseEnv({
  NODE_ENV: 'test',
  PORT: '3000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/fixgo_test',
  JWT_SECRET: 'super_secret_test_key_with_at_least_32_characters',
  SESSION_TTL_SECONDS: '3600',
  APP_ORIGIN: 'http://localhost:5173',
  AI_TIMEOUT_MS: '15000',
  LOG_LEVEL: 'silent',
});

function buildTestApp(options?: {
  checkDb?: () => Promise<boolean>;
  configureExtraRoutes?: (app: ReturnType<typeof createApp>) => void;
}) {
  const destination = new PassThrough();
  const logger = createLogger({ level: 'silent', env: 'test', destination });
  return createApp({
    env: testEnv,
    logger,
    checkDb: options?.checkDb ?? (async () => true),
    configureBeforeErrorHandlers: options?.configureExtraRoutes,
  });
}

describe('Infrastructure integration', () => {
  it('GET /api/v1/health returns 200 { status: "ok" } and security headers when DB is healthy', async () => {
    const app = buildTestApp({ checkDb: async () => true });

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('GET /api/v1/health returns 500 with Error schema when DB check fails', async () => {
    const app = buildTestApp({ checkDb: async () => false });

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(500);
    expect(Object.keys(res.body).sort()).toEqual(['code', 'message', 'requestId']);
    expect(res.body.code).toBe('DATABASE_UNAVAILABLE');
    expect(typeof res.body.requestId).toBe('string');
  });

  it('GET /api/v1/openapi.json serves OpenAPI 3.0.3 specification', async () => {
    const app = buildTestApp();

    const res = await request(app).get('/api/v1/openapi.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toBe('FixGo API');
  });

  it('GET /api/v1/docs/ serves Swagger UI HTML', async () => {
    const app = buildTestApp();

    const res = await request(app).get('/api/v1/docs/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.text).toContain('Swagger UI');
  });

  it('propagates valid X-Request-Id and replaces invalid X-Request-Id', async () => {
    const app = buildTestApp();

    const validRes = await request(app)
      .get('/api/v1/health')
      .set('X-Request-Id', 'req_trace-12345678');
    expect(validRes.headers['x-request-id']).toBe('req_trace-12345678');

    const invalidRes = await request(app)
      .get('/api/v1/health')
      .set('X-Request-Id', 'invalid-chars!<script>');
    expect(invalidRes.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it('returns 404 with standard Error payload on unknown routes', async () => {
    const app = buildTestApp();

    const res = await request(app).get('/api/v1/non-existent-route');

    expect(res.status).toBe(404);
    expect(Object.keys(res.body).sort()).toEqual(['code', 'message', 'requestId']);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  it('prevents storage of API responses and excludes untrusted paths from HTTP logs', async () => {
    const stream = new PassThrough();
    const chunks: string[] = [];
    stream.on('data', (chunk: Buffer) => chunks.push(chunk.toString()));
    const logger = createLogger({ level: 'info', env: 'test', destination: stream });
    const app = createApp({ env: testEnv, logger, checkDb: async () => true });
    const healthy = await request(app).get('/api/v1/health').expect(200);
    const missing = await request(app)
      .get('/api/v1/qa-private-path?input=qa-private-query')
      .expect(404);
    expect(healthy.headers['cache-control']).toBe('no-store');
    expect(missing.headers['cache-control']).toBe('no-store');
    const logs = chunks.join('');
    expect(logs).toContain(healthy.headers['x-request-id']);
    expect(logs).not.toMatch(/qa-private-path|qa-private-query/);
  });

  it('returns 400 INVALID_JSON on malformed JSON payload', async () => {
    const app = buildTestApp();

    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_JSON');
    expect(typeof res.body.requestId).toBe('string');
  });

  it('returns 413 PAYLOAD_TOO_LARGE when JSON body exceeds 32 KB', async () => {
    const app = buildTestApp();
    const oversizedPayload = JSON.stringify({ data: 'x'.repeat(35 * 1024) });

    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send(oversizedPayload);

    expect(res.status).toBe(413);
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
    expect(typeof res.body.requestId).toBe('string');
  });

  it('returns 403 FORBIDDEN_ORIGIN on mutating requests from untrusted Origin', async () => {
    const app = buildTestApp();

    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example.com')
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN_ORIGIN');
    expect(typeof res.body.requestId).toBe('string');
  });

  it('masks unexpected non-operational errors without leaking internal details', async () => {
    const app = buildTestApp({
      configureExtraRoutes: (instance) => {
        instance.get('/api/v1/boom', (_req: Request, _res: Response, next: NextFunction) => {
          next(new Error('SENSITIVE_DB_PASSWORD_LEAK'));
        });
      },
    });

    const res = await request(app).get('/api/v1/boom');

    expect(res.status).toBe(500);
    expect(Object.keys(res.body).sort()).toEqual(['code', 'message', 'requestId']);
    expect(res.body.code).toBe('INTERNAL_ERROR');
    expect(res.body.message).toBe('Error interno del servidor');
    expect(JSON.stringify(res.body)).not.toContain('SENSITIVE_DB_PASSWORD_LEAK');
  });
});
