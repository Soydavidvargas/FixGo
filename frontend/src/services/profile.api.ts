import { profileUpdateSchema, type ProfileUpdate } from '@/contracts/requests.contract';
import { apiClient, type ApiClient } from '@/lib/apiClient';
import { userSchema } from './auth.api';

export function createProfileApi(client: ApiClient) {
  return {
    get(signal?: AbortSignal) {
      return client.request('/me', { signal, session: 'protected', decode: userSchema.parse });
    },
    update(input: ProfileUpdate) {
      return client.request('/me', {
        method: 'PATCH',
        session: 'protected',
        body: profileUpdateSchema.parse(input),
        decode: userSchema.parse,
      });
    },
  };
}

export const profileApi = createProfileApi(apiClient);
