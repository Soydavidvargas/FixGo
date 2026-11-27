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
    fencingToken: {
      type: Number,
      required: true,
      default: 1,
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

export interface MongoLockContext {
  lockKey: string;
  owner: string;
  fencingToken: number;
  assertOwnership: () => Promise<void>;
}

/**
 * Serializes critical multi-document invariants in MongoDB using an atomic single-document
 * Compare-And-Set lease with monotonic fencing tokens, compatible with standalone mongod and Atlas.
 */
export async function withMongoLock<T>(
  lockKey: string,
  operation: (ctx: MongoLockContext) => Promise<T>,
  options: MongoLockOptions = {},
): Promise<T> {
  const ttlMs = options.ttlMs ?? 5000;
  const acquireTimeoutMs = options.acquireTimeoutMs ?? 5000;
  const owner = crypto.randomUUID();
  const deadline = Date.now() + acquireTimeoutMs;
  let acquired = false;
  let fencingToken = 0;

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
        $inc: { fencingToken: 1 },
      },
      { returnDocument: 'after' },
    ).lean();

    if (updated && updated.owner === owner) {
      acquired = true;
      fencingToken = updated.fencingToken;
      break;
    }

    try {
      const created = await SystemLockModel.create({
        _id: lockKey,
        owner,
        lockedUntil,
        fencingToken: 1,
      });
      acquired = true;
      fencingToken = created.fencingToken;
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

  const assertOwnership = async (): Promise<void> => {
    const stillOwns = await SystemLockModel.exists({
      _id: lockKey,
      owner,
      fencingToken,
      lockedUntil: { $gt: new Date() },
    });
    if (!stillOwns) {
      throw new ConflictError(
        'El bloqueo administrativo expiró antes de completar la operación; intente nuevamente',
        'ADMIN_LOCK_EXPIRED',
      );
    }
  };

  try {
    return await operation({
      lockKey,
      owner,
      fencingToken,
      assertOwnership,
    });
  } finally {
    await SystemLockModel.updateOne(
      { _id: lockKey, owner, fencingToken },
      { $set: { lockedUntil: new Date(0) } },
    ).catch(() => undefined);
  }
}
