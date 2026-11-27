import { Router, type RequestHandler } from 'express';
import { reviewController } from '../controllers/review.controller.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import {
  idParamSchema,
  paginationQuerySchema,
  validateBody,
  validateParams,
  validateQuery,
} from '../validators/common.validators.js';
import { createReviewSchema } from '../validators/request.validators.js';

export interface ReviewRouterDependencies {
  requireAuth: RequestHandler;
}

export function createReviewRouter({ requireAuth }: ReviewRouterDependencies): Router {
  const router = Router();

  router.post(
    '/requests/:id/review',
    requireAuth,
    requireRole('CLIENT'),
    validateParams(idParamSchema),
    validateBody(createReviewSchema),
    reviewController.create,
  );

  router.get(
    '/technicians/:id/reviews',
    validateParams(idParamSchema),
    validateQuery(paginationQuerySchema),
    reviewController.listForTechnician,
  );

  return router;
}
