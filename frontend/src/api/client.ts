import type { ApiEnvelope, ApiErrorBody } from './types';

export class ApiClientError extends Error {
  code: string;
  status: number;
  isNetworkError: boolean;

  constructor(code: string, message: string, status: number, isNetworkError = false) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (typeof raw === 'string' && raw.trim().length > 0) {
    let base = raw.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
    // Accept a bare host such as "routeaware-api.onrender.com".
    if (!/^https?:\/\//i.test(base)) {
      base = `${/^(localhost|127\.0\.0\.1)(:|$)/.test(base) ? 'http' : 'https'}://${base}`;
    }
    return base;
  }
  // No setting: in the built site (Vercel) the API lives on the same domain under /api;
  // during local `npm run dev` it runs separately on port 8000.
  return import.meta.env.PROD ? '' : 'http://localhost:8000';
}

function describeApiLocation(): string {
  const base = getApiBaseUrl();
  return base || (typeof window !== 'undefined' ? window.location.origin : 'this site');
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value).trim());
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<ApiEnvelope<T>> {
  const url = `${getApiBaseUrl()}${path}${buildQueryString(params)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiClientError(
      'BACKEND_UNREACHABLE',
      `Could not reach the RouteAware API at ${describeApiLocation()}. Start the backend server or check VITE_API_BASE_URL.`,
      0,
      true,
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const errBody = body as ApiErrorBody | null;
    const code = errBody?.error?.code ?? `HTTP_${response.status}`;
    const message =
      errBody?.error?.message ?? `Request failed with status ${response.status}. Please retry.`;
    throw new ApiClientError(code, message, response.status, false);
  }

  return body as ApiEnvelope<T>;
}
