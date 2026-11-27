import mongoose from 'mongoose';
import type { Logger } from 'pino';

/**
 * Connects Mongoose to MongoDB with deterministic timeouts.
 */
export async function connectDatabase(uri: string, logger: Logger): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });
  logger.info('Conexión a MongoDB establecida');
}

/**
 * Closes the active Mongoose connection cleanly during graceful shutdown.
 */
export async function disconnectDatabase(logger?: Logger): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger?.info('Conexión a MongoDB cerrada');
  }
}

/**
 * Verifies MongoDB readiness via connection state and admin ping.
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }
  try {
    const ping = await mongoose.connection.db.admin().ping();
    return ping['ok'] === 1;
  } catch {
    return false;
  }
}
