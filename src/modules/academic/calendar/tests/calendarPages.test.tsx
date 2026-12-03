import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '@/apps/campus-erp/store';
import { setSelectedAcademicTermId } from '@/store/slices/uiSlice';
import { AcademicTermSelector } from '../components/AcademicTermSelector';
import { AcademicYearsPage } from '../pages/AcademicYearsPage';
import { TermsPage } from '../pages/TermsPage';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});
const year = (id: number, isCurrent = false) => ({
  id, name: `AY ${id}`, startDate: '2099-01-01', endDate: '2099-12-31',
  status: 'active', isCurrent, notes: null, termCount: 1, currentTermName: null,
});
const term = (id: number, status = 'planned', isCurrent = false) => ({
  id, academicYearId: 1, academicYear: { id: 1, name: 'AY 1' }, name: `Term ${id}`,
  type: 'fall', sequence: id, startDate: '2099-01-10', endDate: '2099-05-10',
  registrationStart: null, registrationEnd: null, addDropEnd: null, withdrawalDeadline: null,
  examStart: null, examEnd: null, resultPublishDate: null, status, isCurrent, notes: null,
  offeringCount: 0,
});
const progress = (record: ReturnType<typeof term>, progressPercent: number) => ({
  term: record,
  progressPercent,
  nextImportantDate: { name: 'Registration opens', date: '2099-01-01', daysRemaining: 12 },
});

function renderPage(element: React.ReactNode, withStore = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const content = <QueryClientProvider client={client}>{element}</QueryClientProvider>;
  return render(withStore ? <Provider store={store}>{content}</Provider> : content);
}

describe('academic calendar screens', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    store.dispatch(setSelectedAcademicTermId(null));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('sets the current academic year and refreshes the current badge', async () => {
    let currentYearId = 1;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/academic-years/2/set-current') && init?.method === 'POST') {
        currentYearId = 2;
        return json({ success: true, data: year(2, true) });
      }
      if (url.pathname.endsWith('/admin/academic/academic-years')) {
        return json({ success: true, data: [year(1, currentYearId === 1), year(2, currentYearId === 2)], meta: { page: 1, pageSize: 100, total: 2 } });
      }
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<AcademicYearsPage />);
    expect(await screen.findAllByText('Current')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Set as current' }));

    await waitFor(() => expect(screen.getAllByText('Current')).toHaveLength(1));
    expect(screen.getByText('AY 2').closest('tr')?.textContent).toContain('Current');
    expect(fetchMock.mock.calls.some(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/admin/academic/academic-years/2/set-current') && init?.method === 'POST'
    ))).toBe(true);
  });

  it('shows backend academic-year overlap errors without hiding the rejected request', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/academic-years') && init?.method === 'POST') {
        return json({ success: false, message: 'Academic year dates overlap an existing year.', errors: [] }, 409);
      }
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [year(1, true)], meta: { page: 1, pageSize: 100, total: 1 } });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<AcademicYearsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'New academic year' }));
    fireEvent.change(screen.getByLabelText('Year name'), { target: { value: 'AY 2' } });
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2099-06-01' } });
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2100-05-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create year' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Academic year dates overlap an existing year.');
    const request = fetchMock.mock.calls.find(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/admin/academic/academic-years') && init?.method === 'POST'
    ));
    expect(request).toBeDefined();
    expect(JSON.parse(String(request?.[1]?.body))).toMatchObject({
      name: 'AY 2',
      startDate: '2099-06-01',
      endDate: '2100-05-31',
    });
  });

  it('shows API-driven term progress and exposes only legal transition actions', async () => {
    let currentTermId = 1;
    let currentStatus = 'planned';
    const transitionRequest = vi.fn();
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms/2/set-current') && init?.method === 'POST') {
        currentTermId = 2;
        return json({ success: true, data: term(2, 'registration_open', true) });
      }
      if (url.pathname.endsWith('/admin/academic/terms/1/open-registration') && init?.method === 'POST') {
        transitionRequest(init?.body);
        currentStatus = 'registration_open';
        return json({ success: true, data: term(1, currentStatus, true) });
      }
      if (url.pathname.endsWith('/admin/academic/terms/current')) {
        return json({ success: true, data: progress(term(currentTermId, currentTermId === 1 ? currentStatus : 'registration_open', true), currentTermId === 1 ? 31 : 64) });
      }
      if (url.pathname.endsWith('/admin/academic/terms')) {
        return json({ success: true, data: [term(1, currentStatus, currentTermId === 1), term(2, 'registration_open', currentTermId === 2)], meta: { page: 1, pageSize: 100, total: 2 } });
      }
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [year(1, true)], meta: { page: 1, pageSize: 100, total: 1 } });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<TermsPage />);
    expect(await screen.findByText(/31% elapsed/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open registration' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Begin exams' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open registration' }));
    expect(await screen.findByText(/no course offerings exist/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm transition' }));
    await waitFor(() => expect(transitionRequest).toHaveBeenCalledWith(null));
    expect(await screen.findAllByRole('button', { name: 'Start term' })).toHaveLength(2);
  });

  it('changes the viewed term in the header selector without setting the backend current term', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms')) return json({
        success: true,
        data: [term(1, 'planned', false), term(2, 'planned', true)],
        meta: { page: 1, pageSize: 100, total: 2 },
      });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<AcademicTermSelector />, true);
    await screen.findByRole('option', { name: 'Term 1 (Term 1)' });
    const selector = await screen.findByRole('combobox', { name: 'Academic term' });
    fireEvent.change(selector, { target: { value: '1' } });
    expect((selector as HTMLSelectElement).value).toBe('1');
    expect(fetchMock.mock.calls.some(([input, init]) => (
      new URL(String(input)).pathname.includes('/admin/academic/terms/1/set-current') && init?.method === 'POST'
    ))).toBe(false);
  });

  it('confirms an explicit current-term change on the Terms page and calls set-current', async () => {
    let currentTermId = 1;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms/2/set-current') && init?.method === 'POST') {
        currentTermId = 2;
        return json({ success: true, data: term(2, 'planned', true) });
      }
      if (url.pathname.endsWith('/admin/academic/terms/current')) {
        return json({ success: true, data: progress(term(currentTermId, 'planned', true), currentTermId === 1 ? 31 : 64) });
      }
      if (url.pathname.endsWith('/admin/academic/terms')) {
        return json({ success: true, data: [term(1, 'planned', currentTermId === 1), term(2, 'planned', currentTermId === 2)], meta: { page: 1, pageSize: 100, total: 2 } });
      }
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [year(1, true)], meta: { page: 1, pageSize: 100, total: 1 } });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<TermsPage />);
    expect(await screen.findByText(/31% elapsed/)).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Set current' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(fetchMock.mock.calls.some(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/admin/academic/terms/2/set-current') && init?.method === 'POST'
    ))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Set as current' }));

    await waitFor(() => expect(fetchMock.mock.calls.some(([input, init]) => (
      new URL(String(input)).pathname.endsWith('/admin/academic/terms/2/set-current') && init?.method === 'POST'
    ))).toBe(true));
    expect(await screen.findByText(/64% elapsed/)).toBeTruthy();
  });

  it('maps backend term date-order errors onto the affected date field', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/terms') && init?.method === 'POST') {
        return json({ success: false, message: 'Invalid term dates.', errors: [{ path: 'registrationStart', message: 'Must be before registration end.' }] }, 400);
      }
      if (url.pathname.endsWith('/admin/academic/terms')) return json({ success: true, data: [], meta: { page: 1, pageSize: 100, total: 0 } });
      if (url.pathname.endsWith('/admin/academic/academic-years')) return json({ success: true, data: [year(1, true)], meta: { page: 1, pageSize: 100, total: 1 } });
      if (url.pathname.endsWith('/admin/academic/terms/current')) return json({ success: true, data: null });
      return json({ success: false, message: `Unexpected ${url.pathname}` }, 404);
    });

    renderPage(<TermsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'New term' }));
    fireEvent.change(screen.getByLabelText('Academic year'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Term name'), { target: { value: 'Fall' } });
    fireEvent.change(screen.getByLabelText('Sequence'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Teaching starts'), { target: { value: '2099-01-10' } });
    fireEvent.change(screen.getByLabelText('Teaching ends'), { target: { value: '2099-05-10' } });
    fireEvent.change(screen.getByLabelText('Registration opens'), { target: { value: '2099-02-01' } });
    fireEvent.change(screen.getByLabelText('Registration closes'), { target: { value: '2099-01-20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create term' }));

    expect(await screen.findByText('Must be before registration end.')).toBeTruthy();
  });
});
