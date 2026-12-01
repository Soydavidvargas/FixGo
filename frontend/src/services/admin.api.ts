import {
  activeSchema,
  adminRequestsQuerySchema,
  categoryInputSchema,
  metricsSchema,
  paginationSchema,
  serviceInputSchema,
  type AdminRequestsQuery,
  type CategoryInput,
  type Pagination,
  type ServiceInput,
} from '@/contracts/admin.api.contract';
import { objectIdSchema, requestDtoSchema } from '@/contracts/requests.contract';
import { apiClient, type ApiClient } from '@/lib/apiClient';
import { userSchema } from './auth.api';
import { categorySchema, serviceSchema } from './catalog.api';

const usersSchema = userSchema.array();
const categoriesSchema = categorySchema.array();
const servicesSchema = serviceSchema.array();
const requestsSchema = requestDtoSchema.array();

export function createAdminApi(client: ApiClient) {
  return {
    metrics(signal?: AbortSignal) {
      return client.request('/admin/metrics', {
        signal,
        session: 'protected',
        decode: metricsSchema.parse,
      });
    },
    users(query: Pagination = {}, signal?: AbortSignal) {
      return client.request('/admin/users', {
        signal,
        query: paginationSchema.parse(query),
        session: 'protected',
        decode: usersSchema.parse,
      });
    },
    setActive(id: string, active: boolean) {
      return client.request(`/admin/users/${objectIdSchema.parse(id)}/active`, {
        method: 'PATCH',
        session: 'protected',
        body: activeSchema.parse({ active }),
        decode: userSchema.parse,
      });
    },
    categories(signal?: AbortSignal) {
      return client.request('/admin/categories', {
        signal,
        session: 'protected',
        decode: categoriesSchema.parse,
      });
    },
    saveCategory(input: CategoryInput, id?: string) {
      return client.request(
        id ? `/admin/categories/${objectIdSchema.parse(id)}` : '/admin/categories',
        {
          method: id ? 'PUT' : 'POST',
          session: 'protected',
          body: categoryInputSchema.parse(input),
          decode: categorySchema.parse,
        },
      );
    },
    services(signal?: AbortSignal) {
      return client.request('/admin/services', {
        signal,
        session: 'protected',
        decode: servicesSchema.parse,
      });
    },
    saveService(input: ServiceInput, id?: string) {
      return client.request(
        id ? `/admin/services/${objectIdSchema.parse(id)}` : '/admin/services',
        {
          method: id ? 'PUT' : 'POST',
          session: 'protected',
          body: serviceInputSchema.parse(input),
          decode: serviceSchema.parse,
        },
      );
    },
    requests(query: AdminRequestsQuery = {}, signal?: AbortSignal) {
      return client.request('/admin/requests', {
        signal,
        query: adminRequestsQuerySchema.parse(query),
        session: 'protected',
        decode: requestsSchema.parse,
      });
    },
  };
}

export const adminApi = createAdminApi(apiClient);
