import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../errors/AppError.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Enforces Origin header matching APP_ORIGIN on mutating HTTP requests (TRD 03).
 * Requests without an Origin header (e.g., server-to-server or same-host non-browser calls)
 * are allowed here and guarded by SameSite=Lax HttpOnly session cookies.
 */
export function createOriginGuard(allowedOrigin: string) {
  const normalizedAllowed = new URL(allowedOrigin).origin;

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const originHeader = req.header('origin');
    if (!originHeader) {
      next();
      return;
    }

    try {
      const requestOrigin = new URL(originHeader).origin;
      if (requestOrigin !== normalizedAllowed) {
        next(new ForbiddenError('Origen de solicitud no autorizado', 'FORBIDDEN_ORIGIN'));
        return;
      }
      next();
    } catch {
      next(new ForbiddenError('Origen de solicitud inválido', 'FORBIDDEN_ORIGIN'));
    }
  };
}
