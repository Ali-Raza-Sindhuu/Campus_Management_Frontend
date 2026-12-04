import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AcademicDesignPage } from '@/admin/academic/AcademicDesignPage';
import { AcademicResourcePage } from '@/admin/academic/AcademicResourcePage';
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

  it('shows courses across departments from the university-wide catalog', async () => {
    let courseRequest: URL | undefined;
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/courses')) {
        courseRequest = url;
        return json({
          success: true,
          message: 'Courses retrieved',
          data: [
            { id: 1, code: 'CS-ARRAY', title: 'Array response course', department: { id: 10, name: 'Computer Science' }, status: 'ACTIVE' },
            { id: 2, code: 'MATH-ARRAY', title: 'University-wide math course', department: { id: 11, name: 'Mathematics' }, status: 'ACTIVE' },
          ],
          meta: { page: 1, pageSize: 100, total: 2 },
        });
      }
      if (url.pathname.endsWith('/admin/departments')) {
        return json({ success: true, data: [{ id: 10, code: 'CSE', name: 'Computer Science' }], meta: { page: 1, pageSize: 100, total: 1 } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('courses');

    expect(await screen.findByText('CS-ARRAY')).toBeTruthy();
    expect(screen.getByText('Array response course')).toBeTruthy();
    expect(screen.getByText('MATH-ARRAY')).toBeTruthy();
    expect(screen.getByText('Mathematics')).toBeTruthy();
    expect(courseRequest?.searchParams.get('pageSize')).toBe('100');
    expect(courseRequest?.searchParams.has('departmentId')).toBe(false);
  });

  it('submits course details with an active department ID and required grading type', async () => {
    let createBody: Record<string, unknown> | null = null;
    let createdCourse: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/departments')) {
        return json({ success: true, data: [{ id: 10, code: 'CSE', name: 'Computer Science' }], meta: { page: 1, pageSize: 100, total: 1 } });
      }
      if (url.pathname.endsWith('/admin/academic/courses') && init?.method === 'POST') {
        createBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        createdCourse = {
          id: 5,
          departmentId: 10,
          department: { id: 10, code: 'CSE', name: 'Computer Science' },
          code: 'CS301',
          title: 'Data Structures and Algorithms',
          theoryCreditHours: 3,
          labCreditHours: 1,
          creditHours: 4,
          gradingType: 'graded',
          status: 'active',
          version: 0,
        };
        return json({ success: true, data: createdCourse }, 201);
      }
      if (url.pathname.endsWith('/admin/academic/courses')) {
        return json({ success: true, data: createdCourse ? [createdCourse] : [], meta: { page: 1, pageSize: 100, total: createdCourse ? 1 : 0 } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('courses');
    await screen.findByRole('option', { name: 'CSE — Computer Science' });
    fireEvent.change(screen.getByLabelText('Course code'), { target: { value: 'CS301' } });
    fireEvent.change(screen.getByLabelText('Course title'), { target: { value: 'Data Structures and Algorithms' } });
    fireEvent.change(screen.getByLabelText('Department'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Theory credit hours'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Lab credit hours'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));

    await waitFor(() => expect(createBody).not.toBeNull());
    expect(createBody).toMatchObject({
      code: 'CS301',
      title: 'Data Structures and Algorithms',
      departmentId: '10',
      theoryCreditHours: 3,
      labCreditHours: 1,
      gradingType: 'graded',
    });
    expect(await screen.findByText('Course Catalog saved.')).toBeTruthy();
  });

  it('loads real registration-window options and submits the backend date-time contract', async () => {
    let createBody: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/registration-windows') && init?.method === 'POST') {
        createBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return json({ success: true, data: { id: 8, termId: 1, programId: 2 } }, 201);
      }
      if (url.pathname.endsWith('/admin/academic/registration-windows')) {
        return json({
          success: true,
          data: [{
            id: 7,
            termId: 1,
            programId: 2,
            opensAt: '2026-12-10T09:00:00.000Z',
            closesAt: '2026-12-20T09:00:00.000Z',
            addDropClosesAt: '2026-12-22T09:00:00.000Z',
            maxCreditHours: 18,
            status: 'scheduled',
            computedState: 'scheduled',
          }],
          meta: { page: 1, pageSize: 100, total: 1 },
        });
      }
      if (url.pathname.endsWith('/admin/academic/terms')) {
        return json({ success: true, data: [{ id: 1, name: 'Fall 2026' }] });
      }
      if (url.pathname.endsWith('/admin/programs')) {
        return json({ success: true, data: [{ id: 2, code: 'CS', name: 'Computer Science', isActive: true }] });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('registration-windows');
    await screen.findByRole('option', { name: 'Fall 2026' });
    await screen.findByRole('option', { name: 'CS · Computer Science' });
    expect(await screen.findByRole('row', { name: /Fall 2026.*Computer Science/ })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Term'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Program'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Opens'), { target: { value: '2026-12-10T09:00' } });
    fireEvent.change(screen.getByLabelText('Closes'), { target: { value: '2026-12-20T09:00' } });
    fireEvent.change(screen.getByLabelText('Add/drop closes'), { target: { value: '2026-12-22T09:00' } });
    fireEvent.change(screen.getByLabelText('Max credit hours'), { target: { value: '18' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));

    await waitFor(() => expect(createBody).not.toBeNull());
    expect(createBody).toMatchObject({
      termId: 1,
      programId: 2,
      opensAt: new Date('2026-12-10T09:00').toISOString(),
      closesAt: new Date('2026-12-20T09:00').toISOString(),
      addDropClosesAt: new Date('2026-12-22T09:00').toISOString(),
      maxCreditHours: 18,
    });
  });

  it('loads advisor approvals from the dedicated queue and submits its decision contract', async () => {
    let decisionBody: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/advisor-approvals-v2/12/decide') && init?.method === 'POST') {
        decisionBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return json({ success: true, data: { id: 12, status: 'APPROVED' } });
      }
      if (url.pathname.endsWith('/admin/academic/advisor-approvals-v2')) {
        return json({
          success: true,
          data: [{
            id: 12,
            student_user_id: 105,
            advisor_employee_id: 20,
            section_id: 55,
            request_type: 'DROP',
            status: 'PENDING_ADVISOR',
            reason: 'Schedule conflict',
            created_at: '2026-12-01T10:00:00.000Z',
          }],
          meta: { page: 1, pageSize: 100, total: 1 },
        });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('advisor-approvals');

    expect(await screen.findByRole('row', { name: /Student #105.*Advisor #20.*Section #55.*DROP/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pending' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Note (required)'), { target: { value: 'Reviewed the schedule conflict' } });
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(decisionBody).not.toBeNull());
    expect(decisionBody).toEqual({ decision: 'approve', note: 'Reviewed the schedule conflict' });
    expect(screen.queryByText('Academic resource not found')).toBeNull();
  });

  it('loads marks from the selected section and saves then computes through assessment APIs', async () => {
    let savedMark: Record<string, unknown> | null = null;
    let resultsComputed = false;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms')) {
        return json({ success: true, data: [{ id: 1, name: 'Fall 2026' }] });
      }
      if (url.pathname.endsWith('/admin/academic/sections') && !url.pathname.includes('/assessment-')) {
        return json({
          success: true,
          data: { items: [{ id: 5, sectionCode: 'A', termId: 1, courseCode: 'CS-301', courseTitle: 'Database Systems' }] },
          meta: { page: 1, pageSize: 100, total: 1 },
        });
      }
      if (url.pathname.endsWith('/admin/academic/sections/5/assessment-components')) {
        return json({ success: true, data: [{ id: 9, component_type: 'QUIZ', title: 'Quiz', weight_percent: 100, max_marks: 20 }] });
      }
      if (url.pathname.endsWith('/admin/academic/sections/5/roster')) {
        return json({ success: true, data: [{ registrationId: 3, studentUserId: 40, studentName: 'Ada Student', studentNumber: 'S-40', marks: [{ componentId: 9, marks: 15 }] }] });
      }
      if (url.pathname.endsWith('/admin/academic/sections/5/results/compute') && init?.method === 'POST') {
        resultsComputed = true;
        return json({ success: true, data: [{ registrationId: 3, totalMarks: 85, letterGrade: 'A', status: 'COMPUTED' }] });
      }
      if (url.pathname.endsWith('/admin/academic/sections/5/results')) {
        return json({
          success: true,
          data: resultsComputed ? [{ registrationId: 3, totalMarks: 85, letterGrade: 'A', status: 'COMPUTED' }] : [],
        });
      }
      if (url.pathname.endsWith('/admin/academic/assessment-components/9/marks') && init?.method === 'POST') {
        savedMark = JSON.parse(String(init.body)) as Record<string, unknown>;
        return json({ success: true, data: { componentId: 9, registrationId: 3, marks: 17 } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('results');
    await screen.findByRole('option', { name: 'Fall 2026' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Marks term' }), { target: { value: '1' } });
    await screen.findByRole('option', { name: /CS-301 · A/ });
    fireEvent.change(screen.getByRole('combobox', { name: 'Marks section' }), { target: { value: '5' } });
    const markInput = await screen.findByRole('spinbutton', { name: 'Ada Student Quiz marks' });
    expect(markInput).toHaveProperty('value', '15');
    fireEvent.change(markInput, { target: { value: '17' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save marks' }));

    await waitFor(() => expect(savedMark).toEqual({ registrationId: 3, marks: 17 }));
    fireEvent.click(screen.getByRole('button', { name: 'Compute results' }));
    expect(await screen.findByText('85')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.queryByText('Academic resource not found')).toBeNull();
  });

  it('searches active HR faculty, submits backend identifiers and displays overlap conflicts', async () => {
    let assignmentBody: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/sections')) {
        return json({ success: true, data: { items: [{ id: 4, sectionCode: 'A', courseCode: 'CS1', status: 'OPEN', termId: 1 }], meta: { total: 1 } } });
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

  it('does not request the unimplemented generic instructors resource', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/sections')) {
        return json({ success: true, data: { items: [], meta: { total: 0 } } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('instructors');

    expect(await screen.findByText('No matching sections found.')).toBeTruthy();
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/academic/instructors'))).toBe(false);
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

  it('renders legacy snake_case offering rows when the API omits nested course details', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/offerings')) {
        return json({
          success: true,
          data: {
            items: [
              { id: 1842, course_id: 635, semester_id: 1, status: 'PLANNED', offering_purpose: 'REGULAR' },
            ],
          },
          meta: { page: 1, pageSize: 4, total: 469 },
        });
      }
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/programs')) return json({ success: true, data: [] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('offerings');

    expect(await screen.findByText('Course #635')).toBeTruthy();
    expect(screen.getByText('PLANNED')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Showing 1–4 of 469 course offerings')).toBeTruthy();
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

  it('approves and publishes results through the result transition API', async () => {
    let status = 'SUBMITTED';
    let transitionBody: Record<string, unknown> | null = null;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/result-approval-queue')) {
        return json({ success: true, data: status === 'PUBLISHED' ? [] : [{
          resultId: 31, studentName: 'Ada Student', sectionName: 'CS1 · A', courseCode: 'CS1',
          courseTitle: 'Discrete Mathematics', termName: 'Fall 2026', totalMarks: 92,
          letterGrade: 'A', status, submittedAt: '2026-12-01T10:00:00Z',
        }] });
      }
      if (url.pathname.endsWith('/admin/academic/results/31/transition') && init?.method === 'POST') {
        transitionBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        status = String(transitionBody.status);
        return json({ success: true, data: { id: 31, status } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('result-approval');
    expect(await screen.findByText('Ada Student')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(transitionBody).toEqual({ status: 'APPROVED' }));
    expect(await screen.findByRole('button', { name: 'Publish' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(transitionBody).toEqual({ status: 'PUBLISHED' }));
    expect(await screen.findByText('No submitted or approved results are waiting for action.')).toBeTruthy();
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/academic/result-approval'))).toBe(false);
  });

  it('searches for a student and renders API-backed transcript and degree audit data', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/students/search')) {
        expect(url.searchParams.get('q')).toBe('Ada');
        return json({ success: true, data: [{ id: 23, name: 'Ada Student', email: 'ada@example.test', studentNumber: 'S-23', rollNumber: 'R-23' }], meta: { total: 1 } });
      }
      if (url.pathname.endsWith('/academic/students/23/transcript')) {
        return json({ success: true, data: { studentUserId: 23, terms: [{
          semester_id: 4, name: 'Fall 2026', course_code: 'CS1', course_name: 'Discrete Mathematics',
          credits: 3, total_marks: 92, letter_grade: 'A', term_gpa: 3.8, cgpa: 3.7,
        }] } });
      }
      if (url.pathname.endsWith('/academic/students/23/degree-audit')) {
        return json({ success: true, data: {
          program: { name: 'Computer Science' }, degreeLevel: { name: 'Bachelor' },
          totalCreditsEarned: 90, requiredCredits: 120, currentCgpa: 3.7,
          isEligibleForGraduation: false, missingCoreCourses: [], unmetPrerequisites: [],
        } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderDesignPage('transcripts');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search student by name or ID' }), { target: { value: 'Ada' } });
    fireEvent.click(await screen.findByRole('button', { name: /Ada Student.*S-23/ }));
    expect(await screen.findByText(/Discrete Mathematics/)).toBeTruthy();
    expect(screen.getByText('Computer Science')).toBeTruthy();
    expect(screen.getByText('90 / 120')).toBeTruthy();
    expect(screen.getAllByText('3.7')).toHaveLength(2);
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/academic/transcripts'))).toBe(false);
  });

  it('uses the publishing queue endpoint and advances review items', async () => {
    let transitionedTo = '';
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/program-offerings') && init?.method !== 'POST') {
        return json({ success: true, data: [{ id: 8, program_id: 4, intake_semester_id: 2, seats: 35, status: 'ACADEMIC_REVIEW', application_open_date: '2026-12-01', application_close_date: '2027-01-01' }] });
      }
      if (url.pathname.endsWith('/admin/academic/program-offerings/8/transition') && init?.method === 'POST') {
        transitionedTo = String((JSON.parse(String(init.body)) as Record<string, unknown>).status);
        return json({ success: true, data: { id: 8, status: transitionedTo } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderWithClient(<MemoryRouter initialEntries={['/admin/academic/publishing-queue']}><AcademicResourcePage resourceOverride="publishing-queue" /></MemoryRouter>);
    expect(await screen.findByText('Offering #8')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Send to marketing' }));
    await waitFor(() => expect(transitionedTo).toBe('MARKETING_REVIEW'));
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/academic/publishing-queue'))).toBe(false);
  });
});
