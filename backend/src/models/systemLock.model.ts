import crypto from 'node:crypto';
import mongoose, { Schema } from 'mongoose';
import { ConflictError } from '../errors/AppError.js';

const systemLockSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    owner: {
      type: String,
      required: true,
    },
    lockedUntil: {
      type: Date,
      required: true,
    },
  },
  {
    collection: 'system_locks',
    versionKey: false,
  },
);

export type SystemLockSchemaType = mongoose.InferSchemaType<typeof systemLockSchema>;

export const SystemLockModel =
  (mongoose.models['SystemLock'] as mongoose.Model<SystemLockSchemaType> | undefined) ??
  mongoose.model<SystemLockSchemaType>('SystemLock', systemLockSchema);

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export interface MongoLockOptions {
  ttlMs?: number;
  acquireTimeoutMs?: number;
}

/**
 * Serializes critical multi-document invariants in MongoDB using an atomic single-document
 * Compare-And-Set lease compatible with both standalone mongod and Replica Set / Atlas.
 */
export async function withMongoLock<T>(
  lockKey: string,
  operation: () => Promise<T>,
  options: MongoLockOptions = {},
): Promise<T> {
  const ttlMs = options.ttlMs ?? 5000;
  const acquireTimeoutMs = options.acquireTimeoutMs ?? 5000;
  const owner = crypto.randomUUID();
  const deadline = Date.now() + acquireTimeoutMs;
  let acquired = false;

  while (Date.now() < deadline) {
    const now = new Date();
    const lockedUntil = new Date(now.getTime() + ttlMs);

    const updated = await SystemLockModel.findOneAndUpdate(
      {
        _id: lockKey,
        lockedUntil: { $lte: now },
      },
      {
        $set: { owner, lockedUntil },
      },
      { returnDocument: 'after' },
    ).lean();

    if (updated && updated.owner === owner) {
      acquired = true;
      break;
    }

    try {
      await SystemLockModel.create({
        _id: lockKey,
        owner,
        lockedUntil,
      });
      acquired = true;
      break;
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
    }

    await sleep(15 + Math.floor(Math.random() * 20));
  }

  if (!acquired) {
    throw new ConflictError(
      'Operación administrativa concurrente en curso; intente nuevamente',
      'ADMIN_LOCK_TIMEOUT',
    );
  }

  try {
    return await operation();
  } finally {
    await SystemLockModel.updateOne(
      { _id: lockKey, owner },
      { $set: { lockedUntil: new Date(0) } },
    ).catch(() => undefined);
  }
}
