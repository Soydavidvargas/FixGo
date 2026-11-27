import mongoose from 'mongoose';
import { NotFoundError } from '../errors/AppError.js';
import { CategoryModel, toCategoryDto, type CategoryDto } from '../models/category.model.js';
import { ServiceModel, toServiceDto, type ServiceDto } from '../models/service.model.js';
import {
  TechnicianProfileModel,
  toTechnicianDto,
  type TechnicianDto,
} from '../models/technicianProfile.model.js';
import { UserModel } from '../models/user.model.js';
import type { ActiveCategorySummary } from '../modules/recommendations/recommendations.contract.js';
import { toPaginationParams } from '../validators/common.validators.js';
import type { TechniciansSearchQuery } from '../validators/profile.validators.js';

/**
 * Returns active categories ordered by name (RF-006).
 */
export async function listActiveCategories(): Promise<CategoryDto[]> {
  const docs = await CategoryModel.find({ active: true }).sort({ name: 1 }).lean();
  return docs.map(toCategoryDto);
}

/**
 * Provides active category summaries to the Codex AI recommendation module (PB-10 / RF-011).
 */
export async function getActiveCategoriesForAI(): Promise<ActiveCategorySummary[]> {
  const docs = await CategoryModel.find({ active: true })
    .select('_id name slug description')
    .sort({ name: 1 })
    .lean();

  return docs.map((doc) => ({
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
  }));
}

/**
 * Returns active services whose parent category is also active (RF-007, RN-014).
 */
export async function listActiveServices(categoryId?: string): Promise<ServiceDto[]> {
  const activeCategoryIds = await CategoryModel.find({ active: true }).distinct('_id');
  const activeIdStrings = new Set(activeCategoryIds.map((id) => id.toString()));

  if (categoryId !== undefined) {
    if (!activeIdStrings.has(categoryId)) {
      return [];
    }
    const docs = await ServiceModel.find({ categoryId, active: true }).sort({ name: 1 }).lean();
    return docs.map(toServiceDto);
  }

  const docs = await ServiceModel.find({
    active: true,
    categoryId: { $in: activeCategoryIds },
  })
    .sort({ name: 1 })
    .lean();

  return docs.map(toServiceDto);
}

/**
 * Searches active, available technicians matching specialty and Colombian location filters (RF-008).
 */
export async function searchPublicTechnicians(
  query: TechniciansSearchQuery,
): Promise<TechnicianDto[]> {
  const activeUsers = await UserModel.find({ role: 'TECHNICIAN', active: true })
    .select('_id name')
    .lean();

  if (activeUsers.length === 0) {
    return [];
  }

  const userMap = new Map(activeUsers.map((u) => [u._id.toString(), u]));
  const profileFilter: Record<string, unknown> = {
    userId: { $in: activeUsers.map((u) => u._id) },
    available: true,
  };

  if (query.categoryId) {
    profileFilter['specialtyIds'] = new mongoose.Types.ObjectId(query.categoryId);
  }
  if (query.departmentCode) {
    profileFilter['departmentCode'] = query.departmentCode;
  }
  if (query.municipalityCode) {
    profileFilter['municipalityCode'] = query.municipalityCode;
  }

  const { skip, limit } = toPaginationParams(query);
  const profiles = await TechnicianProfileModel.find(profileFilter)
    .sort({ experienceYears: -1, _id: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const results: TechnicianDto[] = [];
  for (const profile of profiles) {
    const user = userMap.get(profile.userId.toString());
    if (user) {
      results.push(toTechnicianDto(user, profile));
    }
  }
  return results;
}

/**
 * Returns public profile of an active technician without exposing private fields (RF-009).
 */
export async function getPublicTechnicianById(technicianUserId: string): Promise<TechnicianDto> {
  const user = await UserModel.findOne({
    _id: technicianUserId,
    role: 'TECHNICIAN',
    active: true,
  })
    .select('_id name')
    .lean();

  if (!user) {
    throw new NotFoundError('Técnico no encontrado', 'NOT_FOUND');
  }

  const profile = await TechnicianProfileModel.findOne({ userId: user._id }).lean();
  return toTechnicianDto(user, profile);
}
