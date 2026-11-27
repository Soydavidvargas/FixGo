import { Router, type RequestHandler } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import type { AppEnv } from '../config/env.js';
import { createAuthController } from '../controllers/auth.controller.js';
import { loginSchema, registerSchema } from '../validators/auth.validators.js';
import { validateBody } from '../validators/common.validators.js';

export interface AuthRouterDependencies {
  env: Pick<AppEnv, 'JWT_SECRET' | 'SESSION_TTL_SECONDS' | 'NODE_ENV'>;
  requireAuth: RequestHandler;
  loginRateLimiter: RateLimitRequestHandler;
}

/**
 * Mounts /auth/register, /auth/login, and /auth/logout aligned with OpenAPI.
 */
export function createAuthRouter({
  env,
  requireAuth,
  loginRateLimiter,
}: AuthRouterDependencies): Router {
  const router = Router();
  const controller = createAuthController(env);

  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', loginRateLimiter, validateBody(loginSchema), controller.login);
  router.post('/logout', requireAuth, controller.logout);

  return router;
}
