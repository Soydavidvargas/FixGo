import { Router, type RequestHandler } from 'express';
import { profileController } from '../controllers/profile.controller.js';
import { requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../validators/common.validators.js';
import { profileUpdateSchema, technicianUpdateSchema } from '../validators/profile.validators.js';

export interface ProfileRouterDependencies {
  requireAuth: RequestHandler;
}

/**
 * Protected personal and technician profile routes aligned with OpenAPI (RF-004, RF-005).
 */
export function createProfileRouter({ requireAuth }: ProfileRouterDependencies): Router {
  const router = Router();

  router.get('/me', requireAuth, profileController.getMe);
  router.patch('/me', requireAuth, validateBody(profileUpdateSchema), profileController.patchMe);

  router.get(
    '/technicians/me',
    requireAuth,
    requireRole('TECHNICIAN'),
    profileController.getTechnicianMe,
  );
  router.put(
    '/technicians/me',
    requireAuth,
    requireRole('TECHNICIAN'),
    validateBody(technicianUpdateSchema),
    profileController.putTechnicianMe,
  );

  return router;
}
