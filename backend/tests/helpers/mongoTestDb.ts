import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv, type AppEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/config/logger.js';

export function getIsolatedTestMongoUri(): string | null {
  const uri = process.env['FIXGO_TEST_MONGODB_URI'];
  if (!uri) {
    return null;
  }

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
      'FIXGO_TEST_MONGODB_URI debe apuntar a 127.0.0.1 en puerto != 27017 con base /fixgo_test_<32hex>',
    );
  }

  return uri;
}

export function createTestEnv(
  mongoUri: string,
  overrides?: Partial<Record<string, string>>,
): AppEnv {
  return parseEnv({
    NODE_ENV: 'test',
    PORT: '3000',
    MONGODB_URI: mongoUri,
    JWT_SECRET: 'synthetic-test-key-used-by-fixture-32chars',
    SESSION_TTL_SECONDS: '3600',
    APP_ORIGIN: 'http://localhost:5173',
    AI_TIMEOUT_MS: '15000',
    LOG_LEVEL: 'silent',
    ...overrides,
  });
}

export async function connectIsolatedTestDb(uri: string): Promise<void> {
  const logger = createLogger({ env: 'test', level: 'silent' });
  await connectDatabase(uri, logger);
  await Promise.all(
    Object.values(mongoose.models).map(async (model) => {
      await model.syncIndexes();
    }),
  );
}

export async function clearIsolatedTestDb(): Promise<void> {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Base de pruebas no conectada');
  }
  const collections = await db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function disconnectIsolatedTestDb(): Promise<void> {
  await disconnectDatabase();
}
