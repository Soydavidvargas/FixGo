export interface FrontendEnv {
  apiBaseUrl: string;
}

/**
 * Public non-sensitive frontend environment configuration.
 * Never reads or exposes private backend secrets.
 */
export function getFrontendEnv(): FrontendEnv {
  const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const apiBaseUrl =
    typeof rawBaseUrl === 'string' && rawBaseUrl.trim().length > 0
      ? rawBaseUrl.trim().replace(/\/+$/, '')
      : '/api/v1';

  return { apiBaseUrl };
}
