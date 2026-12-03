import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CurriculumWorkspacePage } from '../pages/CurriculumWorkspacePage';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

const version = (id: number, versionNumber: number, name: string, status = 'DRAFT') => ({
  id,
  curriculumId: 7,
  versionNumber,
  name,
  status,
  effectiveFrom: '2026-01-01',
  effectiveUntil: null,
  version: 4,
  description: null,
  changeSummary: null,
  semesters: [{
    id: 20,
    semesterNumber: 1,
    name: 'Semester 1',
    minimumCredits: 12,
    maximumCredits: 18,
    recommendedCredits: 15,
    typicalSeason: 'FALL',
    courses: [{
      id: 30,
      courseId: 40,
      classification: 'CORE',
      isMandatory: true,
      creditsOverride: null,
      displayOrder: 1,
      electiveGroupId: null,
      course: { id: 40, code: 'CS101', name: 'Foundations', creditHours: 3 },
    }],
    electiveGroups: [{
      id: 50,
      code: 'ELEC',
      name: 'Elective group',
      description: null,
      minimumCourses: 1,
      maximumCourses: 3,
      requiredCredits: 3,
      courses: [],
    }],
  }],
});

function renderWorkspace(entry: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[entry]}><CurriculumWorkspacePage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('curriculum workspace', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('validates with rule grouping and confirms a clone before navigating to the new draft', async () => {
    const clone = version(10, 2, 'Draft copy');
    let cloned = false;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({
        success: true,
        data: cloned
          ? [{ id: 10, curriculumId: 7, versionNumber: 2, name: 'Draft copy', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 0 }, { id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }]
          : [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }],
      });
      if (url.pathname.endsWith('/admin/curriculum-versions/9/validate')) return json({
        success: true,
        data: {
          valid: false,
          errors: [{ code: 'SEMESTER_CREDITS', message: 'Semester credits are outside the configured range.', semesterNumber: 1 }],
          warnings: [{ code: 'HEC_LOAD', message: 'Review the HEC course load.' }],
          totalCredits: 3,
          semesterCredits: [{ semesterNumber: 1, credits: 3 }],
        },
      });
      if (url.pathname.endsWith('/admin/curriculum-versions/9/clone') && init?.method === 'POST') {
        cloned = true;
        return json({ success: true, data: clone }, 201);
      }
      if (url.pathname.endsWith('/admin/curriculum-versions/10')) return json({ success: true, data: clone });
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) return json({ success: true, data: version(9, 1, 'Original draft') });
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');
    expect(await screen.findByText('Original draft')).toBeTruthy();
    expect((screen.getByLabelText('Elective group required credits') as HTMLInputElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Validate' }));
    expect(await screen.findByText('SEMESTER_CREDITS')).toBeTruthy();
    expect(screen.getByText('HEC_LOAD')).toBeTruthy();
    expect(screen.queryByText(/semester, course-allocation, and elective-group mutations do not accept or enforce expectedVersion/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clone to new version' }));
    fireEvent.change(screen.getByLabelText('Draft name'), { target: { value: 'Draft copy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create draft and open it' }));
    expect(await screen.findByText('Draft copy')).toBeTruthy();
    const cloneRequest = fetchMock.mock.calls.find(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/admin/curriculum-versions/9/clone') && init?.method === 'POST'
    ));
    expect(cloneRequest).toBeDefined();
    expect(JSON.parse(String(cloneRequest?.[1]?.body))).toMatchObject({
      versionNumber: 2,
      name: 'Draft copy',
      changeSummary: 'Cloned from version 1',
    });
  });

  it('updates course classification on a draft using only the accepted field', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({ success: true, data: [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }] });
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) return json({ success: true, data: version(9, 1, 'Original draft') });
      if (url.pathname.endsWith('/admin/curriculum-courses/30') && init?.method === 'PATCH') {
        return json({ success: true, data: { id: 30, courseId: 40, classification: 'GENERAL_EDUCATION' } });
      }
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');
    fireEvent.change(await screen.findByLabelText('Classification for CS101'), { target: { value: 'GENERAL_EDUCATION' } });

    await waitFor(() => {
      const update = fetchMock.mock.calls.find(([input, init]) => (
        new URL(String(input)).pathname.endsWith('/admin/curriculum-courses/30') && init?.method === 'PATCH'
      ));
      expect(update).toBeDefined();
      expect(JSON.parse(String(update?.[1]?.body))).toEqual({ classification: 'GENERAL_EDUCATION' });
    });
  });

  it('updates elective-group required credits on a draft using only the accepted field', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({ success: true, data: [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }] });
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) return json({ success: true, data: version(9, 1, 'Original draft') });
      if (url.pathname.endsWith('/admin/curriculum-elective-groups/50') && init?.method === 'PATCH') {
        return json({ success: true, data: { id: 50, requiredCredits: 6 } });
      }
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');
    fireEvent.change(await screen.findByLabelText('Elective group required credits'), { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Elective group required credits' }));

    await waitFor(() => {
      const update = fetchMock.mock.calls.find(([input, init]) => (
        new URL(String(input)).pathname.endsWith('/admin/curriculum-elective-groups/50') && init?.method === 'PATCH'
      ));
      expect(update).toBeDefined();
      expect(JSON.parse(String(update?.[1]?.body))).toEqual({ requiredCredits: 6 });
    });
  });

  it('keeps course classification and elective credits read-only on an approved version', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({ success: true, data: [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Approved version', status: 'APPROVED', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }] });
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) return json({ success: true, data: version(9, 1, 'Approved version', 'APPROVED') });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');

    expect((await screen.findByLabelText('Classification for CS101') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByLabelText('Elective group required credits') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Save Elective group required credits' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('displays backend validation errors when a classification update fails', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({ success: true, data: [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }] });
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) return json({ success: true, data: version(9, 1, 'Original draft') });
      if (url.pathname.endsWith('/admin/curriculum-courses/30') && init?.method === 'PATCH') {
        return json({ success: false, message: 'Classification conflicts with the assigned elective group.' }, 422);
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');
    fireEvent.change(await screen.findByLabelText('Classification for CS101'), { target: { value: 'DOMAIN_ELECTIVE' } });

    expect((await screen.findByRole('alert')).textContent).toContain('Classification conflicts with the assigned elective group.');
  });

  it('displays child-mutation conflicts and reloads the curriculum version', async () => {
    let versionReads = 0;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({ success: true, data: [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }] });
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) {
        versionReads += 1;
        return json({ success: true, data: version(9, 1, 'Original draft') });
      }
      if (url.pathname.endsWith('/admin/curriculum-courses/30') && init?.method === 'PATCH') {
        return json({ success: false, message: 'Published or reviewed curriculum versions cannot be modified' }, 409);
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');
    fireEvent.change(await screen.findByLabelText('Classification for CS101'), { target: { value: 'MAJOR' } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Published or reviewed curriculum versions cannot be modified');
    expect(alert.textContent).toContain('Reloaded data is required before retrying.');
    await waitFor(() => expect(versionReads).toBeGreaterThan(1));
  });

  it('sends expectedVersion when saving version metadata', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/5/curricula')) return json({ success: true, data: [{ id: 7, programId: 5, code: 'CS', name: 'Computer Science', description: null, isActive: true }] });
      if (url.pathname.endsWith('/admin/curricula/7/versions')) return json({ success: true, data: [{ id: 9, curriculumId: 7, versionNumber: 1, name: 'Original draft', status: 'DRAFT', effectiveFrom: '2026-01-01', effectiveUntil: null, version: 4 }] });
      if (url.pathname.endsWith('/admin/curriculum-versions/9') && init?.method === 'PATCH') {
        return json({ success: true, data: version(9, 1, 'Updated draft') });
      }
      if (url.pathname.endsWith('/admin/curriculum-versions/9')) return json({ success: true, data: version(9, 1, 'Original draft') });
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderWorkspace('/admin/academic/curricula?programId=5&curriculumId=7&versionId=9');
    fireEvent.change(await screen.findByLabelText('Version name'), { target: { value: 'Updated draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save version (expectedVersion)' }));

    await waitFor(() => {
      const update = fetchMock.mock.calls.find(([input, init]) => (
        new URL(String(input)).pathname.endsWith('/admin/curriculum-versions/9') && init?.method === 'PATCH'
      ));
      expect(update).toBeDefined();
      expect(JSON.parse(String(update?.[1]?.body))).toMatchObject({
        name: 'Updated draft',
        expectedVersion: 4,
      });
    });
  });
});
