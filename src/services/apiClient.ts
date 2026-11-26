export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL
  || 'http://localhost:8000/api'
).replace(/\/+$/, '');

export interface ApiRequestConfig {
  params?: unknown;
  headers?: HeadersInit;
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void;
}

export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly errors: unknown[] = [], public readonly apiMessage: string = message) { super(message); this.name = 'ApiError'; }
}

function requestUrl(path: string, params?: unknown): string {
  const url = new URL(
    /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}/${path.replace(/^\/+/, '')}`,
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

function parseResponse<T>(status: number, responseText: string): { data: T } {
  let payload: unknown = null;
  if (responseText.trim()) {
    try {
      payload = JSON.parse(responseText) as unknown;
    } catch {
      throw new Error(`The API returned an invalid response (HTTP ${status}).`);
    }
  }

  if (status < 200 || status >= 300) {
    const response = payload && typeof payload === 'object'
      ? payload as { message?: unknown; error?: unknown }
      : undefined;
    const message = typeof response?.message === 'string'
      ? response.message
      : typeof response?.error === 'string'
        ? response.error
        : `API request failed (HTTP ${status}).`;
    const errors = response && Array.isArray((response as { errors?: unknown }).errors) ? (response as { errors: unknown[] }).errors : [];
    const isConcurrencyConflict = status === 409 && (/(changed|version|stale|concurrency)/i.test(message) || !message);
    const normalized = isConcurrencyConflict ? 'This record was changed by someone else. Reload and try again.' : message;
    throw new ApiError(status, normalized, errors, message);
  }

  return { data: payload as T };
}

function xhrRequest<T>(
  url: string,
  method: string,
  headers: Headers,
  body: FormData,
  onUploadProgress: NonNullable<ApiRequestConfig['onUploadProgress']>,
): Promise<{ data: T }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, url);
    request.withCredentials = true;
    headers.forEach((value, key) => request.setRequestHeader(key, value));
    request.upload.addEventListener('progress', (event) => {
      onUploadProgress({ loaded: event.loaded, total: event.lengthComputable ? event.total : undefined });
    });
    request.addEventListener('load', () => {
      try {
        resolve(parseResponse<T>(request.status, request.responseText));
      } catch (error) {
        reject(error);
      }
    });
    request.addEventListener('error', () => reject(new Error('Unable to connect to the campus API.')));
    request.addEventListener('abort', () => reject(new Error('The API request was aborted.')));
    request.send(body);
  });
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  config: ApiRequestConfig = {},
): Promise<{ data: T }> {
  const url = requestUrl(path, config.params);
  const headers = new Headers(config.headers);
  headers.set('Accept', 'application/json');
  let requestBody: BodyInit | null = null;

  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    requestBody = typeof body === 'string' ? body : JSON.stringify(body);
  }

  if (config.onUploadProgress && requestBody instanceof FormData) {
    return xhrRequest<T>(url, method, headers, requestBody, config.onUploadProgress);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'include',
      headers,
      body: requestBody,
    });
  } catch {
    throw new Error('Unable to connect to the campus API. Check the backend service and API URL.');
  }

  return parseResponse<T>(response.status, await response.text());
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
