import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';

export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const objectIdSchema = z
  .string()
  .regex(OBJECT_ID_REGEX, 'Identificador de objeto inválido (ObjectId de 24 hex)');

export const idParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/**
 * Computes Mongo skip/limit from validated pagination parameters.
 */
export function toPaginationParams(query: PaginationQuery): { skip: number; limit: number } {
  return {
    skip: (query.page - 1) * query.limit,
    limit: query.limit,
  };
}

/**
 * Express middleware validating req.body via Zod and replacing req.body with parsed data.
 */
export function validateBody<T extends z.ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req.body);
    req.body = parsed;
    next();
  };
}

/**
 * Express middleware validating req.params via Zod.
 */
export function validateParams<T extends z.ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req.params);
    res.locals['params'] = parsed;
    next();
  };
}

/**
 * Express middleware validating req.query via Zod and storing parsed output in res.locals.query.
 */
export function validateQuery<T extends z.ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req.query);
    res.locals['query'] = parsed;
    next();
  };
}
