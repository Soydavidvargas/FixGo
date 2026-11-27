import { ConflictError, NotFoundError } from '../errors/AppError.js';
import { CategoryModel, toCategoryDto, type CategoryDto } from '../models/category.model.js';
import { RequestModel } from '../models/request.model.js';
import { ServiceModel, toServiceDto, type ServiceDto } from '../models/service.model.js';
import { withMongoLock, type MongoLockOptions } from '../models/systemLock.model.js';
import { toUserDto, UserModel, type UserDto } from '../models/user.model.js';
import { projectRequestForActor, type RequestDto } from '../modules/requests/stateMachine.js';
import { revokeAllUserSessions } from './auth.service.js';
import type {
  AdminRequestsQuery,
  CategoryInput,
  ServiceInput,
} from '../validators/admin.validators.js';
import { toPaginationParams, type PaginationQuery } from '../validators/common.validators.js';

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export interface AdminMetricsDto {
  activeUsers: number;
  technicians: number;
  pendingRequests: number;
  completedRequests: number;
}

export async function listAllCategoriesAdmin(): Promise<CategoryDto[]> {
  const docs = await CategoryModel.find().sort({ name: 1 }).lean();
  return docs.map(toCategoryDto);
}

export async function createCategoryAdmin(input: CategoryInput): Promise<CategoryDto> {
  try {
    const created = await CategoryModel.create(input);
    return toCategoryDto(created);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new ConflictError('Ya existe una categoría con ese slug', 'SLUG_ALREADY_EXISTS');
    }
    throw error;
  }
}

export async function updateCategoryAdmin(
  categoryId: string,
  input: CategoryInput,
): Promise<CategoryDto> {
  try {
    const updated = await CategoryModel.findByIdAndUpdate(
      categoryId,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    if (!updated) {
      throw new NotFoundError('Categoría no encontrada', 'NOT_FOUND');
    }
    return toCategoryDto(updated);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new ConflictError('Ya existe una categoría con ese slug', 'SLUG_ALREADY_EXISTS');
    }
    throw error;
  }
}

export async function listAllServicesAdmin(): Promise<ServiceDto[]> {
  const docs = await ServiceModel.find().sort({ name: 1 }).lean();
  return docs.map(toServiceDto);
}

export async function createServiceAdmin(input: ServiceInput): Promise<ServiceDto> {
  const category = await CategoryModel.findById(input.categoryId).select('_id').lean();
  if (!category) {
    throw new NotFoundError('Categoría padre no encontrada', 'CATEGORY_NOT_FOUND');
  }

  const created = await ServiceModel.create(input);
  return toServiceDto(created);
}

export async function updateServiceAdmin(
  serviceId: string,
  input: ServiceInput,
): Promise<ServiceDto> {
  const category = await CategoryModel.findById(input.categoryId).select('_id').lean();
  if (!category) {
    throw new NotFoundError('Categoría padre no encontrada', 'CATEGORY_NOT_FOUND');
  }

  const updated = await ServiceModel.findByIdAndUpdate(
    serviceId,
    { $set: input },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!updated) {
    throw new NotFoundError('Servicio no encontrado', 'NOT_FOUND');
  }
  return toServiceDto(updated);
}

export async function listUsersAdmin(query: PaginationQuery): Promise<UserDto[]> {
  const { skip, limit } = toPaginationParams(query);
  const docs = await UserModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
  return docs.map(toUserDto);
}

export interface SetUserActiveOptions {
  lockOptions?: MongoLockOptions;
  beforeWriteHook?: () => Promise<void>;
  afterOwnershipCheckHook?: () => Promise<void>;
}

/**
 * Activates or deactivates a user while atomically protecting the last active ADMIN account
 * via a MongoDB CAS lock + monotonic fencing token and revoking sessions on deactivation (RF-021, RN-015, SEC-07).
 */
export async function setUserActiveAdmin(
  userId: string,
  active: boolean,
  options?: SetUserActiveOptions,
): Promise<UserDto> {
  const targetPre = await UserModel.findById(userId).select('_id role').lean();
  if (!targetPre) {
    throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
  }

  if (targetPre.role !== 'ADMIN') {
    const updatedNonAdmin = await UserModel.findOneAndUpdate(
      { _id: userId, role: { $ne: 'ADMIN' } },
      { $set: { active } },
      { returnDocument: 'after' },
    ).lean();
    if (!updatedNonAdmin) {
      throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
    }
    if (!active) {
      await revokeAllUserSessions(userId);
    }
    return toUserDto(updatedNonAdmin);
  }

  return withMongoLock(
    'admin_active_invariant',
    async (lockCtx) => {
      if (!active) {
        await UserModel.updateMany(
          {
            role: 'ADMIN',
            active: true,
            $or: [
              { adminFenceToken: { $lt: lockCtx.fencingToken } },
              { adminFenceToken: { $exists: false } },
            ],
          },
          { $set: { adminFenceToken: lockCtx.fencingToken } },
        );

        const target = await UserModel.findById(userId).lean();
        if (!target) {
          throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
        }

        if (target.role === 'ADMIN' && target.active) {
          const otherActiveAdmins = await UserModel.countDocuments({
            role: 'ADMIN',
            active: true,
            _id: { $ne: target._id },
          });
          if (otherActiveAdmins === 0) {
            throw new ConflictError(
              'No se puede desactivar el último administrador activo',
              'LAST_ADMIN_PROTECTED',
            );
          }
        }

        if (options?.beforeWriteHook) {
          await options.beforeWriteHook();
        }
        await lockCtx.assertOwnership();
        if (options?.afterOwnershipCheckHook) {
          await options.afterOwnershipCheckHook();
        }

        const filter = target.active
          ? {
              _id: userId,
              role: target.role,
              active: true,
              adminFenceToken: lockCtx.fencingToken,
            }
          : {
              _id: userId,
              role: target.role,
            };

        const updated = await UserModel.findOneAndUpdate(
          filter,
          { $set: { active: false } },
          { returnDocument: 'after' },
        ).lean();

        if (!updated) {
          const exists = await UserModel.exists({ _id: userId });
          if (exists) {
            throw new ConflictError(
              'La operación administrativa perdió vigencia por concurrencia; intente nuevamente',
              'ADMIN_LOCK_EXPIRED',
            );
          }
          throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
        }

        await revokeAllUserSessions(userId);
        return toUserDto(updated);
      }

      if (options?.beforeWriteHook) {
        await options.beforeWriteHook();
      }
      await lockCtx.assertOwnership();
      if (options?.afterOwnershipCheckHook) {
        await options.afterOwnershipCheckHook();
      }

      const updated = await UserModel.findOneAndUpdate(
        { _id: userId, role: 'ADMIN' },
        { $set: { active: true, adminFenceToken: lockCtx.fencingToken } },
        { returnDocument: 'after' },
      ).lean();

      if (!updated) {
        throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
      }

      return toUserDto(updated);
    },
    options?.lockOptions,
  );
}

export async function getAdminMetrics(): Promise<AdminMetricsDto> {
  const [activeUsers, technicians, pendingRequests, completedRequests] = await Promise.all([
    UserModel.countDocuments({ active: true }),
    UserModel.countDocuments({ role: 'TECHNICIAN', active: true }),
    RequestModel.countDocuments({ status: 'PENDING' }),
    RequestModel.countDocuments({ status: 'COMPLETED' }),
  ]);

  return {
    activeUsers,
    technicians,
    pendingRequests,
    completedRequests,
  };
}

export async function listAdminRequests(query: AdminRequestsQuery): Promise<RequestDto[]> {
  const filter: Record<string, unknown> = {};
  if (query.status) {
    filter['status'] = query.status;
  }

  if (query.categoryId) {
    const serviceIds = await ServiceModel.find({ categoryId: query.categoryId }).distinct('_id');
    filter['serviceId'] = { $in: serviceIds };
  }

  const { skip, limit } = toPaginationParams(query);
  const docs = await RequestModel.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return docs.map((doc) => projectRequestForActor(doc, 'ADMIN'));
}
