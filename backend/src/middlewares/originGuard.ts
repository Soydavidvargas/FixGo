import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../errors/AppError.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export interface OriginGuardOptions {
  allowedOrigin: string;
  sessionCookieName?: string;
  requireOriginWithCookie?: boolean;
}

/**
 * Enforces Origin header matching APP_ORIGIN on mutating HTTP requests (TRD 03).
 * In production (or when requireOriginWithCookie=true), mutating requests carrying a
 * session cookie must present a matching Origin header.
 */
export function createOriginGuard(options: string | OriginGuardOptions) {
  const resolved =
    typeof options === 'string'
      ? {
          allowedOrigin: options,
          sessionCookieName: 'fixgo_session',
          requireOriginWithCookie: false,
        }
      : {
          allowedOrigin: options.allowedOrigin,
          sessionCookieName: options.sessionCookieName ?? 'fixgo_session',
          requireOriginWithCookie: options.requireOriginWithCookie ?? false,
        };

  const normalizedAllowed = new URL(resolved.allowedOrigin).origin;

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const originHeader = req.header('origin');
    if (!originHeader) {
      const cookies = req.cookies as Record<string, unknown> | undefined;
      const hasSessionCookie =
        cookies !== undefined && typeof cookies[resolved.sessionCookieName] === 'string';
      if (resolved.requireOriginWithCookie && hasSessionCookie) {
        next(
          new ForbiddenError('Cabecera Origin requerida para esta operación', 'FORBIDDEN_ORIGIN'),
        );
        return;
      }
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
