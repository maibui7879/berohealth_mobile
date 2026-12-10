import { API_BASE_URL, TOKEN_KEYS } from '../config';
import { ApiEnvelope, ApiError, HttpMethod } from './types';
import { tokenStorage } from './token-storage';

const joinUrl = (path: string) =>
  `${API_BASE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

export const getAccessToken = async () =>
  tokenStorage.get(TOKEN_KEYS.accessToken);

export const getRefreshToken = async () =>
  tokenStorage.get(TOKEN_KEYS.refreshToken);

export async function saveAuthTokens(tokens: {
  access_token: string;
  refresh_token: string;
  user_id?: string;
}) {
  await tokenStorage.set(TOKEN_KEYS.accessToken, tokens.access_token);
  await tokenStorage.set(TOKEN_KEYS.refreshToken, tokens.refresh_token);
  if (tokens.user_id) await tokenStorage.set(TOKEN_KEYS.userId, tokens.user_id);
}

export async function clearAuthTokens() {
  await tokenStorage.clearAuth();
}

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  retry?: boolean;
}

const isFormData = (body: unknown): body is FormData =>
  typeof FormData !== 'undefined' && body instanceof FormData;

let refreshPromise: Promise<boolean> | null = null;

async function refreshTokenOnce(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;

  try {
    const response = await fetch(joinUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!response.ok) {
      await clearAuthTokens();
      return false;
    }

    const result = (await response.json()) as ApiEnvelope<{
      access_token: string;
      refresh_token: string;
      user_id?: string;
    }>;

    if (!result.data?.access_token) return false;
    await saveAuthTokens(result.data);
    return true;
  } catch {
    return false;
  }
}

async function tryRefreshToken() {
  if (!refreshPromise) {
    refreshPromise = refreshTokenOnce().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    retry = true,
  } = options;

  const requestHeaders = { ...headers };
  let requestBody: RequestInit['body'];

  if (body !== undefined) {
    if (isFormData(body)) {
      requestBody = body;
    } else {
      requestHeaders['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }
  }

  if (auth) {
    const accessToken = await getAccessToken();
    if (accessToken) requestHeaders.Authorization = `Bearer ${accessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(joinUrl(path), {
      method,
      headers: requestHeaders,
      body: requestBody,
    });
  } catch (error) {
    throw new ApiError(
      error instanceof Error ? error.message : 'Không thể kết nối tới máy chủ',
      0,
      path,
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const raw: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (response.status === 401 && auth && retry && (await tryRefreshToken())) {
    return apiRequest<T>(path, { ...options, retry: false });
  }

  if (!response.ok) {
    const message =
      raw && typeof raw === 'object' && 'message' in raw
        ? String((raw as { message?: unknown }).message ?? '')
        : `Yêu cầu thất bại (${response.status})`;
    throw new ApiError(message, response.status, path);
  }

  if (raw && typeof raw === 'object' && 'data' in raw) {
    return (raw as ApiEnvelope<T>).data;
  }
  return raw as T;
}

export const api = {
  get: <T>(path: string, auth = true) =>
    apiRequest<T>(path, { method: 'GET', auth }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: 'POST', body, auth }),
  put: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: 'PUT', body, auth }),
  patch: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: 'PATCH', body, auth }),
  delete: <T>(path: string, auth = true) =>
    apiRequest<T>(path, { method: 'DELETE', auth }),
};
