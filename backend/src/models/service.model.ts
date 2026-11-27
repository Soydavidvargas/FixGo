import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';

const serviceSchema = new Schema(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
      default: '',
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'services',
  },
);

serviceSchema.index({ categoryId: 1, active: 1 });

export type ServiceSchemaType = InferSchemaType<typeof serviceSchema>;

export interface ServiceDocument extends ServiceSchemaType {
  _id: Types.ObjectId;
}

export interface ServiceDto {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  active: boolean;
}

export const ServiceModel =
  (mongoose.models['Service'] as mongoose.Model<ServiceSchemaType> | undefined) ??
  mongoose.model<ServiceSchemaType>('Service', serviceSchema);

export function toServiceDto(
  doc: Pick<ServiceDocument, '_id' | 'categoryId' | 'name' | 'description' | 'active'>,
): ServiceDto {
  return {
    id: doc._id.toString(),
    categoryId: doc.categoryId.toString(),
    name: doc.name,
    description: doc.description,
    active: doc.active,
  };
}
