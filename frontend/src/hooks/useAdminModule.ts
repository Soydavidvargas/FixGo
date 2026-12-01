import { useCallback } from 'react';
import type {
  AdminRequestsQuery,
  CategoryInput,
  Pagination,
  ServiceInput,
} from '@/contracts/admin.api.contract';
import { adminApi } from '@/services/admin.api';
import { useApiAction } from './useApiAction';
import { useApiQuery } from './useApiQuery';

export function useAdminMetrics() {
  return useApiQuery(adminApi.metrics);
}

export function useAdminUsers({ page, limit }: Pagination = {}) {
  const load = useCallback(
    (signal: AbortSignal) => adminApi.users({ page, limit }, signal),
    [page, limit],
  );
  const users = useApiQuery(load);
  const setActive = useApiAction(async (id: string, active: boolean) => {
    try {
      return await adminApi.setActive(id, active);
    } finally {
      users.retry();
    }
  });
  return { users, setActive };
}

export function useAdminCatalog() {
  const categories = useApiQuery(adminApi.categories);
  const services = useApiQuery(adminApi.services);
  const saveCategory = useApiAction(async (input: CategoryInput, id?: string) => {
    const result = await adminApi.saveCategory(input, id);
    categories.retry();
    return result;
  });
  const saveService = useApiAction(async (input: ServiceInput, id?: string) => {
    const result = await adminApi.saveService(input, id);
    services.retry();
    return result;
  });
  return { categories, services, saveCategory, saveService };
}

export function useAdminRequests({ status, categoryId, page, limit }: AdminRequestsQuery = {}) {
  const load = useCallback(
    (signal: AbortSignal) => adminApi.requests({ status, categoryId, page, limit }, signal),
    [status, categoryId, page, limit],
  );
  return useApiQuery(load);
}
