import { useCallback, useState } from 'react';
import { useAuth } from '@/contracts/auth.contract';
import { canCancel, type NewReview, type RequestListQuery } from '@/contracts/requests.contract';
import { catalogApi } from '@/services/catalog.api';
import { profileApi } from '@/services/profile.api';
import { requestsApi } from '@/services/requests.api';
import { ApiFailure } from '@/lib/apiClient';
import { useApiAction } from './useApiAction';
import { useApiQuery } from './useApiQuery';
import { useCategories } from './usePublicCatalog';

export function usePersonalProfile() {
  const { refreshSession } = useAuth();
  const profile = useApiQuery(profileApi.get);
  const save = useApiAction(async (input: Parameters<typeof profileApi.update>[0]) => {
    const saved = await profileApi.update(input);
    profile.retry();
    await refreshSession();
    return saved;
  });
  return { profile, save };
}

export function useManualRequestOptions(
  categoryId: string,
  departmentCode: string,
  municipalityCode: string,
) {
  const categories = useCategories();
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!categoryId) return { services: [], technicians: [] };
      const [services, technicians] = await Promise.all([
        catalogApi.services(categoryId, signal),
        catalogApi.technicians({ categoryId, departmentCode, municipalityCode }, signal),
      ]);
      return { services, technicians };
    },
    [categoryId, departmentCode, municipalityCode],
  );
  const options = useApiQuery(load);
  const submit = useApiAction(requestsApi.create);
  return { categories, options, submit };
}

export function useRequestHistory({ status, page, limit }: RequestListQuery = {}) {
  const load = useCallback(
    (signal: AbortSignal) => requestsApi.list({ status, page, limit }, signal),
    [status, page, limit],
  );
  return useApiQuery(load);
}

export function useRequestDetail(id: string) {
  const load = useCallback((signal: AbortSignal) => requestsApi.get(id, signal), [id]);
  return useApiQuery(load);
}

export function useClientRequest(id: string) {
  const { user } = useAuth();
  const request = useRequestDetail(id);
  const [reviewedId, setReviewedId] = useState<string | null>(null);
  const owned = request.data?.clientId === user?.id && user?.role === 'CLIENT';
  const allowCancel = !!(owned && request.data && canCancel(request.data.status, 'CLIENT'));
  const allowReview = owned && request.data?.status === 'COMPLETED' && reviewedId !== id;

  const cancel = useApiAction(async () => {
    if (!allowCancel) throw new ApiFailure('http', 409);
    try {
      return await requestsApi.updateStatus(id, 'CANCELLED');
    } finally {
      request.retry();
    }
  });
  const review = useApiAction(async (input: NewReview) => {
    if (!allowReview) throw new ApiFailure('http', 409);
    try {
      const result = await requestsApi.review(id, input);
      setReviewedId(id);
      return result;
    } catch (error) {
      if (error instanceof ApiFailure && error.detail?.code === 'REVIEW_ALREADY_EXISTS')
        setReviewedId(id);
      throw error;
    }
  });
  return { request, allowCancel, allowReview, cancel, review };
}
