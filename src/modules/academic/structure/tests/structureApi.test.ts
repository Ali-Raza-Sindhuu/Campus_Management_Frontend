import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createCourseOutcome,
  createProgramLearningOutcome,
  createPrerequisiteRelationship,
  listDegreeLevels,
  replaceCourseMappings,
  updateProgramLearningOutcome,
} from '../api/structureApi';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

describe('academic structure API', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('uses the paginated degree-level endpoint and backend query names', async () => {
    fetchMock.mockResolvedValue(json({
      success: true,
      data: [{ id: 2, code: 'MS', name: 'Masters', rank: 2 }],
      meta: { page: 2, pageSize: 10, total: 11 },
    }));

    await expect(listDegreeLevels({ page: 2, pageSize: 10, q: 'master', status: 'active' })).resolves.toEqual({
      items: [{ id: 2, code: 'MS', name: 'Masters', rank: 2 }],
      page: 2,
      pageSize: 10,
      total: 11,
    });
    const [input] = fetchMock.mock.calls[0];
    const url = new URL(String(input));
    expect(url.pathname).toBe('/api/v1/admin/academic/degree-levels');
    expect(url.searchParams.get('q')).toBe('master');
    expect(url.searchParams.get('status')).toBe('active');
  });

  it('posts course outcomes with the backend DTO fields', async () => {
    fetchMock.mockResolvedValue(json({
      success: true,
      data: { id: 3, courseId: 8, code: 'CLO-1', description: 'Analyze systems', position: 1 },
    }, 201));

    await createCourseOutcome(8, { code: 'CLO-1', description: 'Analyze systems', position: 1 });

    const [input, init] = fetchMock.mock.calls[0];
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/academic/courses/8/outcomes');
    expect(JSON.parse(String(init?.body))).toEqual({ code: 'CLO-1', description: 'Analyze systems', position: 1 });
  });

  it('saves a mapping matrix as one bulk PUT request', async () => {
    fetchMock.mockResolvedValue(json({ success: true, data: { courseId: 8, mappingCount: 1 } }));

    await replaceCourseMappings(8, [{ cloId: 3, ploId: 5, level: 2 }]);

    const [input, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('PUT');
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/academic/courses/8/clo-plo-mappings');
    expect(JSON.parse(String(init?.body))).toEqual({ mappings: [{ cloId: 3, ploId: 5, level: 2 }] });
  });

  it('sends expectedVersion on PLO updates and surfaces cycle conflicts', async () => {
    fetchMock.mockResolvedValueOnce(json({
      success: true,
      data: { id: 5, programId: 4, code: 'PLO-1', title: 'Analyze', description: null, status: 'ACTIVE', version: 3 },
    }));
    await updateProgramLearningOutcome(4, 5, { title: 'Analyze systems', expectedVersion: 3 });
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(init?.body))).toEqual({ title: 'Analyze systems', expectedVersion: 3 });

    fetchMock.mockResolvedValueOnce(json({ success: false, message: 'Prerequisite cycle detected: CS101 -> CS201 -> CS101', errors: [] }, 409));
    await expect(createPrerequisiteRelationship({
      courseId: 1,
      requiredCourseId: 2,
      type: 'prerequisite',
    })).rejects.toThrow('Prerequisite cycle detected: CS101 -> CS201 -> CS101');
  });

  it('preserves backend 403 and validation responses for degree-level and CLO mutations', async () => {
    fetchMock.mockResolvedValueOnce(json({ success: false, message: 'Forbidden', errors: [] }, 403));
    await expect(listDegreeLevels({ page: 1, pageSize: 20 })).rejects.toMatchObject({ status: 403 });

    fetchMock.mockResolvedValueOnce(json({
      success: false,
      message: 'Invalid learning outcome',
      errors: [{ path: ['description'], message: 'String must contain at least 2 character(s)' }],
    }, 422));
    await expect(createCourseOutcome(8, { code: 'C1', description: '' })).rejects.toMatchObject({ status: 422 });
  });

  it('sends anti-requisite relation type using the backend contract', async () => {
    fetchMock.mockResolvedValue(json({
      success: true,
      data: { id: 12, courseId: 8, requiredCourseId: 9, type: 'antirequisite', isActive: true, inconsistentCurricula: [] },
    }, 201));

    await createPrerequisiteRelationship({ courseId: 8, requiredCourseId: 9, type: 'antirequisite' });

    const [input, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/academic/prerequisites');
    expect(JSON.parse(String(init?.body))).toEqual({
      courseId: 8,
      requiredCourseId: 9,
      type: 'antirequisite',
    });
  });

  it('creates program learning outcomes using the backend PLO payload', async () => {
    fetchMock.mockResolvedValue(json({
      success: true,
      data: { id: 17, programId: 4, code: 'PLO-1', title: 'Apply knowledge', description: null, status: 'ACTIVE', version: 0 },
    }, 201));

    await createProgramLearningOutcome(4, { code: 'PLO-1', title: 'Apply knowledge', description: null });

    const [input, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(new URL(String(input)).pathname).toBe('/api/v1/admin/academic/programs/4/plos');
    expect(JSON.parse(String(init?.body))).toEqual({ code: 'PLO-1', title: 'Apply knowledge', description: null });
  });
});
