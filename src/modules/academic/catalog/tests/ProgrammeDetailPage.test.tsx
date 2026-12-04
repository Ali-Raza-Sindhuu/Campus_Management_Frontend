import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProgrammeDetailPage } from '@/pages/public/ProgrammeDetailPage';
import { ProgramsPage } from '@/pages/public/ProgramsPage';
import type { ApplyDisabledReason, ApplyTarget, PublicProgramDetail } from '../types/catalog';

const fetchMock = vi.fn<typeof fetch>();
function CurrentSearch() {
  const { search } = useLocation();
  return <output data-testid="current-search">{search}</output>;
}
const buildApplyUrl = (programId: number, offeringId: number) => (
  `https://portal.example.test/${['admissions', 'apply'].join('/')}?programId=${programId}&offeringId=${offeringId}`
);
const publishedProgram = {
  programId: 42,
  slug: 'computer-science',
  title: 'Computer Science',
  summary: 'A practical computing degree.',
  description: 'Study software, systems, and data.',
  highlights: [],
  career_outcomes: [],
  faqs: [],
  seo_title: null,
  seo_description: null,
  bannerUrl: null,
  intakes: [{ id: 15, name: 'Fall 2027' }],
  name: 'Computer Science',
  code: 'BSCS',
  short_name: 'CS',
  academic_level: 'BACHELOR',
  degree_level_name: 'Bachelor',
  study_mode: 'ON_CAMPUS',
  curriculum: [],
  applyTarget: null,
  applyDisabledReason: 'NO_PUBLISHED_INTAKE' as const,
};

function programDetail(
  applyTarget: ApplyTarget | null,
  applyDisabledReason: ApplyDisabledReason | null,
): PublicProgramDetail {
  return {
    title: 'Computer Science',
    slug: 'computer-science',
    summary: 'A practical computing degree.',
    description: 'Study software, systems, and data.',
    highlights: [],
    career_outcomes: [],
    faqs: [],
    seo_title: null,
    seo_description: null,
    name: 'Computer Science',
    code: 'BSCS',
    short_name: 'CS',
    academic_level: 'BACHELOR',
    degree_level_name: 'Bachelor',
    study_mode: 'ON_CAMPUS',
    curriculum: [{
      semester_number: 1,
      semester_name: 'Semester 1',
      course_code: 'CS101',
      course_name: 'Introduction to Computing',
      credit_hours: 3,
      classification: 'CORE',
    }],
    applyTarget,
    applyDisabledReason,
    programId: 42,
    bannerUrl: null,
    intakes: applyTarget ? [{ id: applyTarget.intakeId, name: 'Fall 2027' }] : [],
  };
}

function renderRoutes(initialEntry: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/programs" element={<><ProgramsPage /><CurrentSearch /></>} />
          <Route path="/programs/:id" element={<ProgrammeDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function mockCatalogDetail(
  detail: PublicProgramDetail | { message: string },
  status = 200,
) {
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/public/programs/computer-science')) {
      const errorMessage = 'message' in detail ? detail.message : 'Published program not found';
      return new Response(JSON.stringify(
        status === 200 ? { success: true, data: detail } : { success: false, message: errorMessage },
      ), { status, headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname.endsWith('/public/program-leads')) {
      return new Response(JSON.stringify({ success: true, data: { reference: 'WEB-REF-123', status: 'NEW' } }), { status: 201 });
    }
    if (url.pathname.endsWith('/public/programs')) {
      return new Response(JSON.stringify({
        success: true,
        data: [],
        meta: { page: 1, pageSize: 100, total: 0 },
      }));
    }
    return new Response(JSON.stringify({
      success: false,
      message: 'Not found',
    }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  });
}

describe('public programme detail', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('links to the exact backend apply target, including program and offering identifiers', async () => {
    const target: ApplyTarget = {
      url: buildApplyUrl(42, 77),
      programId: 42,
      offeringId: 77,
      intakeId: 15,
    };
    mockCatalogDetail(programDetail(target, null));

    renderRoutes('/programs/computer-science');

    const applyLink = await screen.findByRole('link', { name: 'Apply to this programme' });
    expect(applyLink.getAttribute('href')).toBe(target.url);
  });

  it.each([
    ['APPLICATION_WINDOW_CLOSED', 'The application window is closed.'],
    ['NO_SEATS_AVAILABLE', 'No seats are available in the current intake.'],
  ] as const)('disables Apply and displays the reason for %s', async (reason, message) => {
    mockCatalogDetail(programDetail(null, reason));

    renderRoutes('/programs/computer-science');

    const applyButton = await screen.findByRole('button', { name: 'Apply to this programme' });
    expect((applyButton as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText(message).length).toBeGreaterThan(0);
  });

  it('shows the not-found page for an unpublished or missing program', async () => {
    mockCatalogDetail({ message: 'Published program not found' }, 404);

    renderRoutes('/programs/computer-science');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });

  it('sends program and intake identifiers for a program enquiry and displays its reference', async () => {
    const target: ApplyTarget = {
      url: buildApplyUrl(42, 77),
      programId: 42,
      offeringId: 77,
      intakeId: 15,
    };
    mockCatalogDetail(programDetail(target, null));
    renderRoutes('/programs/computer-science');

    fireEvent.change(await screen.findByLabelText('Your name'), { target: { value: 'Rana Student' } });
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'rana@example.edu' } });
    fireEvent.change(screen.getByLabelText('Your enquiry'), { target: { value: 'Please share more details.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send enquiry' }));

    expect(await screen.findByText(/WEB-REF-123/)).toBeTruthy();
    const request = fetchMock.mock.calls.find(([input]) => new URL(String(input)).pathname.endsWith('/public/program-leads'));
    expect(request).toBeTruthy();
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({
      name: 'Rana Student',
      email: 'rana@example.edu',
      message: 'Please share more details.',
      programId: 42,
      intakeId: 15,
    });
  });

  it('uses server-side filters and preserves them while navigating pages', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get('page') ?? 1);
      return new Response(JSON.stringify({
        success: true,
        data: [{
          program_id: page,
          slug: `computer-science-${page}`,
          name: 'Computer Science',
          code: 'BSCS',
          short_name: 'CS',
          academic_level: 'BACHELOR',
          degree_level_name: 'Bachelor',
          study_mode: 'ON_CAMPUS',
          description: 'A practical computing degree.',
          faculty: 'Science',
          duration: '4 years',
          application_open_date: null,
          application_close_date: null,
          intake_term: 'Fall',
        }],
        meta: { page, pageSize: 12, total: 13, totalPages: 2 },
      }));
    });
    renderRoutes('/programs?search=computer&faculty=Science&degreeLevel=BACHELOR&duration=4%20years&intakeTerm=Fall');
    await screen.findByRole('link', { name: 'View Computer Science' });
    const firstRequest = new URL(String(fetchMock.mock.calls[0][0]));
    expect(firstRequest.searchParams.get('faculty')).toBe('Science');
    expect(firstRequest.searchParams.get('degreeLevel')).toBe('BACHELOR');
    expect(firstRequest.searchParams.get('duration')).toBe('4 years');
    expect(firstRequest.searchParams.get('intakeTerm')).toBe('Fall');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input]) => new URL(String(input)).searchParams.get('page') === '2')).toBe(true));
    const secondRequest = new URL(String(fetchMock.mock.calls[1][0]));
    expect(secondRequest.searchParams.get('faculty')).toBe('Science');
    expect(secondRequest.searchParams.get('duration')).toBe('4 years');
    expect(secondRequest.searchParams.get('intakeTerm')).toBe('Fall');
  });

  it('updates the query string and sends changed filters to the server', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 },
    })));
    renderRoutes('/programs');
    fireEvent.change(await screen.findByLabelText('Study level'), { target: { value: 'BACHELOR' } });

    await waitFor(() => expect(screen.getByTestId('current-search').textContent).toContain('degreeLevel=BACHELOR'));
    const request = fetchMock.mock.calls.map(([input]) => new URL(String(input))).find((url) => url.searchParams.get('degreeLevel') === 'BACHELOR');
    expect(request?.searchParams.get('degreeLevel')).toBe('BACHELOR');
  });

  it('redirects a historical program slug to its current published slug', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/public/programs/old-computing')) {
        return new Response(JSON.stringify({ success: true, data: { redirectTo: 'computer-science' } }));
      }
      if (url.pathname.endsWith('/public/programs/computer-science')) {
        return new Response(JSON.stringify({ success: true, data: publishedProgram }));
      }
      return new Response(JSON.stringify({ success: true, data: [], meta: { page: 1, pageSize: 100, total: 0, totalPages: 0 } }));
    });

    renderRoutes('/programs/old-computing');
    expect(await screen.findByRole('heading', { name: 'Computer Science' })).toBeTruthy();
  });

  it('keeps the public program list and redirects numeric IDs to the canonical slug', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/public/programs')) {
        return new Response(JSON.stringify({
          success: true,
          data: [{
            program_id: 42,
            slug: 'computer-science',
            name: 'Computer Science',
            code: 'BSCS',
            short_name: 'CS',
            academic_level: 'BACHELOR',
            degree_level_name: 'Bachelor',
            study_mode: 'ON_CAMPUS',
            description: 'A practical computing degree.',
            faculty: 'Science',
            duration: '4 years',
            application_open_date: null,
            application_close_date: null,
            intake_term: 'Fall',
          }],
          meta: { page: 1, pageSize: 12, total: 1, totalPages: 1 },
        }));
      }
      if (url.pathname.endsWith('/public/programs/42')) {
        return new Response(JSON.stringify({
          success: true,
          data: { redirectTo: 'computer-science' },
        }));
      }
      if (url.pathname.endsWith('/public/programs/computer-science')) return new Response(JSON.stringify({ success: true, data: publishedProgram }));
      return new Response(JSON.stringify({ success: true, data: [], meta: { page: 1, pageSize: 100, total: 0 } }));
    });

    renderRoutes('/programs');

    fireEvent.click(await screen.findByRole('link', { name: 'View programme' }));
    expect(await screen.findAllByRole('heading', { name: 'Computer Science' })).not.toHaveLength(0);
    cleanup();
    renderRoutes('/programs/42');
    expect(await screen.findAllByRole('heading', { name: 'Computer Science' })).not.toHaveLength(0);
  });
});
