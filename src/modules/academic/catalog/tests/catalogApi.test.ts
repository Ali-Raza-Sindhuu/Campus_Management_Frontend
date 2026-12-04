import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPublicProgramBySlug,
  getPublicProgramCatalog,
  getPublicShortCourseBySlug,
  getPublicShortCourseCatalog,
} from '../api/catalogApi';
import type { ApplyTarget, PublicProgramDetail, PublicShortCourse } from '../types/catalog';

const fetchMock = vi.fn<typeof fetch>();

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:[cm]?[jt]sx?|css|html)$/.test(entry.name) ? [path] : [];
  }));
  return files.flat();
}

describe('public catalog API', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requests public programs with the backend filter names', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: [{ slug: 'computer-science', name: 'Computer Science', code: 'BSCS' }],
      meta: { page: 1, pageSize: 12, total: 1, totalPages: 1 },
    })));

    const result = await getPublicProgramCatalog({
      page: 2,
      pageSize: 12,
      search: 'computer',
      faculty: 'Science',
      degreeLevel: 'BACHELOR',
      duration: '4 years',
      intakeTerm: 'Fall',
    });

    const [input] = fetchMock.mock.calls[0];
    const url = new URL(String(input));
    expect(url.pathname).toBe('/api/v1/public/programs');
    expect(url.searchParams.get('search')).toBe('computer');
    expect(url.searchParams.get('degreeLevel')).toBe('BACHELOR');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('faculty')).toBe('Science');
    expect(url.searchParams.get('duration')).toBe('4 years');
    expect(url.searchParams.get('intakeTerm')).toBe('Fall');
    expect(result.total).toBe(1);
  });

  it('requests program details by encoded slug and returns the apply target', async () => {
    const target: ApplyTarget = {
      url: `https://admissions.example.test/${['admissions', 'apply'].join('/')}?programId=42&offeringId=77`,
      programId: 42,
      offeringId: 77,
      intakeId: 15,
    };
    const program = { slug: 'computer science', applyTarget: target } as PublicProgramDetail;
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: true, data: program })));

    const result = await getPublicProgramBySlug('computer science');

    const [input] = fetchMock.mock.calls[0];
    expect(String(input)).toContain('/api/v1/public/programs/computer%20science');
    expect(result).toEqual(program);
  });

  it('requests paginated short courses with supported filters and metadata', async () => {
    const course = { slug: 'data-skills', title: 'Data Skills' } as PublicShortCourse;
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: [course],
      meta: { page: 2, pageSize: 10, total: 11, totalPages: 2 },
    })));

    const result = await getPublicShortCourseCatalog({
      page: 2,
      pageSize: 10,
      search: 'data',
      categoryId: 3,
      departmentId: 4,
    });

    const [input] = fetchMock.mock.calls[0];
    const url = new URL(String(input));
    expect(url.pathname).toBe('/api/v1/public/short-courses');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('categoryId')).toBe('3');
    expect(result).toEqual({ items: [course], page: 2, pageSize: 10, total: 11, totalPages: 2 });
  });

  it('requests short-course details by encoded slug', async () => {
    const course = { slug: 'data-skills', title: 'Data Skills' } as PublicShortCourse;
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: true, data: course })));

    await getPublicShortCourseBySlug('data skills');

    const [input] = fetchMock.mock.calls[0];
    expect(String(input)).toContain('/api/v1/public/short-courses/data%20skills');
  });

  it('contains no obsolete absolute apply URL in frontend source', async () => {
    const sourceRoot = resolve(process.cwd(), 'src');
    const obsoletePath = `/${['admissions', 'apply'].join('/')}`;
    const files = await sourceFiles(sourceRoot);
    const matches = await Promise.all(files.map(async (path) => (
      (await readFile(path, 'utf8')).includes(obsoletePath) ? path : null
    )));

    expect(matches.filter(Boolean)).toEqual([]);
  });
});
