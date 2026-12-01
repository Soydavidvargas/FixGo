import { getFrontendEnv } from './env';
import type { ApiError } from '@/contracts/types';

type FailureKind = 'http' | 'network' | 'invalid-response' | 'aborted';

const messages: Partial<Record<number, string>> = {
  400: 'Revisa los datos enviados.',
  401: 'Verifica tus credenciales o vuelve a iniciar sesión.',
  403: 'No tienes permiso para realizar esta operación.',
  404: 'No se encontró el recurso solicitado.',
  409: 'La operación entra en conflicto con el estado actual.',
  413: 'El contenido supera el límite de 32 KiB.',
  429: 'Hay demasiadas solicitudes. Inténtalo más tarde.',
};

export class ApiFailure extends Error {
  constructor(
    readonly kind: FailureKind,
    readonly status: number | null = null,
    readonly detail: ApiError | null = null,
  ) {
    super(
      kind === 'http'
        ? ((status !== null && status < 500 ? (detail?.message ?? messages[status]) : undefined) ??
            'El servidor no pudo completar la operación.')
        : {
            network: 'No fue posible conectar con FixGo.',
            'invalid-response': 'FixGo devolvió una respuesta no válida.',
            aborted: 'La solicitud fue cancelada.',
          }[kind],
    );
    this.name = 'ApiFailure';
  }
}

function readError(value: unknown): ApiError | null {
  if (typeof value !== 'object' || value === null) return null;
  if (!('code' in value) || !('message' in value)) return null;
  if (typeof value.code !== 'string' || typeof value.message !== 'string') return null;
  const requestId =
    'requestId' in value && typeof value.requestId === 'string' ? value.requestId : undefined;
  return { code: value.code, message: value.message, requestId };
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiFailure ? error.message : 'No pudimos completar la operación.';
}

interface RequestOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  session?: 'protected';
  idempotencyKey?: string;
  decode: (data: unknown) => T;
}

function transportFailure(error: unknown, signal?: AbortSignal): ApiFailure {
  return new ApiFailure(
    signal?.aborted || (error instanceof Error && error.name === 'AbortError')
      ? 'aborted'
      : 'network',
  );
}

export function createApiClient(baseUrl: string, send: typeof fetch = (...args) => fetch(...args)) {
  let generation = 0;
  const unauthorized = new Set<() => void>();

  return {
    advanceSession() {
      generation++;
    },

    onUnauthorized(listener: () => void) {
      unauthorized.add(listener);
      return () => {
        unauthorized.delete(listener);
      };
    },

    async request<T>(path: `/${string}`, options: RequestOptions<T>): Promise<T> {
      const issued = generation;
      const stale = () =>
        options.signal?.aborted || (options.session === 'protected' && issued !== generation);
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value !== undefined && value !== '') query.set(key, String(value));
      }
      const url = baseUrl + path + (query.size ? '?' + query.toString() : '');
      const headers = new Headers({ Accept: 'application/json' });
      if (options.body !== undefined) headers.set('Content-Type', 'application/json');
      if (options.idempotencyKey !== undefined) {
        headers.set('Idempotency-Key', options.idempotencyKey);
      }

      let response: Response;
      try {
        response = await send(url, {
          method: options.method ?? 'GET',
          credentials: 'include',
          headers,
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
          signal: options.signal,
        });
      } catch (error) {
        throw transportFailure(error, options.signal);
      }

      if (stale()) throw new ApiFailure('aborted');
      if (!response.ok) {
        if (response.status === 401 && options.session === 'protected' && issued === generation) {
          generation++;
          for (const listener of unauthorized) listener();
        }
        const detail = await response.json().catch(() => null);
        throw new ApiFailure('http', response.status, readError(detail));
      }
      try {
        const payload: unknown = response.status === 204 ? undefined : await response.json();
        if (stale()) throw new ApiFailure('aborted');
        return options.decode(payload);
      } catch (error) {
        if (stale() || error instanceof ApiFailure) throw new ApiFailure('aborted');
        throw new ApiFailure('invalid-response', response.status);
      }
    },
  };
}

export const apiClient = createApiClient(getFrontendEnv().apiBaseUrl);
export type ApiClient = ReturnType<typeof createApiClient>;
