import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { ApiError } from '@/shared/api/errors';
import {
  apiDataClient,
  buildRequestUrl,
  setAuthTokenProvider,
  setUnauthorizedHandler,
} from '@/shared/api/httpClient';

describe('shared API client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setAuthTokenProvider(undefined);
    setUnauthorizedHandler(undefined);
  });

  afterEach(() => {
    setAuthTokenProvider(undefined);
    setUnauthorizedHandler(undefined);
    vi.unstubAllGlobals();
  });

  it('adds an optional bearer token, keeps cookie credentials, parses JSON and serializes query params', async () => {
    setAuthTokenProvider(() => 'session-token');
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: true, data: { id: 8 } })));

    const response = await apiDataClient.get<{ success: boolean; data: { id: number } }>(
      apiEndpoints.academic.registration.registrationWindows,
      { params: { page: 2, search: 'fall term', ignored: undefined, tag: ['A', 'B'] } },
    );

    const [url, options] = fetchMock.mock.calls[0];
    expect(new URL(String(url)).pathname).toBe('/api/v1/admin/academic/registration-windows');
    expect(new URL(String(url)).searchParams.get('search')).toBe('fall term');
    expect(new URL(String(url)).searchParams.getAll('tag')).toEqual(['A', 'B']);
    expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer session-token');
    expect(options?.credentials).toBe('include');
    expect(response.data.data.id).toBe(8);
  });

  it('supports blob responses used by document downloads', async () => {
    fetchMock.mockResolvedValue(new Response('document'));

    const response = await apiDataClient.get<Blob>('v1/student/me/documents/3', { responseType: 'blob' });

    expect(response.data).toBeInstanceOf(Blob);
    expect(response.data.size).toBe(8);
  });

  it.each([
    [400, 'Bad request', false],
    [401, 'Unauthenticated', false],
    [403, 'Forbidden', false],
    [404, 'Not found', false],
    [409, 'Version changed by another user', true],
    [500, 'Internal server error', false],
  ])('normalizes HTTP %i errors into ApiError', async (status, message, conflict) => {
    fetchMock.mockResolvedValue(new Response(
      JSON.stringify({ success: false, message, errors: [{ path: ['name'], message: 'Required' }] }),
      { status, headers: { 'Content-Type': 'application/json' } },
    ));

    const request = apiDataClient.get('v1/test');
    const error = await request.catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      name: 'ApiError',
      status,
      apiMessage: message,
      conflict,
    });
    expect((error as ApiError).fieldErrors).toEqual({ name: ['Required'] });
  });

  it('notifies the registered unauthorized handler once for concurrent 401 responses', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockImplementation(async () => new Response(
      JSON.stringify({ success: false, message: 'Unauthenticated' }),
      { status: 401 },
    ));

    const results = await Promise.allSettled([
      apiDataClient.get('v1/first'),
      apiDataClient.get('v1/second'),
    ]);

    expect(results.map((result) => result.status === 'rejected' ? result.reason.status : null)).toEqual([401, 401]);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ status: 401 }));
  });

  it('resets the 401 latch after a successful login response', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      return url.pathname.endsWith('/login')
        ? new Response(JSON.stringify({ success: true, data: {} }))
        : new Response(JSON.stringify({ success: false, message: 'Unauthenticated' }), { status: 401 });
    });

    await expect(apiDataClient.get('v1/first')).rejects.toMatchObject({ status: 401 });
    await apiDataClient.post('v1/admin/login', {});
    await expect(apiDataClient.get('v1/second')).rejects.toMatchObject({ status: 401 });

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('normalizes request timeouts', async () => {
    fetchMock.mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));

    await expect(apiDataClient.get('v1/slow', { timeoutMs: 1 })).rejects.toMatchObject({
      status: 0,
      code: 'TIMEOUT',
    });
  });

  it('builds endpoint paths and encoded query strings from the canonical registry', () => {
    expect(endpoints.admin.accessControlRolePermissions('Academic Dean')).toBe(
      'v1/admin/access-control/roles/Academic%20Dean/permissions',
    );
    const url = new URL(buildRequestUrl(apiEndpoints.hr.publicVacancy('faculty-lecturer'), {
      page: 3,
      search: 'data science',
      empty: '',
    }));
    expect(url.pathname).toBe('/api/v1/public/hr/recruitment/vacancies/faculty-lecturer');
    expect(url.searchParams.toString()).toBe('page=3&search=data+science');
    expect(apiEndpoints.examination.convocations.generateInvitations(22)).toBe(
      'v1/admin/convocations/22/invitations/generate',
    );
  });

  it('uses the legacy endpoint export as a compatibility alias', () => {
    expect(endpoints.admin.academicDashboard).toBe('v1/admin/academic/dashboard');
  });
});
