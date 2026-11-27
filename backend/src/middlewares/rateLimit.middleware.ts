import type { Request, Response } from 'express';
import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';

export interface RateLimitConfig {
  windowMs?: number;
  max?: number;
}

function buildRateLimitHandler(message: string) {
  return (req: Request, res: Response): void => {
    res.status(429).json({
      code: 'RATE_LIMIT_EXCEEDED',
      message,
      requestId: req.requestId || 'unknown',
    });
  };
}

/**
 * Rate limiter protecting POST /auth/login against credential stuffing (TRD 03).
 */
export function createLoginRateLimiter(config?: RateLimitConfig): RateLimitRequestHandler {
  return rateLimit({
    windowMs: config?.windowMs ?? 15 * 60 * 1000,
    max: config?.max ?? 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: buildRateLimitHandler('Demasiados intentos de inicio de sesión. Intente más tarde.'),
  });
}

/**
 * Rate limiter protecting POST /recommendations against AI quota abuse (TRD 03, AI-09).
 */
export function createAiRateLimiter(config?: RateLimitConfig): RateLimitRequestHandler {
  return rateLimit({
    windowMs: config?.windowMs ?? 60 * 1000,
    max: config?.max ?? 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: buildRateLimitHandler(
      'Límite de solicitudes de recomendación alcanzado. Intente en un minuto.',
    ),
  });
}
