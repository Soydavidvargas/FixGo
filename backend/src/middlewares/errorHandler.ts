import type { NextFunction, Request, Response } from 'express';
import type { Logger } from 'pino';
import { ZodError } from 'zod';
import { AppError, NotFoundError } from '../errors/AppError.js';

interface BodyParserError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
}

function isBodyParserError(err: unknown): err is BodyParserError {
  return err instanceof Error && ('type' in err || 'status' in err || 'statusCode' in err);
}

/**
 * Handles unmatched routes by forwarding a standardized 404 AppError.
 */
export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError('Recurso no encontrado', 'NOT_FOUND'));
}

/**
 * Central Express error handler conforming strictly to OpenAPI Error schema
 * ({ code, message, requestId }) without leaking stack traces or internal details.
 */
export function createErrorHandler(logger: Logger) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    const requestId = req.requestId || 'unknown';

    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        logger.error({ requestId, code: err.code, statusCode: err.statusCode }, err.message);
      } else {
        logger.warn({ requestId, code: err.code, statusCode: err.statusCode }, err.message);
      }

      res.status(err.statusCode).json({
        code: err.code,
        message: err.message,
        requestId,
      });
      return;
    }

    if (err instanceof ZodError) {
      const message = err.issues
        .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
        .join('; ');
      logger.warn({ requestId, code: 'VALIDATION_ERROR' }, 'Error de validación de entrada');
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: message || 'Datos de entrada inválidos',
        requestId,
      });
      return;
    }

    if (isBodyParserError(err)) {
      if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
        logger.warn({ requestId, code: 'PAYLOAD_TOO_LARGE' }, 'Cuerpo JSON excede el límite');
        res.status(413).json({
          code: 'PAYLOAD_TOO_LARGE',
          message: 'El cuerpo de la solicitud excede el límite permitido de 32 KB',
          requestId,
        });
        return;
      }

      if (err.type === 'entity.parse.failed' || err.status === 400) {
        logger.warn({ requestId, code: 'INVALID_JSON' }, 'JSON malformado en la solicitud');
        res.status(400).json({
          code: 'INVALID_JSON',
          message: 'El cuerpo JSON de la solicitud es inválido',
          requestId,
        });
        return;
      }
    }

    logger.error(
      {
        requestId,
        errName: err instanceof Error ? err.name : 'UnknownError',
      },
      'Error interno no controlado',
    );

    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'Error interno del servidor',
      requestId,
    });
  };
}
