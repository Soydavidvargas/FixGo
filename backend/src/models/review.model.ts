import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';

const reviewSchema = new Schema(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: 'Request',
      required: true,
      unique: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    technicianId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    createdAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  {
    collection: 'reviews',
  },
);

export type ReviewSchemaType = InferSchemaType<typeof reviewSchema>;

export interface ReviewDocument extends ReviewSchemaType {
  _id: Types.ObjectId;
}

export interface ReviewDto {
  id: string;
  requestId?: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export const ReviewModel =
  (mongoose.models['Review'] as mongoose.Model<ReviewSchemaType> | undefined) ??
  mongoose.model<ReviewSchemaType>('Review', reviewSchema);

export function toReviewDto(
  doc: Pick<ReviewDocument, '_id' | 'requestId' | 'rating' | 'comment' | 'createdAt'>,
  includeRequestId = false,
): ReviewDto {
  const dto: ReviewDto = {
    id: doc._id.toString(),
    rating: doc.rating,
    createdAt: doc.createdAt.toISOString(),
  };
  if (includeRequestId) {
    dto.requestId = doc.requestId.toString();
  }
  if (typeof doc.comment === 'string' && doc.comment.length > 0) {
    dto.comment = doc.comment;
  }
  return dto;
}
