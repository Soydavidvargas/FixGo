import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';

export const REQUEST_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

const statusHistoryEntrySchema = new Schema(
  {
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      required: true,
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  { _id: false },
);

const locationSchema = new Schema(
  {
    departmentCode: {
      type: String,
      required: true,
      trim: true,
    },
    municipalityCode: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 200,
    },
  },
  { _id: false },
);

const requestSchema = new Schema(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    technicianId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000,
    },
    location: {
      type: locationSchema,
      required: true,
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      required: true,
      default: 'PENDING',
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      required: true,
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'requests',
  },
);

requestSchema.index({ clientId: 1, createdAt: -1 });
requestSchema.index({ technicianId: 1, status: 1 });

export type RequestSchemaType = InferSchemaType<typeof requestSchema>;

export interface RequestDocument extends RequestSchemaType {
  _id: Types.ObjectId;
}

export const RequestModel =
  (mongoose.models['Request'] as mongoose.Model<RequestSchemaType> | undefined) ??
  mongoose.model<RequestSchemaType>('Request', requestSchema);
