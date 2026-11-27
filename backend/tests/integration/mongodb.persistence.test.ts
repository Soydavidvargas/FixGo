import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';

const mongoUri = process.env['FIXGO_TEST_MONGODB_URI'];

function getIsolatedMongoUri(): string {
  const uri = mongoUri ?? '';
  const parsed = URL.parse(uri);
  if (
    !parsed ||
    parsed.protocol !== 'mongodb:' ||
    parsed.hostname !== '127.0.0.1' ||
    !parsed.port ||
    parsed.port === '27017' ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !/^\/fixgo_test_[a-f0-9]{32}$/.test(parsed.pathname)
  ) {
    throw new Error(
      'Se requiere MongoDB aislado en loopback con puerto y base exclusivos de prueba',
    );
  }

  return uri;
}

function probeCollection() {
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB de pruebas no conectado');
  return db.collection<{ value: string }>('qa_persistence_probe');
}

describe.runIf(mongoUri !== undefined)('MongoDB real (instancia aislada)', () => {
  it('conserva el fixture al reiniciar la conexión y recrear la aplicación', async () => {
    const uri = getIsolatedMongoUri();
    const env = parseEnv({
      NODE_ENV: 'test',
      MONGODB_URI: uri,
      JWT_SECRET: 'synthetic-test-key-used-by-fixture',
    });
    const logger = createLogger({ env: 'test', level: 'silent' });

    try {
      await connectDatabase(uri, logger);
      const initialApp = createApp({ env, logger });
      await request(initialApp).get('/api/v1/health').expect(200, { status: 'ok' });
      const { insertedId } = await probeCollection().insertOne({ value: 'synthetic-fixture' });

      await disconnectDatabase(logger);
      await request(initialApp).get('/api/v1/health').expect(500);
      await connectDatabase(uri, logger);

      const restartedApp = createApp({ env, logger });
      await request(restartedApp).get('/api/v1/health').expect(200, { status: 'ok' });
      const persisted = await probeCollection().findOne({ _id: insertedId });
      expect(persisted?.value).toBe('synthetic-fixture');
    } finally {
      await disconnectDatabase(logger);
    }
  }, 20_000);
});
