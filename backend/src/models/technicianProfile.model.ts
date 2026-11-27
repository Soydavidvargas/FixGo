import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';

const technicianProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    specialtyIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Category', required: true }],
      required: true,
      default: [],
    },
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
    available: {
      type: Boolean,
      required: true,
      default: true,
    },
    bio: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 70,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'technician_profiles',
  },
);

technicianProfileSchema.index({ municipalityCode: 1, available: 1 });
technicianProfileSchema.index({ departmentCode: 1, available: 1 });
technicianProfileSchema.index({ specialtyIds: 1, available: 1 });

export type TechnicianProfileSchemaType = InferSchemaType<typeof technicianProfileSchema>;

export interface TechnicianProfileDocument extends TechnicianProfileSchemaType {
  _id: Types.ObjectId;
}

export interface TechnicianDto {
  id: string;
  name: string;
  specialtyIds?: string[];
  departmentCode?: string;
  municipalityCode?: string;
  available?: boolean;
  bio?: string;
  experienceYears?: number;
}

export const TechnicianProfileModel =
  (mongoose.models['TechnicianProfile'] as
    mongoose.Model<TechnicianProfileSchemaType> | undefined) ??
  mongoose.model<TechnicianProfileSchemaType>('TechnicianProfile', technicianProfileSchema);

/**
 * Projects public Technician DTO using userId as canonical id (OAS-09, TRD 04).
 * Never exposes private fields such as email or passwordHash.
 */
export function toTechnicianDto(
  user: { _id: Types.ObjectId; name: string },
  profile?: Pick<
    TechnicianProfileDocument,
    'specialtyIds' | 'departmentCode' | 'municipalityCode' | 'available' | 'bio' | 'experienceYears'
  > | null,
): TechnicianDto {
  const base: TechnicianDto = {
    id: user._id.toString(),
    name: user.name,
  };

  if (!profile) {
    return base;
  }

  return {
    ...base,
    specialtyIds: profile.specialtyIds.map((id) => id.toString()),
    departmentCode: profile.departmentCode,
    municipalityCode: profile.municipalityCode,
    available: profile.available,
    bio: profile.bio,
    experienceYears: profile.experienceYears,
  };
}
