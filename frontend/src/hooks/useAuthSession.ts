import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthContextValue, AuthStatus } from '@/contracts/auth.contract';
import type { AuthUser } from '@/contracts/types';
import type { LoginFormValues } from '@/contracts/public.contract';
import { apiClient, ApiFailure, errorMessage } from '@/lib/apiClient';
import { authApi } from '@/services/auth.api';

interface SessionState {
  status: AuthStatus;
  user: AuthUser | null;
  error?: string;
}

const signedOut: SessionState = { status: 'unauthenticated', user: null };

export function useAuthSession(): AuthContextValue {
  const [state, setState] = useState<SessionState>({ status: 'loading', user: null });
  const revision = useRef(0);
  const refresh = useRef<AbortController | null>(null);
  const mutating = useRef(false);

  const cancelRefresh = useCallback(() => {
    revision.current++;
    refresh.current?.abort();
  }, []);

  const refreshSession = useCallback(async () => {
    if (mutating.current) return;
    const issued = ++revision.current;
    refresh.current?.abort();
    const controller = new AbortController();
    refresh.current = controller;
    try {
      const user = await authApi.session(controller.signal);
      if (issued === revision.current) {
        setState(user.active ? { status: 'authenticated', user } : signedOut);
      }
    } catch (error) {
      if (issued !== revision.current) return;
      if (error instanceof ApiFailure && error.status === 401) {
        apiClient.advanceSession();
        setState(signedOut);
      } else {
        setState({ status: 'error', user: null, error: errorMessage(error) });
      }
    } finally {
      if (refresh.current === controller) refresh.current = null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = apiClient.onUnauthorized(() => {
      if (mutating.current) return;
      cancelRefresh();
      setState(signedOut);
    });
    const mounted = new AbortController();
    queueMicrotask(() => {
      if (!mounted.signal.aborted) void refreshSession();
    });
    const revalidate = () => {
      if (document.visibilityState !== 'hidden') void refreshSession();
    };
    window.addEventListener('focus', revalidate);
    document.addEventListener('visibilitychange', revalidate);
    return () => {
      unsubscribe();
      mounted.abort();
      window.removeEventListener('focus', revalidate);
      document.removeEventListener('visibilitychange', revalidate);
      cancelRefresh();
    };
  }, [cancelRefresh, refreshSession]);

  const mutateSession = useCallback(
    async <T>(mutate: () => Promise<T>): Promise<T> => {
      if (mutating.current) throw new Error('Ya hay una operación de sesión en curso.');
      mutating.current = true;
      cancelRefresh();
      apiClient.advanceSession();
      try {
        return await mutate();
      } finally {
        apiClient.advanceSession();
        mutating.current = false;
      }
    },
    [cancelRefresh],
  );

  const login = useCallback(
    async (input: LoginFormValues) => {
      try {
        return await mutateSession(async () => {
          const user = await authApi.login(input);
          if (!user.active) {
            setState(signedOut);
            throw new ApiFailure('http', 401);
          }
          setState({ status: 'authenticated', user });
          return user;
        });
      } catch (error) {
        if (state.status === 'loading') void refreshSession();
        throw error;
      }
    },
    [mutateSession, refreshSession, state.status],
  );

  const logout = useCallback(
    () =>
      mutateSession(async () => {
        try {
          await authApi.logout();
        } catch (error) {
          if (!(error instanceof ApiFailure && error.status === 401)) throw error;
        }
        setState(signedOut);
      }),
    [mutateSession],
  );

  return { ...state, refreshSession, login, logout };
}
