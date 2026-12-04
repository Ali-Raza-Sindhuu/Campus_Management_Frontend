import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminRegistrationPage } from '@/admin/sis/AdminRegistrationPage';
import { StudentRegistrationPanel } from '@/apps/student-portal/StudentRegistrationPanel';
import { AddDropOperationsPanel, AdvisorAssignmentsPanel, RegistrationWindowsPanel, UnderLoadedReport } from '../RegistrationOperationsPanels';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});
const term = { id: 1, name: 'Spring 2027', isCurrent: true, sequence: 1, academicYearId: 1, startDate: '2027-01-01', endDate: '2027-05-01', registrationStart: null, registrationEnd: null, addDropEnd: null, withdrawalDeadline: null, examStart: null, examEnd: null, resultPublishDate: null, status: 'registration_open', notes: null, offeringCount: 0 };
const currentTerm = { term, progressPercent: 0, nextImportantDate: null };

function renderWithClient(element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

function pathname(input: RequestInfo | URL): string {
  return new URL(String(input)).pathname;
}

function setupDefaultApi(input: RequestInfo | URL) {
  const path = pathname(input);
  if (path.endsWith('/admin/academic/terms/current')) return json({ success: true, data: currentTerm });
  if (path.endsWith('/admin/academic/terms')) return json({ success: true, data: [term], meta: { total: 1, page: 1, pageSize: 100 } });
  if (path.endsWith('/student/registrations')) return json({ success: true, data: [] });
  if (path.endsWith('/student/academic/add-drop')) return json({ success: true, data: [] });
  if (path.endsWith('/student/registration/offerings')) return json({ success: true, data: [{ id: 20, courseCode: 'CS101', sections: [{ id: 30, sectionCode: 'A', availableSeats: 2 }] }] });
  if (path.endsWith('/admin/students')) return json({ success: true, data: [{ id: 2, fullName: 'Alex Student', studentNumber: 'S-2' }] });
  if (path.endsWith('/admin/registrations/offerings')) return json({ success: true, data: [{ id: 20, courseCode: 'CS101', sections: [{ id: 30, sectionCode: 'A', availableSeats: 2 }] }] });
  if (path.endsWith('/admin/academic/batches/lookup')) return json({ success: true, data: [{ id: 5, name: 'Batch 5' }] });
  if (path.endsWith('/admin/academic/programs')) return json({ success: true, data: [{ id: 4, name: 'Computer Science' }] });
  if (path.endsWith('/admin/academic/registration-windows')) return json({ success: true, data: [], meta: { total: 0 } });
  if (path.endsWith('/admin/academic/registration-windows/under-loaded')) return json({ success: true, data: [] });
  if (path.endsWith('/admin/academic/add-drop-v2')) return json({ success: true, data: [] });
  if (path.endsWith('/admin/academic/advisor-assignments-v2/lookups/advisors')) return json({ success: true, data: [{ id: 9, name: 'Ada Advisor' }] });
  if (path.endsWith('/admin/academic/advisor-assignments-v2/bulk-batch')) return json({ success: true, message: 'Batch advisor assignment created', data: { id: 2 } });
  if (path.endsWith('/admin/academic/advisor-assignments-v2')) return json({ success: true, data: [] });
  return json({ success: false, message: `Unexpected ${path}` }, 404);
}

describe('F6 registration workflows', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => setupDefaultApi(input));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('blocks registration for fee dues and links the student to Finance', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (pathname(input).endsWith('/student/registrations') && init?.method === 'POST') {
        return json({ success: false, message: 'Fee clearance required before registration (due: 125.00, overdue challans: 1).' }, 409);
      }
      return setupDefaultApi(input);
    });

    renderWithClient(<StudentRegistrationPanel />);
    await screen.findByText('CS101');
    fireEvent.click(await screen.findByRole('button', { name: 'Register' }));
    const block = await screen.findByRole('alert');
    expect(block.textContent).toContain('Fee clearance required');
    expect(block.querySelector('a')?.getAttribute('href')).toBe('/student/fees');
  });

  it('loads and renders passing and failing request rule checks and cancels pending requests', async () => {
    const detailPath = '/student/academic/add-drop/11';
    const cancelPath = '/student/academic/add-drop/11';
    fetchMock.mockImplementation(async (input, init) => {
      const path = pathname(input);
      if (path === '/api/v1/student/academic/add-drop' && init?.method !== 'DELETE') {
        return json({ success: true, data: [{ id: 11, action: 'add', status: 'pending_advisor' }] });
      }
      if (path.endsWith(detailPath) && init?.method === 'GET') return json({ success: true, data: { id: 11, ruleChecks: [
        { rule: 'PREREQUISITE', passed: true, message: 'Prerequisite completed', blocking: true },
        { rule: 'FEE_CLEARANCE', passed: false, message: 'Outstanding fee balance', blocking: true },
      ] } });
      if (path.endsWith(cancelPath) && init?.method === 'DELETE') return json({ success: true, message: 'Request cancelled', data: null });
      return setupDefaultApi(input);
    });

    renderWithClient(<StudentRegistrationPanel />);
    fireEvent.click(await screen.findByRole('button', { name: /add.*pending advisor/i }));
    expect(await screen.findByText(/Prerequisite completed/)).toBeTruthy();
    expect(screen.getByText(/Outstanding fee balance/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel request' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => pathname(input).endsWith(cancelPath) && init?.method === 'DELETE')).toBe(true));
  });

  it('sends one bulk-decision request for three selected rows', async () => {
    const bulkBody = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      if (pathname(input).endsWith('/admin/academic/add-drop-v2') && init?.method === 'GET') {
        return json({ success: true, data: [1, 2, 3].map((id) => ({ id, studentId: id, studentName: `Student ${id}`, action: 'add', status: 'pending_advisor' })) });
      }
      if (pathname(input).endsWith('/admin/academic/add-drop/bulk-decide') && init?.method === 'POST') {
        bulkBody(JSON.parse(String(init.body)));
        return json({ success: true, data: [1, 2, 3].map((id) => ({ id, success: true })) });
      }
      return setupDefaultApi(input);
    });

    renderWithClient(<AddDropOperationsPanel />);
    for (const id of [1, 2, 3]) fireEvent.click(await screen.findByLabelText(`Select request ${id}`));
    fireEvent.click(screen.getByRole('button', { name: 'Apply bulk decision' }));
    await waitFor(() => expect(bulkBody).toHaveBeenCalledOnce());
    expect(bulkBody).toHaveBeenCalledWith({ ids: [1, 2, 3], decision: 'approve', note: '' });
    expect(fetchMock.mock.calls.filter(([input, init]) => pathname(input).endsWith('/admin/academic/add-drop/bulk-decide') && init?.method === 'POST')).toHaveLength(1);
    expect(await screen.findByText('3 of 3 decisions succeeded')).toBeTruthy();
  });

  it('blocks selecting more than 100 requests in the bulk-decision UI', async () => {
    fetchMock.mockImplementation(async (input) => {
      if (pathname(input).endsWith('/admin/academic/add-drop-v2')) {
        return json({ success: true, data: Array.from({ length: 101 }, (_, index) => ({ id: index + 1, studentName: `Student ${index + 1}`, action: 'add', status: 'pending_advisor' })) });
      }
      return setupDefaultApi(input);
    });

    renderWithClient(<AddDropOperationsPanel />);
    await screen.findByLabelText('Select request 101');
    fireEvent.click(await screen.findByLabelText('Select all visible requests'));
    expect(await screen.findByText('You can select up to 100 requests for a bulk decision.')).toBeTruthy();
    expect(screen.getByText('100 selected')).toBeTruthy();
    expect(fetchMock.mock.calls.some(([input, init]) => pathname(input).endsWith('/admin/academic/add-drop/bulk-decide') && init?.method === 'POST')).toBe(false);
  });

  it.each([
    ['successfully promotes a waitlisted student', 200, 'Waitlist student promoted'],
    ['surfaces a rejected waitlist promotion', 409, 'Waitlist promotion blocked: no available seat'],
  ])('%s', async (_label, status, message) => {
    fetchMock.mockImplementation(async (input, init) => {
      const path = pathname(input);
      if (path.endsWith('/admin/students/2/registrations')) return json({ success: true, data: [{ id: 70, status: 'WAITLISTED', waitlistPosition: 1, courseCode: 'CS101' }] });
      if (path.endsWith('/admin/registrations/waitlist/70/promote') && init?.method === 'POST') {
        return json(status === 200 ? { success: true, message, data: { id: 70, status: 'REGISTERED' } } : { success: false, message }, status);
      }
      return setupDefaultApi(input);
    });

    renderWithClient(<AdminRegistrationPage />);
    await screen.findByRole('option', { name: 'Alex Student' });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Student' }), { target: { value: '2' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Promote' }));
    expect((await screen.findByRole('status')).textContent).toContain(message);
  });

  it('assigns advisors by student and batch and rejects both scopes together', async () => {
    renderWithClient(<AdvisorAssignmentsPanel />);
    await screen.findByRole('option', { name: 'Ada Advisor' });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Advisor' }), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('Advisor student ID'), { target: { value: '31' } });
    fireEvent.change(screen.getByLabelText('Effective from'), { target: { value: '2027-01-01' } });
    fireEvent.change(screen.getByLabelText('Effective to'), { target: { value: '2027-12-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Assign advisor' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => pathname(input).endsWith('/admin/academic/advisor-assignments-v2') && init?.method === 'POST')).toBe(true));
    const studentAssignment = fetchMock.mock.calls.find(([input, init]) => pathname(input).endsWith('/admin/academic/advisor-assignments-v2') && init?.method === 'POST');
    expect(JSON.parse(String(studentAssignment?.[1]?.body))).toMatchObject({ advisorEmployeeId: 9, studentId: 31, batchId: null, effectiveFrom: '2027-01-01', effectiveTo: '2027-12-31' });

    fireEvent.change(screen.getByLabelText('Advisor student ID'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Advisor batch ID'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Assign advisor' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => pathname(input).endsWith('/advisor-assignments-v2/bulk-batch') && init?.method === 'POST')).toBe(true));
    const batchAssignment = fetchMock.mock.calls.find(([input, init]) => pathname(input).endsWith('/advisor-assignments-v2/bulk-batch') && init?.method === 'POST');
    expect(JSON.parse(String(batchAssignment?.[1]?.body))).toMatchObject({ advisorEmployeeId: 9, batchId: 5, effectiveFrom: '2027-01-01', effectiveTo: '2027-12-31' });

    const assignmentPosts = fetchMock.mock.calls.filter(([input, init]) => /advisor-assignments-v2(?:\/bulk-batch)?$/.test(pathname(input)) && init?.method === 'POST').length;
    fireEvent.change(screen.getByLabelText('Advisor student ID'), { target: { value: '31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Assign advisor' }));
    expect((await screen.findByRole('status')).textContent).toContain('Provide exactly one of student or batch.');
    expect(fetchMock.mock.calls.filter(([input, init]) => /advisor-assignments-v2(?:\/bulk-batch)?$/.test(pathname(input)) && init?.method === 'POST')).toHaveLength(assignmentPosts);
  });

  it('changes the under-loaded report query when term and batch filters change', async () => {
    const queries: URL[] = [];
    fetchMock.mockImplementation(async (input) => {
      const path = pathname(input);
      if (path.endsWith('/admin/academic/registration-windows/under-loaded')) queries.push(new URL(String(input)));
      return setupDefaultApi(input);
    });
    renderWithClient(<UnderLoadedReport />);
    await screen.findByRole('option', { name: 'Spring 2027' });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Under-loaded term' }), { target: { value: '1' } });
    await waitFor(() => expect(queries.length).toBeGreaterThan(0));
    fireEvent.change(await screen.findByRole('combobox', { name: 'Under-loaded batch' }), { target: { value: '5' } });
    await waitFor(() => expect(queries.some((url) => url.searchParams.get('termId') === '1' && url.searchParams.get('batchId') === '5')).toBe(true));
    fireEvent.change(screen.getByRole('combobox', { name: 'Under-loaded batch' }), { target: { value: '' } });
    await waitFor(() => expect(queries.some((url) => url.searchParams.get('termId') === '1' && !url.searchParams.has('batchId'))).toBe(true));
  });

  it('submits batch scope and minimum/maximum credits with a registration window', async () => {
    const posted = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      if (pathname(input).endsWith('/admin/academic/registration-windows') && init?.method === 'POST') {
        posted(JSON.parse(String(init.body)));
        return json({ success: true, message: 'Window saved', data: { id: 1 } }, 201);
      }
      return setupDefaultApi(input);
    });
    renderWithClient(<RegistrationWindowsPanel />);
    await screen.findByRole('option', { name: 'Spring 2027' });
    await screen.findByRole('option', { name: 'Computer Science' });
    await waitFor(() => expect((screen.getByLabelText('Window batch') as HTMLSelectElement).options.length).toBeGreaterThan(1));
    fireEvent.change(await screen.findByRole('combobox', { name: 'Window term' }), { target: { value: '1' } });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Window program' }), { target: { value: '4' } });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Window batch' }), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Window opens'), { target: { value: '2027-01-01T09:00' } });
    fireEvent.change(screen.getByLabelText('Window closes'), { target: { value: '2027-01-10T17:00' } });
    fireEvent.change(screen.getByLabelText('Add-drop deadline'), { target: { value: '2027-01-20T17:00' } });
    fireEvent.change(screen.getByLabelText('Minimum credits'), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('Maximum credits'), { target: { value: '18' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create window' }));
    await waitFor(() => expect(posted).toHaveBeenCalledOnce());
    expect(posted).toHaveBeenCalledWith(expect.objectContaining({ termId: 1, programId: 4, batchId: 5, minCreditHours: 9, maxCreditHours: 18 }));
    expect((posted.mock.calls[0][0] as Record<string, unknown>).addDropClosesAt).toBe(new Date('2027-01-20T17:00').toISOString());
  });

  it('preserves admin registration and student drop actions', async () => {
    const adminPost = vi.fn();
    const studentDrop = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      const path = pathname(input);
      if (path.endsWith('/admin/registrations') && init?.method === 'POST') {
        adminPost(JSON.parse(String(init.body)));
        return json({ success: true, message: 'Student registered', data: { id: 90, status: 'REGISTERED' } }, 201);
      }
      if (path.endsWith('/student/registrations/91') && init?.method === 'DELETE') {
        studentDrop();
        return json({ success: true, message: 'Registration dropped', data: { id: 91, status: 'DROPPED' } });
      }
      if (path.endsWith('/admin/students/2/registrations')) return json({ success: true, data: [] });
      if (path.endsWith('/student/registrations')) return json({ success: true, data: [{ id: 91, status: 'REGISTERED', sectionId: 30, courseCode: 'CS101' }] });
      return setupDefaultApi(input);
    });

    const admin = renderWithClient(<AdminRegistrationPage />);
    await screen.findByRole('option', { name: 'Alex Student' });
    fireEvent.change(await screen.findByRole('combobox', { name: 'Student' }), { target: { value: '2' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Register' }));
    await waitFor(() => expect(adminPost).toHaveBeenCalledWith({ studentUserId: 2, offeringId: 20, sectionId: 30, allowWaitlist: true }));
    admin.unmount();

    renderWithClient(<StudentRegistrationPanel />);
    fireEvent.click(await screen.findByRole('button', { name: 'Drop' }));
    await waitFor(() => expect(studentDrop).toHaveBeenCalledOnce());
    expect((await screen.findByRole('status')).textContent).toContain('Registration dropped');
  });
});
