import { useCallback } from 'react';
import { useAuth } from '@/contracts/auth.contract';
import { technicianActions, type TechnicianAction } from '@/contracts/technician.api.contract';
import { ApiFailure } from '@/lib/apiClient';
import { catalogApi } from '@/services/catalog.api';
import { requestsApi } from '@/services/requests.api';
import { technicianApi } from '@/services/technician.api';
import { useApiQuery } from './useApiQuery';
import { useApiAction } from './useApiAction';
import { useCategories } from './usePublicCatalog';
import { useRequestDetail } from './useClientModule';

export function useTechnicianProfile() {
  const { user } = useAuth();
  const userId = user?.id;
  const profile = useApiQuery(technicianApi.profile);
  const specialties = useCategories();
  const loadReviews = useCallback(
    (signal: AbortSignal) =>
      userId ? catalogApi.reviews(userId, {}, signal) : Promise.resolve([]),
    [userId],
  );
  const reviews = useApiQuery(loadReviews);
  const save = useApiAction(async (input: Parameters<typeof technicianApi.update>[0]) => {
    const saved = await technicianApi.update(input);
    profile.retry();
    return saved;
  });
  return { profile, specialties, reviews, save };
}

export function useTechnicianRequest(id: string) {
  const { user } = useAuth();
  const profile = useApiQuery(technicianApi.profile);
  const request = useRequestDetail(id);
  const actions =
    user?.role === 'TECHNICIAN' && request.data?.technicianId === user.id
      ? technicianActions(request.data.status, profile.data?.available)
      : [];
  const transition = useApiAction(async (action: TechnicianAction) => {
    if (!actions.includes(action)) throw new ApiFailure('http', 409);
    try {
      return await requestsApi.updateStatus(id, action);
    } finally {
      request.retry();
    }
  });
  return { request, profile, actions, transition };
}
