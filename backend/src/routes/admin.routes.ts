import { Router, type RequestHandler } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import {
  activeInputSchema,
  adminRequestsQuerySchema,
  categoryInputSchema,
  serviceInputSchema,
} from '../validators/admin.validators.js';
import {
  idParamSchema,
  paginationQuerySchema,
  validateBody,
  validateParams,
  validateQuery,
} from '../validators/common.validators.js';

export interface AdminRouterDependencies {
  requireAuth: RequestHandler;
}

export function createAdminRouter({ requireAuth }: AdminRouterDependencies): Router {
  const router = Router();
  const requireAdmin = [requireAuth, requireRole('ADMIN')];

  router.get('/categories', ...requireAdmin, adminController.getCategories);
  router.post(
    '/categories',
    ...requireAdmin,
    validateBody(categoryInputSchema),
    adminController.createCategory,
  );
  router.put(
    '/categories/:id',
    ...requireAdmin,
    validateParams(idParamSchema),
    validateBody(categoryInputSchema),
    adminController.updateCategory,
  );

  router.get('/services', ...requireAdmin, adminController.getServices);
  router.post(
    '/services',
    ...requireAdmin,
    validateBody(serviceInputSchema),
    adminController.createService,
  );
  router.put(
    '/services/:id',
    ...requireAdmin,
    validateParams(idParamSchema),
    validateBody(serviceInputSchema),
    adminController.updateService,
  );

  router.get(
    '/users',
    ...requireAdmin,
    validateQuery(paginationQuerySchema),
    adminController.getUsers,
  );
  router.patch(
    '/users/:id/active',
    ...requireAdmin,
    validateParams(idParamSchema),
    validateBody(activeInputSchema),
    adminController.setUserActive,
  );

  router.get('/metrics', ...requireAdmin, adminController.getMetrics);
  router.get(
    '/requests',
    ...requireAdmin,
    validateQuery(adminRequestsQuerySchema),
    adminController.getRequests,
  );

  return router;
}
