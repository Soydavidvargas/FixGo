import { z } from 'zod';
import {
  isValidDepartmentCode,
  isValidDivipolaPair,
  isValidMunicipalityCode,
} from '../config/divipola.js';
import { objectIdSchema, paginationQuerySchema } from './common.validators.js';

export const profileUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(100, 'El nombre no puede superar 100 caracteres'),
  })
  .strict();

export const departmentCodeSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{2}$/, 'Código de departamento inválido (2 dígitos)')
  .refine(isValidDepartmentCode, 'Departamento DIVIPOLA no reconocido');

export const municipalityCodeSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{5}$/, 'Código de municipio inválido (5 dígitos)')
  .refine(isValidMunicipalityCode, 'Municipio DIVIPOLA no reconocido');

export const technicianUpdateSchema = z
  .object({
    specialtyIds: z
      .array(objectIdSchema)
      .min(1, 'Debe registrar al menos una especialidad')
      .refine((ids) => new Set(ids).size === ids.length, 'Las especialidades no pueden repetirse'),
    departmentCode: departmentCodeSchema,
    municipalityCode: municipalityCodeSchema,
    available: z.boolean(),
    bio: z.string().trim().max(1000, 'La biografía no puede superar 1000 caracteres'),
    experienceYears: z.number().int().min(0).max(70),
  })
  .strict()
  .refine((data) => isValidDivipolaPair(data.departmentCode, data.municipalityCode), {
    path: ['municipalityCode'],
    message: 'El municipio no corresponde al departamento indicado',
  });

export const servicesQuerySchema = z.object({
  categoryId: objectIdSchema.optional(),
});

export const techniciansSearchQuerySchema = paginationQuerySchema
  .extend({
    categoryId: objectIdSchema.optional(),
    departmentCode: departmentCodeSchema.optional(),
    municipalityCode: municipalityCodeSchema.optional(),
  })
  .refine(
    (data) =>
      !data.departmentCode ||
      !data.municipalityCode ||
      isValidDivipolaPair(data.departmentCode, data.municipalityCode),
    {
      path: ['municipalityCode'],
      message: 'El municipio consultado no corresponde al departamento indicado',
    },
  );

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type TechnicianUpdateInput = z.infer<typeof technicianUpdateSchema>;
export type ServicesQuery = z.infer<typeof servicesQuerySchema>;
export type TechniciansSearchQuery = z.infer<typeof techniciansSearchQuerySchema>;
