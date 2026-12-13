import { API_BASE_URL, TOKEN_KEYS } from '../config';
import { ApiEnvelope, ApiError, HttpMethod } from './types';
import { tokenStorage } from './token-storage';

const joinUrl = (path: string) =>
  `${API_BASE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

let cachedAccessToken: string | null | undefined;
let cachedRefreshToken: string | null | undefined;

export const getAccessToken = async () => {
  if (cachedAccessToken !== undefined) return cachedAccessToken;
  cachedAccessToken = await tokenStorage.get(TOKEN_KEYS.accessToken);
  return cachedAccessToken;
};

export const getRefreshToken = async () => {
  if (cachedRefreshToken !== undefined) return cachedRefreshToken;
  cachedRefreshToken = await tokenStorage.get(TOKEN_KEYS.refreshToken);
  return cachedRefreshToken;
};

export async function saveAuthTokens(tokens: {
  access_token: string;
  refresh_token: string;
  user_id?: string;
}) {
  cachedAccessToken = tokens.access_token;
  cachedRefreshToken = tokens.refresh_token;
  await Promise.all([
    tokenStorage.set(TOKEN_KEYS.accessToken, tokens.access_token),
    tokenStorage.set(TOKEN_KEYS.refreshToken, tokens.refresh_token),
    tokens.user_id
      ? tokenStorage.set(TOKEN_KEYS.userId, tokens.user_id)
      : Promise.resolve(),
  ]);
}

export async function clearAuthTokens() {
  cachedAccessToken = null;
  cachedRefreshToken = null;
  await tokenStorage.clearAuth();
}

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  retry?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

const REQUEST_TIMEOUT_MS = 12_000;
const REFRESH_TIMEOUT_MS = 8_000;

const isFormData = (body: unknown): body is FormData =>
  typeof FormData !== 'undefined' && body instanceof FormData;

let refreshPromise: Promise<boolean> | null = null;

async function fetchWithTimeout(
  input: RequestInfo,
  init: RequestInit,
  timeoutMs: number,
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function refreshTokenOnce(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;

  try {
    const response = await fetchWithTimeout(joinUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    }, REFRESH_TIMEOUT_MS);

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
    signal: externalSignal,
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
  const controller = new AbortController();
  const abortRequest = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', abortRequest, { once: true });
  }
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(joinUrl(path), {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Máy chủ phản hồi quá lâu. Vui lòng thử lại.', 408, path);
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Không thể kết nối tới máy chủ',
      0,
      path,
    );
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortRequest);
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
  get: <T>(path: string, auth = true, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'GET', auth, signal }),
  post: <T>(path: string, body?: unknown, auth = true, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'POST', body, auth, signal }),
  put: <T>(path: string, body?: unknown, auth = true, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'PUT', body, auth, signal }),
  patch: <T>(path: string, body?: unknown, auth = true, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'PATCH', body, auth, signal }),
  delete: <T>(path: string, auth = true, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'DELETE', auth, signal }),
};
