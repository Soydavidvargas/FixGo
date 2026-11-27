import { z } from 'zod';
import { REQUEST_STATUSES } from '../models/request.model.js';
import { objectIdSchema, paginationQuerySchema } from './common.validators.js';

export const categoryInputSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/, 'El slug solo admite letras minúsculas, números y guiones'),
    description: z.string().trim().max(500),
    active: z.boolean(),
  })
  .strict();

export const serviceInputSchema = z
  .object({
    categoryId: objectIdSchema,
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500),
    active: z.boolean(),
  })
  .strict();

export const activeInputSchema = z
  .object({
    active: z.boolean(),
  })
  .strict();

export const adminRequestsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(REQUEST_STATUSES).optional(),
  categoryId: objectIdSchema.optional(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type ActiveInput = z.infer<typeof activeInputSchema>;
export type AdminRequestsQuery = z.infer<typeof adminRequestsQuerySchema>;
