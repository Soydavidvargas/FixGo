import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../errors/AppError.js';
import { SESSION_COOKIE_NAME, verifyActiveSession } from '../services/auth.service.js';
import type { UserRole } from '../types/express.js';

/**
 * Authenticates requests from the HttpOnly session cookie, verifying JWT,
 * revocable session record in MongoDB, and user.active === true (RF-002, RF-003, RN-015).
 */
export function createAuthMiddleware(jwtSecret: string): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const cookies = req.cookies as Record<string, unknown> | undefined;
      const token = cookies?.[SESSION_COOKIE_NAME];
      if (typeof token !== 'string' || token.length === 0) {
        next(new UnauthorizedError('Autenticación requerida', 'UNAUTHORIZED'));
        return;
      }

      req.auth = await verifyActiveSession(token, jwtSecret);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Authorizes requests matching any of the allowed FixGo roles (RF-003).
 */
export function requireRole(...allowedRoles: readonly UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new UnauthorizedError('Autenticación requerida', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      next(new ForbiddenError('No tiene permisos para realizar esta acción', 'FORBIDDEN'));
      return;
    }

    next();
  };
}

/**
 * Enforces resource ownership (anti-enumeration 404 on foreign resource access, TRD 08).
 */
export function assertOwnership(
  ownerId: string,
  actorId: string,
  actorRole: UserRole,
  allowAdmin = false,
): void {
  if (allowAdmin && actorRole === 'ADMIN') {
    return;
  }
  if (ownerId !== actorId) {
    throw new NotFoundError('Recurso no encontrado', 'NOT_FOUND');
  }
}
