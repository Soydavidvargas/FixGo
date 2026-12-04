import { z } from 'zod';
import type { CategoryDto, ReviewDto, ServiceDto, TechnicianDto } from '@/contracts/types';
import type { ServicesFilters } from '@/contracts/public.contract';
import { apiClient, type ApiClient } from '@/lib/apiClient';

export const categorySchema: z.ZodType<CategoryDto> = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  active: z.boolean(),
});
export const serviceSchema: z.ZodType<ServiceDto> = z.object({
  id: z.string(),
  categoryId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  active: z.boolean(),
});
export const technicianSchema: z.ZodType<TechnicianDto> = z.object({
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
      return client.request('/categories', { signal, decode: categorySchema.array().parse });
    },
    services(categoryId?: string, signal?: AbortSignal) {
      return client.request('/services', {
        signal,
        query: { categoryId },
        decode: serviceSchema.array().parse,
      });
    },
    technicians(filters: TechnicianFilters, signal?: AbortSignal) {
      return client.request('/technicians', {
        signal,
        query: filters,
        decode: technicianSchema.array().parse,
      });
    },
    technician(id: string, signal?: AbortSignal) {
      return client.request(`/technicians/${encodeURIComponent(id)}`, {
        signal,
        decode: technicianSchema.parse,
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

const demoCategories = categorySchema.array().parse([
  {
    id: '000000000000000000000001',
    slug: 'electricidad',
    name: 'Electricidad',
    description: 'Instalaciones y mantenimiento eléctrico.',
    active: true,
  },
  {
    id: '000000000000000000000002',
    slug: 'plomeria',
    name: 'Plomería',
    description: 'Soluciones para fugas y grifería.',
    active: true,
  },
  {
    id: '000000000000000000000003',
    slug: 'mantenimiento',
    name: 'Mantenimiento',
    description: 'Mejoras y arreglos para tu hogar.',
    active: true,
  },
]);

const demoServices = serviceSchema.array().parse([
  {
    id: '000000000000000000000011',
    categoryId: '000000000000000000000001',
    name: 'Instalación de luminarias',
    description: 'Instalación o cambio de luminarias.',
    active: true,
  },
  {
    id: '000000000000000000000012',
    categoryId: '000000000000000000000002',
    name: 'Reparación de fugas',
    description: 'Revisión y reparación de fugas de agua.',
    active: true,
  },
  {
    id: '000000000000000000000013',
    categoryId: '000000000000000000000003',
    name: 'Montaje de muebles',
    description: 'Armado y ajuste de muebles para el hogar.',
    active: true,
  },
]);

const liveCatalog = createCatalogApi(apiClient);
export const catalogApi: typeof liveCatalog =
  import.meta.env.MODE === 'demo'
    ? {
        ...liveCatalog,
        categories: async () => demoCategories,
        services: async (categoryId) =>
          categoryId
            ? demoServices.filter((service) => service.categoryId === categoryId)
            : demoServices,
        technicians: async () => [],
      }
    : liveCatalog;
