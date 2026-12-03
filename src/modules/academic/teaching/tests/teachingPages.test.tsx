import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AcademicDesignPage } from '@/admin/academic/AcademicDesignPage';
import { InstructorAssignmentPanel } from '../components/InstructorAssignmentPanel';
import { OfferingGenerationPanel } from '../components/OfferingGenerationPanel';
import { SectionRowActions } from '../components/SectionRowActions';
import { WeeklyTimetableGrid } from '../components/WeeklyTimetableGrid';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

function renderWithClient(element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

function renderDesignPage(resource: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/admin/academic/${resource}`]}><AcademicDesignPage resourceOverride={resource} /></MemoryRouter></QueryClientProvider>);
}

describe('teaching workflows', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('previews curriculum offerings before confirming with dryRun=false', async () => {
    const requestBodies: unknown[] = [];
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [{ id: 1, name: 'Spring term' }] });
      if (url.pathname.endsWith('/admin/programs')) return json({ success: true, data: [{ id: 2, name: 'Computer Science' }] });
      if (url.pathname.endsWith('/admin/programs/2/curricula')) return json({ success: true, data: [{ id: 3, name: '2025 curriculum', isActive: true }] });
      if (url.pathname.endsWith('/admin/academic/offerings/generate-from-curriculum') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as { dryRun: boolean };
        requestBodies.push(body);
        return json({ success: true, data: {
          termId: 1, curriculumId: 3, curriculumVersionId: 8, semesterNumber: 1, dryRun: body.dryRun,
          created: [{ id: null, courseId: 11, courseCode: 'CS1', courseTitle: 'Intro', status: 'draft' }],
          skipped: [{ id: 12, courseId: 12, courseCode: 'CS2', courseTitle: 'Already offered', status: 'draft', reason: 'already_exists' }],
          failed: [{ id: null, courseId: 13, courseCode: 'CS3', courseTitle: 'Inactive', status: 'draft', message: 'Course is inactive or archived' }],
        } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    const onGenerated = vi.fn();
    renderWithClient(<OfferingGenerationPanel onGenerated={onGenerated} />);
    await screen.findByRole('option', { name: 'Spring term' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Generation term' }), { target: { value: '1' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Generation program' }), { target: { value: '2' } });
    await screen.findByRole('option', { name: '2025 curriculum' });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Generation curriculum' }), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview generation' }));

    expect(await screen.findByText('Would create (1)')).toBeTruthy();
    expect(screen.getByText('Already exists (1)')).toBeTruthy();
    expect(screen.getByText('Failed (1)')).toBeTruthy();
    expect(requestBodies).toHaveLength(1);
    expect(requestBodies[0]).toMatchObject({ termId: 1, curriculumId: 3, semesterNumber: 1, dryRun: true });

    fireEvent.click(screen.getByRole('button', { name: 'Confirm generation' }));
    await waitFor(() => expect(onGenerated).toHaveBeenCalledOnce());
    expect(requestBodies).toHaveLength(2);
    expect(requestBodies[1]).toMatchObject({ termId: 1, curriculumId: 3, semesterNumber: 1, dryRun: false });
    expect(fetchMock.mock.calls.some(([input, init]) => new URL(String(input)).pathname.endsWith('/generate-from-curriculum') && init?.method === 'POST')).toBe(true);
  });

  it('shows legal section actions and surfaces a cancellation block from the backend', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/sections/5/cancel') && init?.method === 'POST') {
        return json({ success: false, message: 'Cannot cancel a section with registered students' }, 409);
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });
    renderWithClient(<>
      <SectionRowActions id={5} status="OPEN" onChanged={vi.fn()} />
      <SectionRowActions id={6} status="CLOSED" onChanged={vi.fn()} />
    </>);

    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Open unavailable' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel section' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Cannot cancel a section with registered students');
    expect(fetchMock.mock.calls.some(([input, init]) => new URL(String(input)).pathname.endsWith('/sections/5/cancel') && init?.method === 'POST')).toBe(true);
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/sections/6/open'))).toBe(false);
  });

  it('searches active HR faculty, submits backend identifiers and displays overlap conflicts', async () => {
    let assignmentBody: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/sections')) {
        return json({ success: true, data: [{ id: 4, sectionCode: 'A', courseCode: 'CS1', status: 'OPEN', termId: 1 }], meta: { total: 1 } });
      }
      if (url.pathname.endsWith('/admin/hr/employees')) {
        expect(url.searchParams.get('category')).toBe('FACULTY');
        expect(url.searchParams.get('status')).toBe('ACTIVE');
        return json({ success: true, data: [{ id: 19, fullName: 'Ada Faculty', employeeNumber: 'E-19' }], meta: { total: 1 } });
      }
      if (url.pathname.endsWith('/admin/academic/sections/4/instructors') && init?.method === 'POST') {
        assignmentBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return json({ success: false, message: 'Timetable overlap detected for this instructor' }, 409);
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWithClient(<InstructorAssignmentPanel />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search sections' }), { target: { value: 'CS1' } });
    await screen.findByRole('option', { name: /CS1/ });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Section' }), { target: { value: '4' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search active faculty' }), { target: { value: 'Ada' } });
    await screen.findByRole('option', { name: /Ada Faculty/ });
    fireEvent.change(await screen.findByRole('combobox', { name: 'HR employee' }), { target: { value: '19' } });
    fireEvent.change(screen.getByLabelText('Assignment start date'), { target: { value: '2025-08-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save assignment' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Timetable overlap detected');
    expect(assignmentBody).toMatchObject({ employeeId: 19, role: 'LEAD', creditShare: 1, startDate: '2025-08-01' });
    expect(assignmentBody).not.toHaveProperty('sectionId');
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/hr/employees'))).toBe(true);
  });

  it('renders conflict cells from the weekly-grid API, passes filters, and shows an empty week', async () => {
    const gridRequests: URL[] = [];
    let empty = false;
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [{ id: 1, name: 'Spring term' }] });
      if (url.pathname.endsWith('/admin/academic/timetable/weekly-grid')) {
        gridRequests.push(url);
        return json({ success: true, data: {
          semesterId: 1,
          days: ['MONDAY'],
          timeSlots: [{ startTime: '09:00', endTime: '10:00' }],
          matrix: [{
            day: 'MONDAY',
            cells: [{
              startTime: '09:00',
              endTime: '10:00',
              slots: empty ? [] : [{
                id: 90, dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:00', status: 'PUBLISHED',
                course: { code: 'CS1', name: 'Intro' }, section: { id: 3, code: 'A' },
                room: { id: 8, code: 'R8', block: 'North' }, instructor: { id: 9, employeeNumber: 'E9', name: 'Ada' },
                cohort: null, conflict: true,
              }],
            }],
          }],
          total: empty ? 0 : 1,
        } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWithClient(<WeeklyTimetableGrid />);
    await screen.findByRole('option', { name: 'Spring term' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Grid term' }), { target: { value: '1' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Grid filter type' }), { target: { value: 'roomId' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Grid filter ID' }), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Include drafts' }));

    expect(await screen.findByText('Conflict')).toBeTruthy();
    expect(screen.getByText('CS1 · A')).toBeTruthy();
    await waitFor(() => expect(gridRequests.length).toBeGreaterThan(0));
    expect(gridRequests[gridRequests.length - 1].searchParams.get('semesterId')).toBe('1');
    expect(gridRequests[gridRequests.length - 1].searchParams.get('roomId')).toBe('8');
    expect(gridRequests[gridRequests.length - 1].searchParams.get('includeDraft')).toBe('true');
    expect(gridRequests[gridRequests.length - 1].searchParams.has('instructorId')).toBe(false);

    empty = true;
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Grid filter ID' }), { target: { value: '9' } });
    expect(await screen.findByText('No timetable entries match this week and filter.')).toBeTruthy();
  });

  it('surfaces permission errors from the weekly-grid endpoint', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [{ id: 1, name: 'Spring term' }] });
      if (url.pathname.endsWith('/admin/academic/timetable/weekly-grid')) {
        return json({ success: false, message: 'You do not have permission to view this grid' }, 403);
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWithClient(<WeeklyTimetableGrid />);
    await screen.findByRole('option', { name: 'Spring term' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Grid term' }), { target: { value: '1' } });
    expect((await screen.findByRole('alert')).textContent).toContain('You do not have permission to view this grid');
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/academic/timetable/weekly-grid'))).toBe(true);
  });

  it('keeps existing offering and section lists connected', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/offerings')) return json({ success: true, data: [{ id: 1, course: { id: 11, code: 'CS1', title: 'Existing offering' }, department: null, status: 'PLANNED', sectionCount: 0, totalCapacity: 0, totalEnrolled: 0 }], meta: { page: 1, pageSize: 4, total: 1 } });
      if (url.pathname.endsWith('/admin/academic/sections')) return json({ success: true, data: [{ id: 2, sectionCode: 'B', status: 'CLOSED', termId: 1 }], meta: { page: 1, pageSize: 4, total: 1 } });
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/programs')) return json({ success: true, data: [] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    const offeringPage = renderDesignPage('offerings');
    expect(await screen.findByText('Existing offering')).toBeTruthy();
    offeringPage.unmount();
    renderDesignPage('sections');
    expect(await screen.findByText('B')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open unavailable' })).toHaveProperty('disabled', true);
  });

  it('keeps live room inventory and timetable slot tables available', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/timetable')) return json({ success: true, data: [{
        id: 30, dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:00',
        courseCode: 'CS1', courseName: 'Intro', offeringSectionCode: 'A', roomCode: 'R8',
        roomBlock: 'North', instructorName: 'Ada', status: 'PUBLISHED',
      }], meta: { page: 1, pageSize: 100, total: 1 } });
      if (url.pathname.endsWith('/admin/academic/rooms')) return json({ success: true, data: [{
        id: 8, code: 'R8', name: 'North lab', block: 'North', capacity: 30, type: 'LAB', status: 'AVAILABLE',
      }], meta: { page: 1, pageSize: 100, total: 1 } });
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('timetable');
    expect(await screen.findByText('CS1')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Rooms' }));
    expect(await screen.findByText('North lab')).toBeTruthy();
    expect(screen.getByText('R8')).toBeTruthy();
  });
});
