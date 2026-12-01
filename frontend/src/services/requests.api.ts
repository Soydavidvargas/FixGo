import {
  newRequestSchema,
  newReviewSchema,
  objectIdSchema,
  requestDtoSchema,
  requestListQuerySchema,
  requestStatusSchema,
  submittedReviewSchema,
  type NewRequest,
  type NewReview,
  type RequestListQuery,
} from '@/contracts/requests.contract';
import type { RequestStatus } from '@/contracts/types';
import { apiClient, type ApiClient } from '@/lib/apiClient';

function requestPath(id: string): `/requests/${string}` {
  return `/requests/${objectIdSchema.parse(id)}`;
}
const requestListSchema = requestDtoSchema.array();

export function createRequestsApi(client: ApiClient) {
  return {
    list(query: RequestListQuery = {}, signal?: AbortSignal) {
      return client.request('/requests', {
        query: requestListQuerySchema.parse(query),
        session: 'protected',
        signal,
        decode: requestListSchema.parse,
      });
    },
    get(id: string, signal?: AbortSignal) {
      return client.request(requestPath(id), {
        session: 'protected',
        signal,
        decode: requestDtoSchema.parse,
      });
    },
    create(input: NewRequest, idempotencyKey?: string) {
      return client.request('/requests', {
        method: 'POST',
        session: 'protected',
        body: newRequestSchema.parse(input),
        ...(idempotencyKey !== undefined && { idempotencyKey }),
        decode: requestDtoSchema.parse,
      });
    },
    updateStatus(id: string, status: RequestStatus) {
      return client.request(`${requestPath(id)}/status`, {
        method: 'PATCH',
        session: 'protected',
        body: { status: requestStatusSchema.parse(status) },
        decode: requestDtoSchema.parse,
      });
    },
    review(id: string, input: NewReview) {
      return client.request(`${requestPath(id)}/review`, {
        method: 'POST',
        session: 'protected',
        body: newReviewSchema.parse(input),
        decode: submittedReviewSchema.parse,
      });
    },
  };
}

export const requestsApi = createRequestsApi(apiClient);
