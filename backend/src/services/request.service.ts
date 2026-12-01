import { createHash } from 'node:crypto';
import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError.js';
import { CategoryModel } from '../models/category.model.js';
import { RequestModel, type RequestStatus } from '../models/request.model.js';
import { ServiceModel } from '../models/service.model.js';
import { TechnicianProfileModel } from '../models/technicianProfile.model.js';
import { UserModel } from '../models/user.model.js';
import {
  projectRequestForActor,
  validateStatusTransition,
  type RequestDto,
} from '../modules/requests/stateMachine.js';
import type { AuthContext } from '../types/express.js';
import { toPaginationParams } from '../validators/common.validators.js';
import type { CreateRequestInput, ListRequestsQuery } from '../validators/request.validators.js';

const IDEMPOTENCY_WINDOW_MS = 24 * 60 * 60 * 1000;

function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

async function replayRequest(
  clientId: string,
  keyDigest: string,
  fingerprint: string,
): Promise<RequestDto | null> {
  const stored = await RequestModel.findOne({ clientId, idempotencyKeyDigest: keyDigest })
    .select('+idempotencyFingerprint +idempotencyExpiresAt')
    .lean();
  if (!stored) return null;
  if (stored.idempotencyFingerprint !== fingerprint) {
    throw new ConflictError(
      'La clave ya está asociada a otra solicitud',
      'IDEMPOTENCY_KEY_CONFLICT',
    );
  }
  if (!stored.idempotencyExpiresAt || stored.idempotencyExpiresAt <= new Date()) {
    throw new ConflictError('La clave de recuperación venció', 'IDEMPOTENCY_KEY_EXPIRED');
  }

  // Request input is immutable in the MVP. The first entry preserves the creation receipt.
  return projectRequestForActor(
    {
      ...stored,
      status: 'PENDING',
      statusHistory: stored.statusHistory.slice(0, 1),
      updatedAt: stored.createdAt,
    },
    'CLIENT',
  );
}

/**
 * Creates a service request in PENDING status after validating active catalog,
 * active/available technician, and specialty compatibility (RF-013, RN-004, RN-005, RN-014).
 */
export async function createServiceRequest(
  clientId: string,
  input: CreateRequestInput,
  key?: string,
): Promise<RequestDto> {
  const idempotency = key
    ? {
        idempotencyKeyDigest: digest(key),
        idempotencyFingerprint: digest(
          JSON.stringify([
            key,
            input.technicianId.toLowerCase(),
            input.serviceId.toLowerCase(),
            input.description,
            input.location.departmentCode,
            input.location.municipalityCode,
            input.location.address,
          ]),
        ),
      }
    : undefined;
  if (idempotency) {
    const replay = await replayRequest(
      clientId,
      idempotency.idempotencyKeyDigest,
      idempotency.idempotencyFingerprint,
    );
    if (replay) return replay;
  }

  const service = await ServiceModel.findById(input.serviceId).lean();
  if (!service) {
    throw new NotFoundError('Servicio no encontrado', 'SERVICE_NOT_FOUND');
  }
  if (!service.active) {
    throw new ConflictError('El servicio seleccionado está inactivo', 'INACTIVE_SERVICE');
  }

  const category = await CategoryModel.findById(service.categoryId).lean();
  if (!category || !category.active) {
    throw new ConflictError('La categoría del servicio está inactiva', 'INACTIVE_CATEGORY');
  }

  const techUser = await UserModel.findOne({
    _id: input.technicianId,
    role: 'TECHNICIAN',
  }).lean();
  if (!techUser) {
    throw new NotFoundError('Técnico no encontrado', 'TECHNICIAN_NOT_FOUND');
  }
  if (!techUser.active) {
    throw new ConflictError('El técnico seleccionado no está activo', 'TECHNICIAN_INACTIVE');
  }

  const techProfile = await TechnicianProfileModel.findOne({ userId: techUser._id }).lean();
  if (!techProfile || !techProfile.available) {
    throw new ConflictError('El técnico seleccionado no está disponible', 'TECHNICIAN_UNAVAILABLE');
  }

  const hasSpecialty = techProfile.specialtyIds.some(
    (specId) => specId.toString() === service.categoryId.toString(),
  );
  if (!hasSpecialty) {
    throw new BadRequestError(
      'El servicio no es compatible con las especialidades del técnico',
      'INCOMPATIBLE_SPECIALTY',
    );
  }

  const now = new Date();
  try {
    const created = await RequestModel.create({
      clientId,
      technicianId: techUser._id,
      serviceId: service._id,
      description: input.description,
      location: input.location,
      status: 'PENDING',
      statusHistory: [{ status: 'PENDING', changedBy: clientId, changedAt: now }],
      ...(idempotency && {
        ...idempotency,
        idempotencyExpiresAt: new Date(now.getTime() + IDEMPOTENCY_WINDOW_MS),
      }),
    });
    return projectRequestForActor(created, 'CLIENT');
  } catch (error) {
    if (idempotency && error instanceof Error && 'code' in error && error.code === 11000) {
      const replay = await replayRequest(
        clientId,
        idempotency.idempotencyKeyDigest,
        idempotency.idempotencyFingerprint,
      );
      if (replay) return replay;
    }
    throw error;
  }
}

/**
 * Lists own requests for CLIENT or assigned requests for TECHNICIAN (RF-014).
 */
export async function listRequestsForActor(
  actor: Pick<AuthContext, 'userId' | 'role'>,
  query: ListRequestsQuery,
): Promise<RequestDto[]> {
  const filter: Record<string, unknown> =
    actor.role === 'CLIENT' ? { clientId: actor.userId } : { technicianId: actor.userId };

  if (query.status) {
    filter['status'] = query.status;
  }

  const { skip, limit } = toPaginationParams(query);
  const docs = await RequestModel.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return docs.map((doc) => projectRequestForActor(doc, actor.role));
}

/**
 * Retrieves a single request enforcing ownership/assignment and RN-012 address projection (RF-014, RF-024).
 */
export async function getRequestByIdForActor(
  requestId: string,
  actor: Pick<AuthContext, 'userId' | 'role'>,
): Promise<RequestDto> {
  const filter: Record<string, unknown> = { _id: requestId };
  if (actor.role === 'CLIENT') {
    filter['clientId'] = actor.userId;
  } else if (actor.role === 'TECHNICIAN') {
    filter['technicianId'] = actor.userId;
  }

  const doc = await RequestModel.findOne(filter).lean();
  if (!doc) {
    throw new NotFoundError('Solicitud no encontrada', 'NOT_FOUND');
  }

  return projectRequestForActor(doc, actor.role);
}

/**
 * Atomically transitions request status via conditional findOneAndUpdate ($set + $push),
 * throwing 409 if a concurrent update changed status first (RF-015..RF-017, TRD 05).
 */
export async function transitionRequestStatus(
  requestId: string,
  nextStatus: RequestStatus,
  actor: Pick<AuthContext, 'userId' | 'role'>,
): Promise<RequestDto> {
  const ownershipFilter: Record<string, unknown> = { _id: requestId };
  if (actor.role === 'CLIENT') {
    ownershipFilter['clientId'] = actor.userId;
  } else if (actor.role === 'TECHNICIAN') {
    ownershipFilter['technicianId'] = actor.userId;
  }

  const currentDoc = await RequestModel.findOne(ownershipFilter).lean();
  if (!currentDoc) {
    throw new NotFoundError('Solicitud no encontrada', 'NOT_FOUND');
  }

  validateStatusTransition(currentDoc.status, nextStatus, actor.role);

  if (currentDoc.status === 'PENDING' && nextStatus === 'ACCEPTED') {
    const profile = await TechnicianProfileModel.findOne({ userId: actor.userId }).lean();
    if (!profile || !profile.available) {
      throw new ConflictError(
        'No puedes aceptar nuevas solicitudes mientras no estés disponible',
        'TECHNICIAN_UNAVAILABLE',
      );
    }
  }

  const updated = await RequestModel.findOneAndUpdate(
    {
      ...ownershipFilter,
      status: currentDoc.status,
    },
    {
      $set: { status: nextStatus },
      $push: {
        statusHistory: {
          status: nextStatus,
          changedBy: actor.userId,
          changedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' },
  ).lean();

  if (!updated) {
    throw new ConflictError(
      'La solicitud fue modificada concurrentemente por otro actor',
      'CONCURRENT_STATE_CONFLICT',
    );
  }

  return projectRequestForActor(updated, actor.role);
}
