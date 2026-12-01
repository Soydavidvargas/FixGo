import type { Server } from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { loadEnv } from './config/env.js';
import { createLogger } from './config/logger.js';
import { RequestModel } from './models/request.model.js';

async function startServer(): Promise<void> {
  const env = loadEnv();
  const logger = createLogger({ level: env.LOG_LEVEL, env: env.NODE_ENV });

  await connectDatabase(env.MONGODB_URI, logger);
  await RequestModel.init();

  const app = createApp({ env, logger });
  const server: Server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Servidor HTTP FixGo iniciado');
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Iniciando cierre ordenado del servidor');
    server.close(async (closeError) => {
      if (closeError) {
        logger.error({ err: closeError }, 'Error al cerrar servidor HTTP');
      }
      await disconnectDatabase(logger);
      process.exit(closeError ? 1 : 0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

startServer().catch((error: unknown) => {
  const fallbackLogger = createLogger({
    level: 'error',
    env: process.env['NODE_ENV'] === 'production' ? 'production' : 'development',
  });
  fallbackLogger.fatal(
    { errName: error instanceof Error ? error.name : 'UnknownError' },
    'Fallo crítico al iniciar el servidor FixGo',
  );
  process.exit(1);
});
