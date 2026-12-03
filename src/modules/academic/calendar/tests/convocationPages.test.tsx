import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConvocationAdminPage } from '../pages/ConvocationAdminPage';
import { StudentConvocationsPage } from '../pages/StudentConvocationsPage';

const fetchMock = vi.fn<typeof fetch>();
const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const originalRevokeObjectUrl = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});
const event = (status: string) => ({
  id: 7, title: 'Spring Convocation', academicYearId: 2, date: '2099-06-10',
  venue: 'Main Hall', registrationDeadline: '2099-06-01', status, version: 3,
});
const registration = {
  registrationId: 90, eventId: 7, studentId: 14, graduationApplicationId: 5,
  status: 'CONFIRMED', guestCount: 2, attendanceMarkedAt: null, attendanceMarkedBy: null,
  award: null, studentName: 'Alex Student', studentEmail: 'alex@example.test',
};
const invitation = {
  registrationId: 90, eventId: 7, status: 'INVITED', guestCount: 0, award: null,
  title: 'Spring Convocation', academicYearId: 2, date: '2099-06-10', venue: 'Main Hall',
  registrationDeadline: '2099-06-01', eventStatus: 'OPEN',
};

function renderPage(element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

describe('convocation screens', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    if (originalCreateObjectUrl) Object.defineProperty(URL, 'createObjectURL', originalCreateObjectUrl);
    else Reflect.deleteProperty(URL, 'createObjectURL');
    if (originalRevokeObjectUrl) Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectUrl);
    else Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('generates invitations idempotently and submits attendance only through the permitted event route', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/convocations/7/invitations/generate') && init?.method === 'POST') {
        return json({ success: true, data: { created: 1, skipped: 2 } });
      }
      if (url.pathname.endsWith('/admin/convocations/7/registrations/90/attendance') && init?.method === 'POST') {
        return json({ success: true, data: { ...registration, status: 'ATTENDED' } });
      }
      if (url.pathname.endsWith('/admin/convocations/7/registrations')) return json({ success: true, data: [registration] });
      if (url.pathname.endsWith('/admin/convocations')) return json({ success: true, data: [event('OPEN')] });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [{ id: 2, name: 'AY 2' }] });
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderPage(<ConvocationAdminPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Generate invitations' }));
    expect(await screen.findByText(/1 created, 2 already existed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Attended' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/admin/convocations/7/registrations/90/attendance')
      && init?.method === 'POST'
      && JSON.parse(String(init.body)).status === 'ATTENDED'
    ))).toBe(true));
  });

  it('creates a convocation event and opens it with the event version in the transition request', async () => {
    let records: Array<Record<string, unknown>> = [];
    const transitionRequest = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/convocations/7/transition') && init?.method === 'POST') {
        transitionRequest(JSON.parse(String(init.body)));
        records = [{ ...event('OPEN'), version: 4 }];
        return json({ success: true, data: records[0] });
      }
      if (url.pathname.endsWith('/admin/convocations') && init?.method === 'POST') {
        records = [{ ...event('DRAFT'), ...JSON.parse(String(init.body)), version: 3 }];
        return json({ success: true, data: records[0] }, 201);
      }
      if (url.pathname.endsWith('/admin/convocations/7/registrations')) return json({ success: true, data: [] });
      if (url.pathname.endsWith('/admin/convocations')) return json({ success: true, data: records });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [{ id: 2, name: 'AY 2' }] });
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderPage(<ConvocationAdminPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'New event' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Spring Convocation' } });
    fireEvent.change(screen.getByLabelText('Academic year'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Event date'), { target: { value: '2099-06-10' } });
    fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'Main Hall' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open event' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(transitionRequest).toHaveBeenCalledWith({ status: 'OPEN', expectedVersion: 3 }));
    expect(await screen.findByText(/is now OPEN/)).toBeTruthy();
  });

  it('disables attendance marking for a closed event', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/convocations/7/registrations')) return json({ success: true, data: [registration] });
      if (url.pathname.endsWith('/admin/convocations')) return json({ success: true, data: [event('CLOSED')] });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [{ id: 2, name: 'AY 2' }] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<ConvocationAdminPage />);
    const attendanceButton = await screen.findByRole('button', { name: 'Attended' });
    expect((attendanceButton as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Absent' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('documents and displays backend rejection when cancelling an event with confirmations', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/convocations/7/transition') && init?.method === 'POST') {
        return json({ success: false, message: 'Cannot cancel an event with confirmed registrations.' }, 409);
      }
      if (url.pathname.endsWith('/admin/convocations/7/registrations')) return json({ success: true, data: [registration] });
      if (url.pathname.endsWith('/admin/convocations')) return json({ success: true, data: [event('OPEN')] });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [{ id: 2, name: 'AY 2' }] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<ConvocationAdminPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel event' }));
    expect(await screen.findByText(/reject cancellation if any invitation is confirmed/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Cannot cancel an event with confirmed registrations.');
  });

  it('submits bulk attendance marks and saves an award with the registration endpoint', async () => {
    const bulkRequest = vi.fn();
    const awardRequest = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/convocations/7/attendance/bulk') && init?.method === 'POST') {
        bulkRequest(JSON.parse(String(init.body)));
        return json({ success: true, data: [registration] });
      }
      if (url.pathname.endsWith('/admin/convocations/7/registrations/90/award') && init?.method === 'PATCH') {
        awardRequest(JSON.parse(String(init.body)));
        return json({ success: true, data: { ...registration, award: 'Gold Medal' } });
      }
      if (url.pathname.endsWith('/admin/convocations/7/registrations')) return json({ success: true, data: [registration] });
      if (url.pathname.endsWith('/admin/convocations')) return json({ success: true, data: [event('OPEN')] });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [{ id: 2, name: 'AY 2' }] });
      return json({ success: false, message: `Unexpected ${init?.method ?? 'GET'} ${url.pathname}` }, 404);
    });

    renderPage(<ConvocationAdminPage />);
    fireEvent.click(await screen.findByLabelText('Select Alex Student'));
    fireEvent.click(screen.getByRole('button', { name: 'Mark selected (1)' }));
    await waitFor(() => expect(bulkRequest).toHaveBeenCalledWith({
      marks: [{ registrationId: 90, status: 'ATTENDED' }],
    }));
    fireEvent.change(screen.getByLabelText('Award for Alex Student'), { target: { value: 'Gold Medal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save award' }));
    await waitFor(() => expect(awardRequest).toHaveBeenCalledWith({ award: 'Gold Medal' }));
  });

  it('confirms an open-event invitation with the guest count and prevents responses after closure', async () => {
    let eventStatus = 'OPEN';
    const responseRequest = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/student/convocations/7/respond') && init?.method === 'POST') {
        responseRequest(JSON.parse(String(init.body)));
        eventStatus = 'CLOSED';
        return json({ success: true, data: { status: 'CONFIRMED' } });
      }
      if (url.pathname.endsWith('/student/convocations')) return json({ success: true, data: [{ ...invitation, eventStatus }] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<StudentConvocationsPage />);
    fireEvent.change(await screen.findByLabelText('Guests for Spring Convocation'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm attendance' }));
    await waitFor(() => expect(responseRequest).toHaveBeenCalledWith({ status: 'CONFIRMED', guestCount: 2 }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Confirm attendance' })).toBeNull());
    expect(screen.getByText('Responses are closed for this event.')).toBeTruthy();

    expect(fetchMock.mock.calls.filter(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/student/convocations/7/respond') && init?.method === 'POST'
    ))).toHaveLength(1);
  });

  it('does not offer response actions after the invitation deadline', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/student/convocations')) {
        return json({ success: true, data: [{ ...invitation, registrationDeadline: '2000-01-01' }] });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<StudentConvocationsPage />);
    expect(await screen.findByText('Responses are closed for this event.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm attendance' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Decline invitation' })).toBeNull();
    expect(fetchMock.mock.calls.every(([input]) => new URL(String(input)).pathname.endsWith('/student/convocations'))).toBe(true);
  });

  it('downloads the attendee CSV from the backend export endpoint', async () => {
    const createObjectUrl = vi.fn(() => 'blob:convocation');
    const revokeObjectUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectUrl });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectUrl });
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/convocations/7/attendees.csv')) return new Response('student,status\nAlex,CONFIRMED', { status: 200 });
      if (url.pathname.endsWith('/admin/convocations/7/registrations')) return json({ success: true, data: [registration] });
      if (url.pathname.endsWith('/admin/convocations')) return json({ success: true, data: [event('OPEN')] });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [{ id: 2, name: 'AY 2' }] });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<ConvocationAdminPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Export attendees CSV' }));
    await waitFor(() => expect(anchorClick).toHaveBeenCalled());
    expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).pathname.endsWith('/admin/convocations/7/attendees.csv'))).toBe(true);
    expect(createObjectUrl).toHaveBeenCalled();
  });
});
