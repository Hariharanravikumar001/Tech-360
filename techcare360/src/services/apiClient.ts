const API_BASE =
  process.env.REACT_APP_API_BASE ||
  (window.location.hostname.includes('catalystserverless')
    ? '/server/techcare_api/api/v1'
    : '/api/v1');

const TOKEN_STORAGE_KEY = 'tc360_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export class ApiClientError extends Error {
  code: string;
  status: number;
  data?: unknown;

  constructor(message: string, code = 'API_ERROR', status = 500, data?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { 'X-TechCare-Token': token } : {}),
    ...(options.headers as Record<string, string> | undefined)
  };
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new ApiClientError(`HTTP ${response.status} error from TechCare API`, 'HTTP_ERROR', response.status);
    }
    return (await response.text()) as unknown as T;
  }

  const json = await response.json();
  if (!response.ok || !json.success) {
    throw new ApiClientError(
      json?.error?.message || `Request failed (${response.status})`,
      json?.error?.code || 'REQUEST_ERROR',
      response.status,
      json?.data
    );
  }
  return json.data as T;
}

export async function apiRequestWithMeta<T, M = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T; meta: M }> {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-TechCare-Token': token } : {}),
      ...(options.headers as Record<string, string> | undefined)
    }
  });
  const json = await response.json();
  if (!response.ok || !json.success) {
    throw new ApiClientError(
      json?.error?.message || `Request failed (${response.status})`,
      json?.error?.code || 'REQUEST_ERROR',
      response.status,
      json?.data
    );
  }
  return { data: json.data as T, meta: (json.meta || {}) as M };
}

export function getCsvExportUrl() {
  return `${API_BASE}/analytics/export`;
}
