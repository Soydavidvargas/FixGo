import { z } from 'zod';

export const MAX_PASSWORD_UTF8_BYTES = 72;

const normalizedEmailSchema = z.string().trim().toLowerCase().email('Correo electrónico inválido');

const utf8Max72Bytes = (password: string): boolean =>
  Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_UTF8_BYTES;

/**
 * Public registration schema (RF-001, RN-001, RN-002, OAS-04, RNF-013).
 * Strictly forbids ADMIN self-registration and requires explicit consent=true.
 */
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(100, 'El nombre no puede superar 100 caracteres'),
    email: normalizedEmailSchema,
    password: z
      .string()
      .min(12, 'La contraseña debe tener al menos 12 caracteres')
      .max(72, 'La contraseña no puede superar 72 caracteres')
      .refine(
        utf8Max72Bytes,
        'La contraseña excede el límite de 72 bytes UTF-8 permitido por bcrypt',
      ),
    role: z.enum(['CLIENT', 'TECHNICIAN']),
    consent: z.literal(true, {
      error: 'Debe aceptar la política de tratamiento de datos (Ley 1581)',
    }),
  })
  .strict();

/**
 * Login schema (RF-002, OAS-04).
 */
export const loginSchema = z
  .object({
    email: normalizedEmailSchema,
    password: z
      .string()
      .min(1, 'La contraseña es requerida')
      .refine(
        utf8Max72Bytes,
        'La contraseña excede el límite de 72 bytes UTF-8 permitido por bcrypt',
      ),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
