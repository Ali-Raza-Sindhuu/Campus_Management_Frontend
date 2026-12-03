import { createApiError, ApiError } from './errors';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL
  || 'http://localhost:8000/api'
).replace(/\/+$/, '');

export type ApiResponseType = 'json' | 'blob' | 'text';

export interface ApiRequestConfig {
  params?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
  responseType?: ApiResponseType;
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void;
}

export type ApiResponse<T> = { data: T };
export type AuthTokenProvider = () => string | null | undefined | Promise<string | null | undefined>;
export type UnauthorizedHandler = (error: ApiError) => void;

const DEFAULT_TIMEOUT_MS = 30_000;
let authTokenProvider: AuthTokenProvider | undefined;
let unauthorizedHandler: UnauthorizedHandler | undefined;
let unauthorizedHandled = false;

export function setAuthTokenProvider(provider?: AuthTokenProvider): void {
  authTokenProvider = provider;
}

export function setUnauthorizedHandler(handler?: UnauthorizedHandler): void {
  unauthorizedHandler = handler;
  unauthorizedHandled = false;
}

function resetUnauthorizedStateAfterAuthentication(successful: boolean, url: string): void {
  const path = new URL(url).pathname.replace(/\/+$/, '');
  if (successful && (/\/login$/i.test(path) || /\/(?:admin|student|teacher|admission)\/me$/i.test(path))) {
    unauthorizedHandled = false;
  }
}

export function buildRequestUrl(path: string, params?: unknown, baseUrl = API_BASE_URL): string {
  const url = new URL(
    /^https?:\/\//i.test(path) ? path : `${baseUrl}/${path.replace(/^\/+/, '')}`,
  );
  if (params && typeof params === 'object') {
    const entries = params instanceof URLSearchParams
      ? Array.from(params.entries())
      : Object.entries(params as Record<string, unknown>);
    for (const [key, value] of entries) {
      if (value === undefined || value === null || value === '') continue;
      if (Array.isArray(value)) {
        value.forEach((item) => url.searchParams.append(key, String(item)));
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function responseError(status: number, payload: unknown): ApiError {
  return createApiError(status, payload);
}

function parseTextPayload(status: number, text: string): unknown {
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    if (status >= 200 && status < 300) {
      throw new ApiError(status, `The API returned an invalid response (HTTP ${status}).`, [], '', 'INVALID_RESPONSE');
    }
    return { message: text };
  }
}

async function parseResponse<T>(response: Response, responseType: ApiResponseType = 'json'): Promise<ApiResponse<T>> {
  if (!response.ok) {
    const text = await response.text();
    throw responseError(response.status, parseTextPayload(response.status, text));
  }

  let data: unknown;
  if (response.status === 204) {
    data = null;
  } else if (responseType === 'blob') {
    data = await response.blob();
  } else if (responseType === 'text') {
    data = await response.text();
  } else {
    data = parseTextPayload(response.status, await response.text());
  }

  return { data: data as T };
}

function notifyUnauthorized(error: ApiError): void {
  if (!unauthorizedHandler || unauthorizedHandled) return;
  unauthorizedHandled = true;
  unauthorizedHandler(error);
}

function xhrRequest<T>(
  url: string,
  method: string,
  headers: Headers,
  body: FormData,
  onUploadProgress: NonNullable<ApiRequestConfig['onUploadProgress']>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<ApiResponse<T>> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, url);
    request.withCredentials = true;
    request.timeout = timeoutMs;
    headers.forEach((value, key) => request.setRequestHeader(key, value));
    request.upload.addEventListener('progress', (event) => {
      onUploadProgress({ loaded: event.loaded, total: event.lengthComputable ? event.total : undefined });
    });
    request.addEventListener('load', () => {
      try {
        const payload = parseTextPayload(request.status, request.responseText);
        if (request.status < 200 || request.status >= 300) {
          const error = responseError(request.status, payload);
          if (error.status === 401) {
            try {
              notifyUnauthorized(error);
            } catch (handlerError) {
              console.error('The unauthorized handler failed.', handlerError);
            }
          }
          throw error;
        }
        resetUnauthorizedStateAfterAuthentication(true, url);
        resolve({ data: payload as T });
      } catch (error) {
        reject(error);
      }
    });
    request.addEventListener('error', () => reject(new ApiError(0, 'Unable to connect to the campus API. Check the backend service and API URL.', [], '', 'NETWORK_ERROR')));
    request.addEventListener('timeout', () => reject(new ApiError(0, 'The API request timed out.', [], '', 'TIMEOUT')));
    request.addEventListener('abort', () => reject(new ApiError(0, 'The API request was aborted.', [], '', 'ABORTED')));
    if (signal) {
      if (signal.aborted) {
        request.abort();
        return;
      }
      signal.addEventListener('abort', () => request.abort(), { once: true });
    }
    request.send(body);
  });
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  config: ApiRequestConfig = {},
): Promise<ApiResponse<T>> {
  const url = buildRequestUrl(path, config.params);
  const headers = new Headers(config.headers);
  headers.set('Accept', config.responseType === 'text' ? 'text/plain, application/json' : 'application/json');
  const token = await authTokenProvider?.();
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);

  let requestBody: BodyInit | null = null;
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    requestBody = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (config.onUploadProgress && requestBody instanceof FormData) {
    return xhrRequest<T>(url, method, headers, requestBody, config.onUploadProgress, timeoutMs, config.signal);
  }

  const controller = new AbortController();
  let timedOut = false;
  const abortFromCaller = () => controller.abort();
  if (config.signal) {
    if (config.signal.aborted) controller.abort();
    else config.signal.addEventListener('abort', abortFromCaller, { once: true });
  }
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      credentials: 'include',
      headers,
      body: requestBody,
      signal: controller.signal,
    });
    resetUnauthorizedStateAfterAuthentication(response.ok, url);
    try {
      return await parseResponse<T>(response, config.responseType);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        try {
          notifyUnauthorized(error);
        } catch (handlerError) {
          console.error('The unauthorized handler failed.', handlerError);
        }
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (timedOut) throw new ApiError(0, 'The API request timed out.', [], '', 'TIMEOUT');
    if (config.signal?.aborted) throw new ApiError(0, 'The API request was aborted.', [], '', 'ABORTED');
    throw new ApiError(0, 'Unable to connect to the campus API. Check the backend service and API URL.', [], '', 'NETWORK_ERROR');
  } finally {
    clearTimeout(timeoutId);
    config.signal?.removeEventListener('abort', abortFromCaller);
  }
}

export const apiDataClient = {
  defaults: { baseURL: API_BASE_URL },
  get<T = unknown>(path: string, config?: ApiRequestConfig) {
    return request<T>('GET', path, undefined, config);
  },
  post<T = unknown>(path: string, body?: unknown, config?: ApiRequestConfig) {
    return request<T>('POST', path, body, config);
  },
  put<T = unknown>(path: string, body?: unknown, config?: ApiRequestConfig) {
    return request<T>('PUT', path, body, config);
  },
  patch<T = unknown>(path: string, body?: unknown, config?: ApiRequestConfig) {
    return request<T>('PATCH', path, body, config);
  },
  delete<T = unknown>(path: string, config?: ApiRequestConfig) {
    return request<T>('DELETE', path, undefined, config);
  },
};
