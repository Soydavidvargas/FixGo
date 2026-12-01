import { useCallback } from 'react';
import type { ServicesFilters } from '@/contracts/public.contract';
import { catalogApi } from '@/services/catalog.api';
import { useApiQuery } from './useApiQuery';

export function useCategories() {
  return useApiQuery(catalogApi.categories);
}

export const TECHNICIAN_PAGE_SIZE = 20;

export function usePublicCatalog(
  { categoryId, departmentCode, municipalityCode }: ServicesFilters,
  page: number,
) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [services, technicians] = await Promise.all([
        catalogApi.services(categoryId, signal),
        catalogApi.technicians(
          {
            categoryId,
            departmentCode,
            municipalityCode,
            page,
            limit: TECHNICIAN_PAGE_SIZE,
          },
          signal,
        ),
      ]);
      return { services, technicians };
    },
    [categoryId, departmentCode, municipalityCode, page],
  );
  return useApiQuery(load);
}

export function usePublicTechnician(id: string) {
  const loadProfile = useCallback((signal: AbortSignal) => catalogApi.technician(id, signal), [id]);
  const loadReviews = useCallback(
    (signal: AbortSignal) => catalogApi.reviews(id, {}, signal),
    [id],
  );
  return { profile: useApiQuery(loadProfile), reviews: useApiQuery(loadReviews) };
}
