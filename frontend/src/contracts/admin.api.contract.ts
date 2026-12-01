import { z } from 'zod';
import { objectIdSchema, requestListQuerySchema } from './requests.contract';
import type { AdminMetricsDto } from './types';

export const categoryInputSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/),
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

export const activeSchema = z.object({ active: z.boolean() }).strict();
export const paginationSchema = requestListQuerySchema.omit({ status: true });
export const adminRequestsQuerySchema = requestListQuerySchema.extend({
  categoryId: objectIdSchema.optional(),
});

export const metricsSchema: z.ZodType<AdminMetricsDto> = z.object({
  activeUsers: z.number().int().optional(),
  technicians: z.number().int().optional(),
  pendingRequests: z.number().int().optional(),
  completedRequests: z.number().int().optional(),
});

export type CategoryInput = z.input<typeof categoryInputSchema>;
export type ServiceInput = z.input<typeof serviceInputSchema>;
export type Pagination = z.input<typeof paginationSchema>;
export type AdminRequestsQuery = z.input<typeof adminRequestsQuerySchema>;
