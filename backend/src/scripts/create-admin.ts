import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { loadEnv } from '../config/env.js';
import { createLogger } from '../config/logger.js';
import { UserModel } from '../models/user.model.js';
import { hashPassword } from '../services/auth.service.js';
import { MAX_PASSWORD_UTF8_BYTES } from '../validators/auth.validators.js';

const adminProvisionSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(100),
  ADMIN_EMAIL: z.string().trim().toLowerCase().email(),
  ADMIN_PASSWORD: z
    .string()
    .min(12)
    .max(72)
    .refine((val) => Buffer.byteLength(val, 'utf8') <= MAX_PASSWORD_UTF8_BYTES),
});

/**
 * Controlled ADMIN provisioning script (RN-003, TRD 03).
 * Never runs automatically on server boot and requires explicit ADMIN_* environment variables.
 */
export async function provisionAdmin(): Promise<void> {
  const env = loadEnv();
  const logger = createLogger({ level: env.LOG_LEVEL, env: env.NODE_ENV });
  const parsed = adminProvisionSchema.parse({
    ADMIN_NAME: process.env['ADMIN_NAME'],
    ADMIN_EMAIL: process.env['ADMIN_EMAIL'],
    ADMIN_PASSWORD: process.env['ADMIN_PASSWORD'],
  });

  await connectDatabase(env.MONGODB_URI, logger);
  try {
    const existing = await UserModel.findOne({ email: parsed.ADMIN_EMAIL }).lean();
    if (existing) {
      logger.info(
        { role: existing.role },
        'El usuario administrador ya existe; no se realizaron cambios',
      );
      return;
    }

    const passwordHash = await hashPassword(parsed.ADMIN_PASSWORD);
    await UserModel.create({
      name: parsed.ADMIN_NAME,
      email: parsed.ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
      active: true,
      consentAt: new Date(),
    });
    logger.info('Cuenta administrativa aprovisionada de forma controlada');
  } finally {
    await disconnectDatabase(logger);
  }
}

provisionAdmin().catch((error: unknown) => {
  const logger = createLogger({ level: 'error', env: 'development' });
  logger.error(
    { errName: error instanceof Error ? error.name : 'UnknownError' },
    'Error al aprovisionar cuenta administrativa',
  );
  process.exit(1);
});
