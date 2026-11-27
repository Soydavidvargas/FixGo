import { Router } from 'express';
import { catalogController } from '../controllers/catalog.controller.js';
import { idParamSchema, validateParams, validateQuery } from '../validators/common.validators.js';
import {
  servicesQuerySchema,
  techniciansSearchQuerySchema,
} from '../validators/profile.validators.js';

/**
 * Public catalog & technician search routes aligned with OpenAPI (RF-006..RF-009).
 */
export function createCatalogRouter(): Router {
  const router = Router();

  router.get('/categories', catalogController.getCategories);
  router.get('/services', validateQuery(servicesQuerySchema), catalogController.getServices);
  router.get(
    '/technicians',
    validateQuery(techniciansSearchQuerySchema),
    catalogController.getTechnicians,
  );
  router.get(
    '/technicians/:id',
    validateParams(idParamSchema),
    catalogController.getTechnicianById,
  );

  return router;
}
