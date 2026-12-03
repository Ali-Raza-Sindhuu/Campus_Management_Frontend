import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cloneCurriculumVersion, updateCurriculumVersion, validateCurriculumVersion } from '../api/curriculumApi';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

describe('curriculum API', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('updates a version with expectedVersion', async () => {
    fetchMock.mockResolvedValue(json({ success: true, data: { id: 9, version: 8 } }));

    await updateCurriculumVersion(9, { name: 'Updated version', expectedVersion: 8 });

    const [input, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('PATCH');
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/curriculum-versions/9');
    expect(JSON.parse(String(init?.body))).toEqual({ name: 'Updated version', expectedVersion: 8 });
  });

  it('validates through the backend POST action and returns grouped findings', async () => {
    const result = {
      valid: false,
      errors: [{ code: 'SEMESTER_CREDITS', message: 'Credits are outside the configured range.' }],
      warnings: [{ code: 'HEC_LOAD', message: 'Review the HEC load.' }],
      totalCredits: 24,
      semesterCredits: [{ semesterNumber: 1, credits: 24 }],
    };
    fetchMock.mockResolvedValue(json({ success: true, data: result }));

    await expect(validateCurriculumVersion(9)).resolves.toEqual(result);

    const [input, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/curriculum-versions/9/validate');
    expect(JSON.parse(String(init?.body))).toEqual({});
  });

  it('surfaces optimistic-version conflicts instead of retrying against stale data', async () => {
    fetchMock.mockResolvedValue(json({
      success: false,
      message: 'Curriculum version was changed by another user; reload before saving',
      errors: [],
    }, 409));

    await expect(updateCurriculumVersion(9, { name: 'Stale update', expectedVersion: 7 }))
      .rejects.toMatchObject({ status: 409 });
  });

  it('posts the clone request body and reports duplicate-version conflicts', async () => {
    fetchMock.mockResolvedValueOnce(json({
      success: true,
      data: { id: 11, curriculumId: 3, versionNumber: 2, name: 'Copy', status: 'DRAFT' },
    }));
    await cloneCurriculumVersion(9, { versionNumber: 2, name: 'Copy' });

    const [input, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/curriculum-versions/9/clone');
    expect(JSON.parse(String(init?.body))).toEqual({ versionNumber: 2, name: 'Copy' });

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      success: false,
      message: 'Curriculum version number already exists',
      errors: [],
    }), { status: 409, headers: { 'Content-Type': 'application/json' } }));
    await expect(cloneCurriculumVersion(9, { versionNumber: 2 })).rejects.toMatchObject({ status: 409 });
  });
});
