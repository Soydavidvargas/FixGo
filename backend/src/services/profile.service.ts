import { BadRequestError, NotFoundError } from '../errors/AppError.js';
import { CategoryModel } from '../models/category.model.js';
import {
  TechnicianProfileModel,
  toTechnicianDto,
  type TechnicianDto,
} from '../models/technicianProfile.model.js';
import { toUserDto, UserModel, type UserDto } from '../models/user.model.js';
import type {
  ProfileUpdateInput,
  TechnicianUpdateInput,
} from '../validators/profile.validators.js';

export async function getOwnProfile(userId: string): Promise<UserDto> {
  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
  }
  return toUserDto(user);
}

export async function updateOwnProfile(
  userId: string,
  input: ProfileUpdateInput,
): Promise<UserDto> {
  const updated = await UserModel.findByIdAndUpdate(
    userId,
    { $set: { name: input.name } },
    { returnDocument: 'after', runValidators: true },
  ).lean();

  if (!updated) {
    throw new NotFoundError('Usuario no encontrado', 'NOT_FOUND');
  }
  return toUserDto(updated);
}

export async function getOwnTechnicianProfile(userId: string): Promise<TechnicianDto> {
  const user = await UserModel.findOne({ _id: userId, role: 'TECHNICIAN' })
    .select('_id name')
    .lean();
  if (!user) {
    throw new NotFoundError('Perfil de técnico no encontrado', 'NOT_FOUND');
  }

  const profile = await TechnicianProfileModel.findOne({ userId: user._id }).lean();
  return toTechnicianDto(user, profile);
}

export async function upsertOwnTechnicianProfile(
  userId: string,
  input: TechnicianUpdateInput,
): Promise<TechnicianDto> {
  const user = await UserModel.findOne({ _id: userId, role: 'TECHNICIAN' })
    .select('_id name')
    .lean();
  if (!user) {
    throw new NotFoundError('Perfil de técnico no encontrado', 'NOT_FOUND');
  }

  const activeCategoryCount = await CategoryModel.countDocuments({
    _id: { $in: input.specialtyIds },
    active: true,
  });

  if (activeCategoryCount !== input.specialtyIds.length) {
    throw new BadRequestError(
      'Una o más especialidades no existen o están inactivas',
      'INVALID_SPECIALTY',
    );
  }

  const profile = await TechnicianProfileModel.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        specialtyIds: input.specialtyIds,
        departmentCode: input.departmentCode,
        municipalityCode: input.municipalityCode,
        available: input.available,
        bio: input.bio,
        experienceYears: input.experienceYears,
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true },
  ).lean();

  return toTechnicianDto(user, profile);
}
