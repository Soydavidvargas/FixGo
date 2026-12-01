import { z } from 'zod';
import { locationCodes, locationError, objectIdSchema, validLocation } from './requests.contract';
import type { RequestStatus } from './types';

export const technicianUpdateSchema = z
  .object({
    specialtyIds: z
      .array(objectIdSchema)
      .min(1)
      .refine((ids) => new Set(ids).size === ids.length, 'Las especialidades no pueden repetirse.'),
    ...locationCodes,
    available: z.boolean(),
    bio: z.string().trim().max(1000),
    experienceYears: z.number().int().min(0).max(70),
  })
  .strict()
  .refine(validLocation, locationError);

export type TechnicianUpdate = z.input<typeof technicianUpdateSchema>;

export type TechnicianAction = 'ACCEPTED' | 'REJECTED' | 'IN_PROGRESS' | 'COMPLETED';

const actions: Partial<Record<RequestStatus, readonly TechnicianAction[]>> = {
  PENDING: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED'],
};

export function technicianActions(
  status: RequestStatus,
  available: boolean | undefined,
): readonly TechnicianAction[] {
  if (status === 'PENDING' && available !== true) return ['REJECTED'];
  return actions[status] ?? [];
}
