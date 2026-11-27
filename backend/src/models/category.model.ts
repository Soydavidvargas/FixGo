import mongoose, { Schema, type InferSchemaType, type Types } from 'mongoose';

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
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
    collection: 'categories',
  },
);

export type CategorySchemaType = InferSchemaType<typeof categorySchema>;

export interface CategoryDocument extends CategorySchemaType {
  _id: Types.ObjectId;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
}

export const CategoryModel =
  (mongoose.models['Category'] as mongoose.Model<CategorySchemaType> | undefined) ??
  mongoose.model<CategorySchemaType>('Category', categorySchema);

export function toCategoryDto(
  doc: Pick<CategoryDocument, '_id' | 'name' | 'slug' | 'description' | 'active'>,
): CategoryDto {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    active: doc.active,
  };
}
