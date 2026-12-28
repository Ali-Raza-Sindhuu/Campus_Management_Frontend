/** The only network transport in the app — docs/11 §2.1 rule 2. */
/**
 * Absolute (`https://api.example.edu.pk/api/v1`, frontend and API on different hosts) or relative (`/api/v1`, one cPanel
 * domain where Node also serves the built frontend — backend docs/05). Relative values resolve against the page origin.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/+$/, '');
const pageOrigin = () => (typeof window === 'undefined' ? 'http://localhost' : window.location.origin);

const ACRONYMS = { bps: 'BPS', cnic: 'CNIC', url: 'URL', isbn: 'ISBN', cgpa: 'CGPA', ip: 'IP' };
/** "bpsGrade" → "BPS grade", "seats.0.programId" → "Program": a person reads this, not the API's field name. */
export function fieldLabel(path) {
  const key = String(path ?? '').split('.').filter((part) => part && !/^\d+$/.test(part)).pop();
  if (!key) return '';
  const words = key.replace(/Ids?$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase().split(' ').map((word) => ACRONYMS[word] ?? word).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export class ApiError extends Error {
  constructor({ status, code, message, errors = [], requestId }) {
    // A field-level 422 carries the useful text in errors[]; the envelope message is generic,
    // so surface the first field message to anything that only shows error.message.
    const label = fieldLabel(errors[0]?.path);
    super(code === 'VALIDATION_FAILED' && errors[0]?.message ? `${label && `${label}: `}${errors[0].message}` : message);
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.requestId = requestId;
  }
}

function buildUrl(path, params) {
  const url = new URL(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, pageOrigin());
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) return;
    url.searchParams.set(key, String(value));
  });
  return url.toString();
}

/**
 * Performs a request and unwraps the `{ success, data, meta }` envelope.
 * @returns {Promise<{ data: any, meta?: object, message?: string }>}
 */
export async function request(path, { method = 'GET', params, body, signal, headers: extraHeaders = {} } = {}) {
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      signal,
      credentials: 'include',
      headers: { ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}), Accept: 'application/json', ...extraHeaders },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'We could not reach the server. Check your connection and try again.' });
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new ApiError({
      status: response.status,
      code: payload?.code ?? 'INTERNAL_ERROR',
      message: payload?.message ?? 'Something went wrong. Please try again.',
      errors: payload?.errors ?? [],
      requestId: payload?.requestId,
    });
  }
  return { data: payload.data, meta: payload.meta, message: payload.message };
}

// Keep legacy query functions compatible while all new code uses the unwrapped value directly.
const withLegacyDataProperty = (value) => {
  if (value && typeof value === 'object' && !Object.prototype.hasOwnProperty.call(value, 'data')) {
    Object.defineProperty(value, 'data', { value, enumerable: false, configurable: true });
  }
  return value;
};
export const get = async (path, params, signal) => withLegacyDataProperty((await request(path, { params, signal })).data);
export const getPage = async (path, params, signal) => {
  const { data, meta } = await request(path, { params, signal });
  return { items: data, meta };
};
export const post = (path, body) => request(path, { method: 'POST', body });
export const patch = (path, body) => request(path, { method: 'PATCH', body });
export const del = (path) => request(path, { method: 'DELETE' });
