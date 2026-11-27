import { Router, type RequestHandler } from 'express';
import { requestController } from '../controllers/request.controller.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import {
  idParamSchema,
  validateBody,
  validateParams,
  validateQuery,
} from '../validators/common.validators.js';
import {
  createRequestSchema,
  listRequestsQuerySchema,
  updateStatusSchema,
} from '../validators/request.validators.js';

export interface RequestRouterDependencies {
  requireAuth: RequestHandler;
}

export function createRequestRouter({ requireAuth }: RequestRouterDependencies): Router {
  const router = Router();

  router.post(
    '/requests',
    requireAuth,
    requireRole('CLIENT'),
    validateBody(createRequestSchema),
    requestController.create,
  );
  router.get(
    '/requests',
    requireAuth,
    requireRole('CLIENT', 'TECHNICIAN'),
    validateQuery(listRequestsQuerySchema),
    requestController.list,
  );
  router.get(
    '/requests/:id',
    requireAuth,
    requireRole('CLIENT', 'TECHNICIAN', 'ADMIN'),
    validateParams(idParamSchema),
    requestController.getById,
  );
  router.patch(
    '/requests/:id/status',
    requireAuth,
    requireRole('CLIENT', 'TECHNICIAN'),
    validateParams(idParamSchema),
    validateBody(updateStatusSchema),
    requestController.updateStatus,
  );

  return router;
}
