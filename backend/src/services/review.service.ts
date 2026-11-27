import { ConflictError, NotFoundError } from '../errors/AppError.js';
import { RequestModel } from '../models/request.model.js';
import { ReviewModel, toReviewDto, type ReviewDto } from '../models/review.model.js';
import { UserModel } from '../models/user.model.js';
import { toPaginationParams, type PaginationQuery } from '../validators/common.validators.js';
import type { CreateReviewInput } from '../validators/request.validators.js';

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * Creates a single rating (1..5) for a COMPLETED request owned by the client (RF-018, RN-009, RN-010).
 */
export async function createReviewForCompletedRequest(
  requestId: string,
  clientId: string,
  input: CreateReviewInput,
): Promise<ReviewDto> {
  const reqDoc = await RequestModel.findOne({ _id: requestId, clientId }).lean();
  if (!reqDoc) {
    throw new NotFoundError('Solicitud no encontrada', 'NOT_FOUND');
  }

  if (reqDoc.status !== 'COMPLETED') {
    throw new ConflictError(
      'Solo se pueden calificar solicitudes en estado COMPLETED',
      'REQUEST_NOT_COMPLETED',
    );
  }

  try {
    const created = await ReviewModel.create({
      requestId: reqDoc._id,
      clientId: reqDoc.clientId,
      technicianId: reqDoc.technicianId,
      rating: input.rating,
      ...(input.comment !== undefined ? { comment: input.comment } : {}),
    });
    return toReviewDto(created, true);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new ConflictError('Esta solicitud ya fue calificada', 'REVIEW_ALREADY_EXISTS');
    }
    throw error;
  }
}

/**
 * Lists public reviews for an active technician without exposing clientId or requestId (RF-019, OAS-09).
 */
export async function listPublicTechnicianReviews(
  technicianId: string,
  query: PaginationQuery,
): Promise<ReviewDto[]> {
  const technician = await UserModel.findOne({
    _id: technicianId,
    role: 'TECHNICIAN',
    active: true,
  })
    .select('_id')
    .lean();

  if (!technician) {
    throw new NotFoundError('Técnico no encontrado', 'NOT_FOUND');
  }

  const { skip, limit } = toPaginationParams(query);
  const docs = await ReviewModel.find({ technicianId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return docs.map((doc) => toReviewDto(doc, false));
}
