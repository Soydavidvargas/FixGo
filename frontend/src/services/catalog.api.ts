import { z } from 'zod';
import type { CategoryDto, ReviewDto, ServiceDto, TechnicianDto } from '@/contracts/types';
import type { ServicesFilters } from '@/contracts/public.contract';
import { apiClient, type ApiClient } from '@/lib/apiClient';

const category: z.ZodType<CategoryDto> = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  active: z.boolean(),
});
const service: z.ZodType<ServiceDto> = z.object({
  id: z.string(),
  categoryId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  active: z.boolean(),
});
const technician: z.ZodType<TechnicianDto> = z.object({
  id: z.string(),
  name: z.string(),
  specialtyIds: z.array(z.string()).optional(),
  departmentCode: z.string().optional(),
  municipalityCode: z.string().optional(),
  available: z.boolean().optional(),
  bio: z.string().optional(),
  experienceYears: z.number().int().optional(),
});
const review: z.ZodType<ReviewDto> = z.object({
  id: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
  createdAt: z.string().optional(),
});

type Pagination = { page?: number; limit?: number };
export type TechnicianFilters = Partial<ServicesFilters> & Pagination;

export function createCatalogApi(client: ApiClient) {
  return {
    categories(signal?: AbortSignal) {
      return client.request('/categories', { signal, decode: category.array().parse });
    },
    services(categoryId?: string, signal?: AbortSignal) {
      return client.request('/services', {
        signal,
        query: { categoryId },
        decode: service.array().parse,
      });
    },
    technicians(filters: TechnicianFilters, signal?: AbortSignal) {
      return client.request('/technicians', {
        signal,
        query: filters,
        decode: technician.array().parse,
      });
    },
    technician(id: string, signal?: AbortSignal) {
      return client.request(`/technicians/${encodeURIComponent(id)}`, {
        signal,
        decode: technician.parse,
      });
    },
    reviews(id: string, options: Pagination = {}, signal?: AbortSignal) {
      return client.request(`/technicians/${encodeURIComponent(id)}/reviews`, {
        signal,
        query: options,
        decode: review.array().parse,
      });
    },
  };
}

export const catalogApi = createCatalogApi(apiClient);
