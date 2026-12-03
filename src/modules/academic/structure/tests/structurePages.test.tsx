import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DegreeLevelsPage } from '../pages/DegreeLevelsPage';
import { OutcomesPage } from '../pages/OutcomesPage';
import { PrerequisitesPage } from '../../curriculum/pages/PrerequisitesPage';

vi.mock('@/admin/access/adminAccess', () => ({ canAccessAdminPath: () => true }));

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});
const courseOptions = [
  { id: 11, label: 'CS101 - Foundations', creditHours: 3, department: 'CS', level: 'Undergraduate' },
  { id: 12, label: 'CS201 - Systems', creditHours: 3, department: 'CS', level: 'Undergraduate' },
];

function renderPage(element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter>{element}</MemoryRouter></QueryClientProvider>);
}

describe('academic structure screens', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('creates a degree level only after inline rule validation and posts the full payload', async () => {
    let created: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/degree-levels') && init?.method === 'POST') {
        created = JSON.parse(String(init.body)) as Record<string, unknown>;
        return json({ success: true, data: { id: 1, ...created } }, 201);
      }
      if (url.pathname.endsWith('/admin/academic/degree-levels')) {
        return json({ success: true, data: created ? [{ id: 1, ...created }] : [], meta: { page: 1, pageSize: 20, total: created ? 1 : 0 } });
      }
      return json({ success: false, message: 'Unexpected request' }, 404);
    });

    renderPage(<DegreeLevelsPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Add degree level' }));
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'MSC' } });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Master of Science' } });
    fireEvent.change(screen.getByLabelText('Rank'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Default duration (semesters)'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Maximum duration (semesters)'), { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save degree level' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Maximum duration must be at least the default duration.');
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);

    fireEvent.change(screen.getByLabelText('Maximum duration (semesters)'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Minimum graduation CGPA'), { target: { value: '2.75' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save degree level' }));
    await waitFor(() => expect(created).toMatchObject({
      code: 'MSC',
      name: 'Master of Science',
      rank: 2,
      defaultDurationSemesters: 8,
      maxDurationSemesters: 10,
      minGraduationCgpa: 2.75,
    }));
    expect(await screen.findByText('Master of Science')).toBeTruthy();
  });

  it('rolls back a failed bulk mapping save to the last server state', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/programs')) {
        return json({ success: true, data: [{ id: 5, code: 'BSCS', name: 'Computer Science' }] });
      }
      if (url.pathname.endsWith('/admin/academic/courses/lookup')) return json({ success: true, data: courseOptions });
      if (url.pathname.endsWith('/admin/academic/courses/11/outcomes')) {
        return json({ success: true, data: [{ id: 21, courseId: 11, code: 'CLO-1', description: 'Analyze systems', position: 1 }] });
      }
      if (url.pathname.endsWith('/admin/academic/programs/5/plos')) {
        return json({ success: true, data: [{ id: 31, programId: 5, code: 'PLO-1', title: 'Apply knowledge', description: null, status: 'ACTIVE', version: 0 }] });
      }
      if (url.pathname.endsWith('/admin/academic/courses/11/clo-plo-mappings') && init?.method === 'PUT') {
        return json({ success: false, message: 'Mapping conflict', errors: [] }, 409);
      }
      if (url.pathname.endsWith('/admin/academic/courses/11/clo-plo-mappings')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/academic/programs/5/clo-plo-coverage')) return json({
        success: true,
        data: { programId: 5, plos: [], unmappedPlos: [{ id: 31, code: 'PLO-1', title: 'Apply knowledge' }], courses: [], unmappedCourses: [] },
      });
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderPage(<OutcomesPage />);
    await screen.findByRole('option', { name: 'BSCS · Computer Science' });
    fireEvent.change(await screen.findByLabelText('Program'), { target: { value: '5' } });
    await screen.findByRole('option', { name: 'CS101 - Foundations' });
    fireEvent.change(screen.getByLabelText('Course'), { target: { value: '11' } });
    const cell = await screen.findByRole('button', { name: 'CLO-1 to PLO-1, level unmapped' });
    fireEvent.click(cell);
    expect(screen.getByRole('button', { name: 'CLO-1 to PLO-1, level 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save mappings' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Mapping conflict');
    expect(await screen.findByRole('button', { name: 'CLO-1 to PLO-1, level unmapped' })).toBeTruthy();
    const mappingRequest = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(mappingRequest).toBeDefined();
    expect(JSON.parse(String(mappingRequest?.[1]?.body))).toEqual({ mappings: [{ cloId: 21, ploId: 31, level: 1 }] });
  });

  it('renders the backend dependency chain and surfaces named cycle conflicts', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/courses/lookup')) return json({ success: true, data: courseOptions });
      if (url.pathname.endsWith('/admin/academic/prerequisites') && init?.method === 'POST') {
        return json({ success: false, message: 'Prerequisite cycle detected: CS101 -> CS201 -> CS101', errors: [] }, 409);
      }
      if (url.pathname.endsWith('/admin/academic/prerequisites')) return json({ success: true, data: [], meta: { page: 1, pageSize: 100, total: 0 } });
      if (url.pathname.endsWith('/admin/academic/courses/11/prerequisites')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/academic/courses/11/dependents')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/academic/courses/11/prerequisite-chain')) return json({
        success: true,
        data: { tree: { courseId: 11, code: 'CS101', title: 'Foundations', prerequisites: [{ courseId: 12, code: 'CS201', title: 'Systems', prerequisites: [] }] }, flatList: [{ courseId: 12, depth: 1 }] },
      });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<PrerequisitesPage />);
    expect(await screen.findAllByRole('option', { name: 'CS101 - Foundations' })).toHaveLength(4);
    expect(await screen.findAllByRole('option', { name: 'CS201 - Systems' })).toHaveLength(4);
    fireEvent.change(await screen.findByLabelText('Dependency preview course'), { target: { value: '11' } });
    expect(await screen.findByText('CS201')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Course'), { target: { value: '11' } });
    fireEvent.change(screen.getByLabelText('Related course'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add relationship' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Prerequisite cycle detected: CS101 -> CS201 -> CS101');
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(post).toBeDefined();
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({ courseId: 11, requiredCourseId: 12, type: 'prerequisite' });
  });

  it('shows an explicit empty state when the API returns no prerequisite chain', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/courses/lookup')) return json({ success: true, data: courseOptions });
      if (url.pathname.endsWith('/admin/academic/prerequisites')) return json({ success: true, data: [], meta: { page: 1, pageSize: 100, total: 0 } });
      if (url.pathname.endsWith('/admin/academic/courses/11/prerequisites')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/academic/courses/11/dependents')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/academic/courses/11/prerequisite-chain')) return json({
        success: true,
        data: { tree: { courseId: 11, code: 'CS101', title: 'Foundations', prerequisites: [] }, flatList: [] },
      });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<PrerequisitesPage />);
    await screen.findAllByRole('option', { name: 'CS101 - Foundations' });
    fireEvent.change(screen.getByLabelText('Dependency preview course'), { target: { value: '11' } });

    expect(await screen.findByText('No prerequisite chain for this course.')).toBeTruthy();
  });
});
