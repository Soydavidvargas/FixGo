import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Logger } from 'pino';
import swaggerUi from 'swagger-ui-express';
import { checkDatabaseHealth } from './config/database.js';
import type { AppEnv } from './config/env.js';
import { createLogger } from './config/logger.js';
import { loadOpenApiSpec, type OpenApiDocument } from './config/openapi.js';
import type { DatabaseHealthChecker } from './controllers/health.controller.js';
import { createErrorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createOriginGuard } from './middlewares/originGuard.js';
import { requestIdMiddleware } from './middlewares/requestId.js';
import { createHealthRouter } from './routes/health.routes.js';

export interface CreateAppOptions {
  env: AppEnv;
  logger?: Logger;
  checkDb?: DatabaseHealthChecker;
  openApiSpec?: OpenApiDocument;
  configureBeforeErrorHandlers?: ((app: Express) => void) | undefined;
}

/**
 * Builds the Express application cleanly separated from HTTP server startup
 * so integration tests can exercise the full middleware and routing pipeline.
 */
export function createApp(options: CreateAppOptions): Express {
  const logger =
    options.logger ?? createLogger({ level: options.env.LOG_LEVEL, env: options.env.NODE_ENV });
  const checkDb = options.checkDb ?? checkDatabaseHealth;
  const openApiSpec = options.openApiSpec ?? loadOpenApiSpec();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) =>
        'requestId' in req && typeof req.requestId === 'string' ? req.requestId : 'unknown',
      customProps: (req) => ({
        requestId:
          'requestId' in req && typeof req.requestId === 'string' ? req.requestId : 'unknown',
      }),
    }),
  );

  app.use(helmet());
  app.use(
    cors({
      origin: options.env.APP_ORIGIN,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '32kb' }));
  app.use(createOriginGuard(options.env.APP_ORIGIN));

  app.get('/api/v1/openapi.json', (_req, res) => {
    res.status(200).json(openApiSpec);
  });
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/v1', createHealthRouter({ checkDb }));

  if (options.configureBeforeErrorHandlers) {
    options.configureBeforeErrorHandlers(app);
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
