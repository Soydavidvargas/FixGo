import { ConflictError, ForbiddenError } from '../../errors/AppError.js';
import type { RequestStatus } from '../../models/request.model.js';
import type { UserRole } from '../../types/express.js';

type TransitionActorRole = Extract<UserRole, 'CLIENT' | 'TECHNICIAN'>;

const ALLOWED_TRANSITIONS: Readonly<
  Record<RequestStatus, Readonly<Partial<Record<RequestStatus, TransitionActorRole>>>>
> = {
  PENDING: {
    ACCEPTED: 'TECHNICIAN',
    REJECTED: 'TECHNICIAN',
    CANCELLED: 'CLIENT',
  },
  ACCEPTED: {
    IN_PROGRESS: 'TECHNICIAN',
    CANCELLED: 'CLIENT',
  },
  IN_PROGRESS: {
    COMPLETED: 'TECHNICIAN',
  },
  REJECTED: {},
  COMPLETED: {},
  CANCELLED: {},
};

/**
 * Validates state transitions and actor authorization against SRS RN-007 / RN-008 / TRD 05.
 * Throws 409 for invalid/terminal transitions and 403 when an actor lacks permission for a valid jump.
 */
export function validateStatusTransition(
  currentStatus: RequestStatus,
  nextStatus: RequestStatus,
  actorRole: UserRole,
): void {
  const allowedTargets = ALLOWED_TRANSITIONS[currentStatus];
  const requiredRole = allowedTargets[nextStatus];

  if (!requiredRole) {
    throw new ConflictError(
      `Transición inválida de ${currentStatus} a ${nextStatus}`,
      'INVALID_STATE_TRANSITION',
    );
  }

  if (actorRole !== requiredRole) {
    throw new ForbiddenError(
      `El rol ${actorRole} no está autorizado para realizar esta transición`,
      'FORBIDDEN',
    );
  }
}

export interface RequestHistoryDto {
  status: RequestStatus;
  changedBy: string;
  changedAt: string;
}

export interface RequestDto {
  id: string;
  clientId: string;
  technicianId: string;
  serviceId: string;
  description: string;
  location: {
    departmentCode: string;
    municipalityCode: string;
    address?: string;
  };
  status: RequestStatus;
  statusHistory: RequestHistoryDto[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectableRequest {
  _id: { toString(): string };
  clientId: { toString(): string };
  technicianId: { toString(): string };
  serviceId: { toString(): string };
  description: string;
  location: {
    departmentCode: string;
    municipalityCode: string;
    address: string;
  };
  status: RequestStatus;
  statusHistory: readonly {
    status: RequestStatus;
    changedBy: { toString(): string };
    changedAt: Date;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Projects a Request document while enforcing RN-012 / OAS-01:
 * exact address is visible to CLIENT owner, authorized ADMIN, and TECHNICIAN only after ACCEPTED.
 */
export function projectRequestForActor(doc: ProjectableRequest, actorRole: UserRole): RequestDto {
  const wasAccepted = doc.statusHistory.some((entry) => entry.status === 'ACCEPTED');
  const includeAddress = actorRole === 'CLIENT' || actorRole === 'ADMIN' || wasAccepted;

  const location: RequestDto['location'] = {
    departmentCode: doc.location.departmentCode,
    municipalityCode: doc.location.municipalityCode,
  };
  if (includeAddress) {
    location.address = doc.location.address;
  }

  return {
    id: doc._id.toString(),
    clientId: doc.clientId.toString(),
    technicianId: doc.technicianId.toString(),
    serviceId: doc.serviceId.toString(),
    description: doc.description,
    location,
    status: doc.status,
    statusHistory: doc.statusHistory.map((entry) => ({
      status: entry.status,
      changedBy: entry.changedBy.toString(),
      changedAt: entry.changedAt.toISOString(),
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
