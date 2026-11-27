import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express, type RequestHandler, type Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Logger } from 'pino';
import swaggerUi from 'swagger-ui-express';
import { checkDatabaseHealth } from './config/database.js';
import type { AppEnv } from './config/env.js';
import { createLogger } from './config/logger.js';
import { loadOpenApiSpec, type OpenApiDocument } from './config/openapi.js';
import type { DatabaseHealthChecker } from './controllers/health.controller.js';
import { createAuthMiddleware, requireRole } from './middlewares/auth.middleware.js';
import { createErrorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createOriginGuard } from './middlewares/originGuard.js';
import { createAiRateLimiter, createLoginRateLimiter } from './middlewares/rateLimit.middleware.js';
import { requestIdMiddleware } from './middlewares/requestId.js';
import type { ActiveCategorySummary } from './modules/recommendations/recommendations.contract.js';
import { createRecommendationsRouter } from './modules/recommendations/recommendations.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createCatalogRouter } from './routes/catalog.routes.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createProfileRouter } from './routes/profile.routes.js';
import { createRequestRouter } from './routes/request.routes.js';
import { createReviewRouter } from './routes/review.routes.js';
import { SESSION_COOKIE_NAME } from './services/auth.service.js';
import { getActiveCategoriesForAI } from './services/catalog.service.js';

/**
 * Dependencies injected into Codex's PB-10 recommendations router factory
 * so POST /api/v1/recommendations reuses FixGo auth, rate limiting, and active catalog queries.
 */
export interface RecommendationsMountDeps {
  env: AppEnv;
  logger: Logger;
  requireAuth: RequestHandler;
  requireClientRole: RequestHandler;
  aiRateLimiter: RateLimitRequestHandler;
  getActiveCategories: () => Promise<ActiveCategorySummary[]>;
}

export interface CreateAppOptions {
  env: AppEnv;
  logger?: Logger;
  checkDb?: DatabaseHealthChecker;
  openApiSpec?: OpenApiDocument;
  loginRateLimitMax?: number;
  aiRateLimitMax?: number;
  recommendationsRouterFactory?: ((deps: RecommendationsMountDeps) => Router) | undefined;
  configureBeforeErrorHandlers?: ((app: Express) => void) | undefined;
}

function stripQueryFromUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') {
    return '/';
  }
  const qIdx = rawUrl.indexOf('?');
  return qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl;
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
      serializers: {
        req: (req: { method?: string; url?: string }) => ({
          method: req.method,
          url: stripQueryFromUrl(req.url),
        }),
      },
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
  app.use(
    createOriginGuard({
      allowedOrigin: options.env.APP_ORIGIN,
      sessionCookieName: SESSION_COOKIE_NAME,
      requireOriginWithCookie: options.env.NODE_ENV === 'production',
    }),
  );

  if (options.env.ENABLE_SWAGGER) {
    app.get('/api/v1/openapi.json', (_req, res) => {
      res.status(200).json(openApiSpec);
    });
    app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  }

  app.use('/api/v1', createHealthRouter({ checkDb }));

  const requireAuth = createAuthMiddleware(options.env.JWT_SECRET);
  const requireClientRole = requireRole('CLIENT');
  const loginRateLimiter = createLoginRateLimiter(
    options.loginRateLimitMax !== undefined ? { max: options.loginRateLimitMax } : undefined,
  );
  const aiRateLimiter = createAiRateLimiter(
    options.aiRateLimitMax !== undefined ? { max: options.aiRateLimitMax } : undefined,
  );

  app.use(
    '/api/v1/auth',
    createAuthRouter({
      env: options.env,
      requireAuth,
      loginRateLimiter,
    }),
  );
  app.use('/api/v1', createProfileRouter({ requireAuth }));
  app.use('/api/v1', createCatalogRouter());
  app.use('/api/v1', createRequestRouter({ requireAuth }));
  app.use('/api/v1', createReviewRouter({ requireAuth }));
  app.use('/api/v1/admin', createAdminRouter({ requireAuth }));

  const recommendationsRouterFactory =
    options.recommendationsRouterFactory ?? createRecommendationsRouter;
  app.use(
    '/api/v1',
    recommendationsRouterFactory({
      env: options.env,
      logger,
      requireAuth,
      requireClientRole,
      aiRateLimiter,
      getActiveCategories: getActiveCategoriesForAI,
    }),
  );

  if (options.configureBeforeErrorHandlers) {
    options.configureBeforeErrorHandlers(app);
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
