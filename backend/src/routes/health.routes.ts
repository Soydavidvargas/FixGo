import { Router } from 'express';
import {
  createHealthController,
  type DatabaseHealthChecker,
} from '../controllers/health.controller.js';

export interface HealthRouterDependencies {
  checkDb: DatabaseHealthChecker;
}

/**
 * Mounts public health check endpoint aligned with OpenAPI /health.
 */
export function createHealthRouter({ checkDb }: HealthRouterDependencies): Router {
  const router = Router();
  router.get('/health', createHealthController(checkDb));
  return router;
}
