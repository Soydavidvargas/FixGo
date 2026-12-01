import { createContext, useContext } from 'react';
import type { ApiError, AuthUser } from './types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  error?: ApiError | string | null;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export const DEFAULT_AUTH_VALUE: AuthContextValue = {
  status: 'unauthenticated',
  user: null,
  error: null,
  refreshSession: async () => undefined,
  logout: async () => undefined,
};

export const AuthContext = createContext<AuthContextValue>(DEFAULT_AUTH_VALUE);

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
