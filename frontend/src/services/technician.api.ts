import { technicianUpdateSchema, type TechnicianUpdate } from '@/contracts/technician.api.contract';
import { apiClient, type ApiClient } from '@/lib/apiClient';
import { technicianSchema } from './catalog.api';

export function createTechnicianApi(client: ApiClient) {
  return {
    profile(signal?: AbortSignal) {
      return client.request('/technicians/me', {
        signal,
        session: 'protected',
        decode: technicianSchema.parse,
      });
    },
    update(input: TechnicianUpdate) {
      return client.request('/technicians/me', {
        method: 'PUT',
        session: 'protected',
        body: technicianUpdateSchema.parse(input),
        decode: technicianSchema.parse,
      });
    },
  };
}

export const technicianApi = createTechnicianApi(apiClient);
