import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';

const sessionSchema = new Schema(
  {
    jti: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    createdAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  {
    collection: 'sessions',
  },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type SessionSchemaType = InferSchemaType<typeof sessionSchema>;

export interface SessionDocument extends SessionSchemaType {
  _id: Types.ObjectId;
}

export const SessionModel =
  (mongoose.models['Session'] as mongoose.Model<SessionSchemaType> | undefined) ??
  mongoose.model<SessionSchemaType>('Session', sessionSchema);
