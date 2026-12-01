import { z } from 'zod';
import { isKnownMunicipality } from '@/lib/divipola';
import type { ReviewDto, ServiceRequestDto, UserRole } from './types';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Identificador inválido.');
export const requestStatusSchema = z.enum([
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]);
export const requestListQuerySchema = z
  .object({
    status: requestStatusSchema.optional(),
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  })
  .strict();

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
  })
  .strict();

export const locationCodes = {
  departmentCode: z
    .string()
    .trim()
    .regex(/^\d{2}$/),
  municipalityCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/),
};
export function validLocation({
  departmentCode,
  municipalityCode,
}: z.infer<z.ZodObject<typeof locationCodes>>) {
  return isKnownMunicipality(departmentCode, municipalityCode);
}
export const locationError = {
  path: ['municipalityCode'],
  message: 'El municipio no corresponde al departamento indicado.',
};

export const newRequestSchema = z
  .object({
    technicianId: objectIdSchema,
    serviceId: objectIdSchema,
    description: z.string().trim().min(10).max(1000),
    location: z
      .object({
        ...locationCodes,
        address: z.string().trim().min(5).max(200),
      })
      .strict()
      .refine(validLocation, locationError),
  })
  .strict();

export const newReviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
  })
  .strict();

export const requestDtoSchema: z.ZodType<ServiceRequestDto> = z.object({
  id: objectIdSchema,
  clientId: objectIdSchema,
  technicianId: objectIdSchema,
  serviceId: objectIdSchema,
  status: requestStatusSchema,
  description: z.string().optional(),
  location: z.object({
    departmentCode: z.string(),
    municipalityCode: z.string(),
    address: z.string().optional(),
  }),
  statusHistory: z.array(
    z.object({
      status: requestStatusSchema,
      changedBy: objectIdSchema,
      changedAt: z.string(),
    }),
  ),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const submittedReviewSchema: z.ZodType<ReviewDto> = z.object({
  id: objectIdSchema,
  requestId: objectIdSchema.optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
  createdAt: z.string().optional(),
});

export type NewRequest = z.input<typeof newRequestSchema>;
export type NewReview = z.input<typeof newReviewSchema>;
export type RequestListQuery = z.input<typeof requestListQuerySchema>;
export type ProfileUpdate = z.input<typeof profileUpdateSchema>;

export function canCancel(status: ServiceRequestDto['status'], role: UserRole): boolean {
  return role === 'CLIENT' && (status === 'PENDING' || status === 'ACCEPTED');
}
