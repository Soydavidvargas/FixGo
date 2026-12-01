import { z } from 'zod';
import { isValidDivipolaPair } from '../config/divipola.js';
import { REQUEST_STATUSES } from '../models/request.model.js';
import { objectIdSchema, paginationQuerySchema } from './common.validators.js';
import { departmentCodeSchema, municipalityCodeSchema } from './profile.validators.js';

export const locationInputSchema = z
  .object({
    departmentCode: departmentCodeSchema,
    municipalityCode: municipalityCodeSchema,
    address: z
      .string()
      .trim()
      .min(5, 'La dirección debe tener al menos 5 caracteres')
      .max(200, 'La dirección no puede superar 200 caracteres'),
  })
  .strict()
  .refine((data) => isValidDivipolaPair(data.departmentCode, data.municipalityCode), {
    path: ['municipalityCode'],
    message: 'El municipio no corresponde al departamento indicado',
  });

export const createRequestSchema = z
  .object({
    technicianId: objectIdSchema,
    serviceId: objectIdSchema,
    description: z
      .string()
      .trim()
      .min(10, 'La descripción debe tener al menos 10 caracteres')
      .max(1000, 'La descripción no puede superar 1000 caracteres'),
    location: locationInputSchema,
  })
  .strict();

export const updateStatusSchema = z
  .object({
    status: z.enum(REQUEST_STATUSES),
  })
  .strict();

export const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{16,128}$/, 'Idempotency-Key debe contener de 16 a 128 caracteres válidos')
  .optional();

export const listRequestsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(REQUEST_STATUSES).optional(),
});

export const createReviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
  })
  .strict();

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
