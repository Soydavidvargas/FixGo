import { z } from 'zod';
import type { LoginFormValues, RegisterInput } from '@/contracts/public.contract';
import type { AuthUser } from '@/contracts/types';
import { apiClient, type ApiClient } from '@/lib/apiClient';

export const userSchema: z.ZodType<AuthUser> = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().optional(),
  active: z.boolean(),
  role: z.enum(['CLIENT', 'TECHNICIAN', 'ADMIN']),
});

export function createAuthApi(client: ApiClient) {
  return {
    register(input: RegisterInput) {
      return client.request('/auth/register', {
        method: 'POST',
        body: input,
        decode: userSchema.parse,
      });
    },
    login(input: LoginFormValues) {
      return client.request('/auth/login', {
        method: 'POST',
        body: input,
        decode: userSchema.parse,
      });
    },
    session(signal?: AbortSignal) {
      return client.request('/me', { signal, decode: userSchema.parse });
    },
    logout() {
      return client.request('/auth/logout', { method: 'POST', decode: z.undefined().parse });
    },
  };
}

export const authApi = createAuthApi(apiClient);
