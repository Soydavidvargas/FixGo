import dotenv from 'dotenv';
import { z } from 'zod';

const PLACEHOLDER_JWT_SECRET = 'REPLACE_WITH_RANDOM_32_BYTES_OR_MORE';

/**
 * Schema for backend runtime environment variables.
 * Enforces TRD constraints (32+ char JWT secret, max 15s AI timeout, MongoDB URI).
 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MONGODB_URI: z
      .string()
      .trim()
      .refine(
        (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
        'MONGODB_URI debe iniciar con mongodb:// o mongodb+srv://',
      ),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
    SESSION_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(3600),
    APP_ORIGIN: z
      .string()
      .url('APP_ORIGIN debe ser una URL válida')
      .default('http://localhost:5173'),
    GEMINI_ENABLED: z.enum(['true', 'false']).optional(),
    GEMINI_API_KEY: z.string().optional().default(''),
    GEMINI_MODEL: z.string().optional().default(''),
    AI_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(1000, 'AI_TIMEOUT_MS debe ser al menos 1000 ms')
      .max(15000, 'AI_TIMEOUT_MS no puede exceder 15000 ms (RNF-008)')
      .default(15000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),
    ENABLE_SWAGGER: z.enum(['true', 'false']).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.JWT_SECRET === PLACEHOLDER_JWT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET no puede usar el valor de ejemplo en producción',
      });
    }
  });

export type AppEnv = Omit<
  z.infer<typeof envSchema>,
  'LOG_LEVEL' | 'ENABLE_SWAGGER' | 'GEMINI_ENABLED'
> & {
  LOG_LEVEL: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  ENABLE_SWAGGER: boolean;
  GEMINI_ENABLED: boolean;
};

/**
 * Validates and normalizes an environment variable dictionary.
 */
export function parseEnv(source: Record<string, string | undefined>): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuración de entorno inválida: ${details}`);
  }

  const defaultLogLevel = parsed.data.NODE_ENV === 'test' ? 'silent' : 'info';
  const enableSwagger =
    parsed.data.ENABLE_SWAGGER !== undefined
      ? parsed.data.ENABLE_SWAGGER === 'true'
      : parsed.data.NODE_ENV !== 'production';
  const geminiEnabled =
    parsed.data.GEMINI_ENABLED !== undefined
      ? parsed.data.GEMINI_ENABLED === 'true'
      : Boolean(parsed.data.GEMINI_API_KEY.trim() && parsed.data.GEMINI_MODEL.trim());

  return {
    ...parsed.data,
    LOG_LEVEL: parsed.data.LOG_LEVEL ?? defaultLogLevel,
    ENABLE_SWAGGER: enableSwagger,
    GEMINI_ENABLED: geminiEnabled,
  };
}

/**
 * Loads `.env` from process working directory and validates `process.env`.
 */
export function loadEnv(): AppEnv {
  dotenv.config();
  return parseEnv(process.env);
}
