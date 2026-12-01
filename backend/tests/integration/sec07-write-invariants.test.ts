import { Query } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError } from '../../src/errors/AppError.js';
import { SystemLockModel } from '../../src/models/systemLock.model.js';
import { UserModel } from '../../src/models/user.model.js';
import { setUserActiveAdmin } from '../../src/services/admin.service.js';
import {
  clearIsolatedTestDb,
  connectIsolatedTestDb,
  disconnectIsolatedTestDb,
  getIsolatedTestMongoUri,
} from '../helpers/mongoTestDb.js';

const mongoUri = getIsolatedTestMongoUri();

describe.runIf(mongoUri !== null)('SEC-07: vigencia de las escrituras administrativas', () => {
  beforeAll(async () => connectIsolatedTestDb(mongoUri!), 20_000);
  beforeEach(clearIsolatedTestDb);
  afterAll(disconnectIsolatedTestDb);

  it.each([
    { operation: 'desactivación leída como inactiva', requestedActive: false, latestActive: true },
    { operation: 'activación', requestedActive: true, latestActive: false },
  ])('protege el registro más reciente durante $operation', async ({
    requestedActive,
    latestActive,
  }) => {
    const admin = await UserModel.create({
      name: 'Administrador de prueba',
      email: 'sec07-qa@example.com',
      passwordHash: 'synthetic-unused-fixture-hash',
      role: 'ADMIN',
      active: false,
      consentAt: new Date(),
    });

    // MongoDB evaluates the real filter against the fixture. The spy blocks any
    // stale write that would match it, so the QA check cannot alter that state.
    let unsafeMatches = 0;
    let advancedToken: number | undefined;
    const execute = Query.prototype.exec;
    const spy = vi.spyOn(Query.prototype, 'exec').mockImplementation(async function (
      this: Query<unknown, unknown>,
    ) {
      if (
        advancedToken !== undefined &&
        this.model.modelName === UserModel.modelName &&
        this.getUpdate() != null &&
        String(this.getFilter()['_id']) === admin.id
      ) {
        const matches = await UserModel.exists({ $and: [this.getFilter(), { _id: admin._id }] });
        if (matches) {
          unsafeMatches++;
          throw new Error('La barrera de QA bloqueó una escritura con un token obsoleto');
        }
      }
      return execute.call(this);
    });

    try {
      const outcome = await setUserActiveAdmin(admin.id, requestedActive, {
        afterOwnershipCheckHook: async () => {
          const lease = await SystemLockModel.findById('admin_active_invariant').lean();
          if (!lease) throw new Error('El fixture requiere una versión inicial');
          const nextToken = lease.fencingToken + 1;
          await UserModel.updateOne(
            { _id: admin._id },
            { $set: { active: latestActive, adminFenceToken: nextToken } },
          );
          advancedToken = nextToken;
        },
      }).then(
        (value) => ({ value, error: undefined }),
        (error: unknown) => ({ value: undefined, error }),
      );

      expect(unsafeMatches).toBe(0);
      const stored = await UserModel.findById(admin.id).select('+adminFenceToken').lean();
      if (advancedToken === undefined && !requestedActive) {
        // An idempotent operation may return without acquiring a write permit.
        expect(outcome.value?.active).toBe(false);
        expect(stored?.active).toBe(false);
      } else {
        expect(advancedToken).toBeDefined();
        expect(outcome.error).toBeInstanceOf(ConflictError);
        expect(stored?.active).toBe(latestActive);
        expect(stored?.adminFenceToken).toBe(advancedToken);
      }
    } finally {
      spy.mockRestore();
    }
  });
});
