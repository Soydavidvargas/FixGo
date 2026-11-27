import type { NextFunction, Request, Response } from 'express';
import { InternalServerError } from '../errors/AppError.js';

export type DatabaseHealthChecker = () => Promise<boolean>;

/**
 * Controller for GET /api/v1/health verifying API availability and MongoDB ping (RNF-011).
 */
export function createHealthController(checkDb: DatabaseHealthChecker) {
  return async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const isHealthy = await checkDb();
      if (!isHealthy) {
        next(
          new InternalServerError(
            'Base de datos no disponible en este momento',
            'DATABASE_UNAVAILABLE',
          ),
        );
        return;
      }

      res.status(200).json({ status: 'ok' });
    } catch (error) {
      next(error);
    }
  };
}
