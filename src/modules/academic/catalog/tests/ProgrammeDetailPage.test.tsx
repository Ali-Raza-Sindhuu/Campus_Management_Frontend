import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProgrammeDetailPage } from '@/pages/public/ProgrammeDetailPage';
import { ProgramsPage } from '@/pages/public/ProgramsPage';
import type { ApplyDisabledReason, ApplyTarget, PublicProgramDetail } from '../types/catalog';

const fetchMock = vi.fn<typeof fetch>();
const buildApplyUrl = (programId: number, offeringId: number) => (
  `https://portal.example.test/${['admissions', 'apply'].join('/')}?programId=${programId}&offeringId=${offeringId}`
);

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
  };
}

function renderRoutes(initialEntry: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/programs" element={<ProgramsPage />} />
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

  it('keeps the existing public program list and numeric detail route rendering', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/public/programs')) {
        return new Response(JSON.stringify({
          success: true,
          data: [{
            id: 42,
            name: 'Computer Science',
            academicLevel: 'BACHELOR',
            durationValue: 4,
            durationUnit: 'YEARS',
            description: 'A practical computing degree.',
            department: { academicUnit: { name: 'Science' } },
            degree: { degreeType: { awardLevel: 'Bachelor' } },
          }],
          meta: { page: 1, pageSize: 12, total: 1 },
        }));
      }
      if (url.pathname.endsWith('/public/programmes/42/curriculum-outline')) {
        return new Response(JSON.stringify({
          success: true,
          data: {
            program: {
              id: 42,
              code: 'BSCS',
              name: 'Computer Science',
              academicLevel: 'BACHELOR',
              description: 'A practical computing degree.',
              duration: '4 years',
              faculty: { id: 2, code: 'SCI', name: 'Science', shortName: null },
              degreeType: { id: 1, code: 'BACHELOR', name: 'Bachelor', awardLevel: 'Bachelor' },
            },
            structure: null,
            versions: [],
            selectedVersion: null,
            totals: null,
            pathways: { incoming: [], outgoing: [] },
          },
        }));
      }
      return new Response(JSON.stringify({ success: true, data: [], meta: { page: 1, pageSize: 100, total: 0 } }));
    });

    renderRoutes('/programs');

    fireEvent.click(await screen.findByRole('link', { name: 'View programme' }));
    await waitFor(() => expect(screen.getAllByRole('heading', { name: 'Computer Science' }).length).toBeGreaterThan(0));
  });
});
