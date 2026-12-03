export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly fieldErrors: FieldErrors;
  readonly conflict: boolean;
  readonly errors: unknown[];

  constructor(
    public readonly status: number,
    message: string,
    errors: unknown[] = [],
    public readonly apiMessage: string = message,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.errors = errors;
    this.fieldErrors = normalizeFieldErrors(errors);
    this.conflict = status === 409
      && (/(version|stale|concurren|changed by another|expected version)/i.test(apiMessage)
        || /VERSION|STALE|CONFLICT/i.test(code ?? ''));
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeFieldErrors(value: unknown[]): FieldErrors {
  const result: FieldErrors = {};
  const append = (key: string, message: string) => {
    (result[key] ??= []).push(message);
  };

  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const rawPath = entry.path ?? entry.field ?? entry.name;
    const key = Array.isArray(rawPath)
      ? rawPath.map(String).join('.')
      : typeof rawPath === 'string' ? rawPath : '';
    const message = typeof entry.message === 'string'
      ? entry.message
      : typeof entry.msg === 'string' ? entry.msg : '';
    if (key && message) append(key, message);
  }
  return result;
}

export function createApiError(status: number, payload: unknown): ApiError {
  const body = isRecord(payload) ? payload : undefined;
  const apiMessage = typeof body?.message === 'string'
    ? body.message
    : typeof body?.error === 'string'
      ? body.error
      : `API request failed (HTTP ${status}).`;
  const rawErrors = body?.errors;
  const errors = Array.isArray(rawErrors)
    ? rawErrors
    : isRecord(rawErrors)
      ? Object.entries(rawErrors).flatMap(([field, messages]) => {
        const values = Array.isArray(messages) ? messages : [messages];
        return values.filter((message): message is string => typeof message === 'string')
          .map((message) => ({ field, message }));
      })
      : [];
  const code = typeof body?.code === 'string' ? body.code : undefined;
  const normalizedMessage = status === 409
    && (/(version|stale|concurren|changed by another|expected version)/i.test(apiMessage)
      || /VERSION|STALE|CONFLICT/i.test(code ?? ''))
    ? 'This record was changed by someone else. Reload and try again.'
    : apiMessage;
  return new ApiError(status, normalizedMessage, errors, apiMessage, code);
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === 'string' && error.trim()) return error;
  if (isRecord(error) && typeof error.message === 'string' && error.message.trim()) return error.message;
  return fallback;
}

export function isUnauthorizedError(error: unknown): boolean {
  if (!isRecord(error)) return false;
  const response = isRecord(error.response) ? error.response : undefined;
  return error.status === 401
    || error.statusCode === 401
    || response?.status === 401;
}

export function isVersionConflict(error: unknown): error is ApiError {
  return error instanceof ApiError && error.conflict;
}
