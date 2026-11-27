import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';
import type { UserRole } from '../types/express.js';

export const USER_ROLES: readonly UserRole[] = ['CLIENT', 'TECHNICIAN', 'ADMIN'] as const;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
    },
    consentAt: {
      type: Date,
      required: true,
    },
    adminFenceToken: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  },
);

export type UserSchemaType = InferSchemaType<typeof userSchema>;

export interface UserDocument extends UserSchemaType {
  _id: Types.ObjectId;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export const UserModel =
  (mongoose.models['User'] as mongoose.Model<UserSchemaType> | undefined) ??
  mongoose.model<UserSchemaType>('User', userSchema);

/**
 * Projects a User document to the public/authenticated OpenAPI User DTO without passwordHash.
 */
export function toUserDto(
  doc: Pick<UserDocument, '_id' | 'name' | 'email' | 'role' | 'active'>,
): UserDto {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    active: doc.active,
  };
}
