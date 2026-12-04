import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogPublishingWorkspacePage } from '@/modules/academic/catalog/pages/CatalogPublishingWorkspacePage';

const fetchMock = vi.fn<typeof fetch>();
const page = {
  id: 8,
  targetType: 'PROGRAM',
  targetId: 42,
  target: { id: 42, code: 'BSCS', name: 'Computer Science' },
  slug: 'computer-science',
  title: 'Computer Science',
  summary: 'A practical computing degree.',
  description: '<p>Study computing.</p>',
  highlights: [],
  careerOutcomes: [],
  faqs: [],
  bannerFile: null,
  seoTitle: 'Computer Science',
  seoDescription: 'A practical computing degree.',
  isShortCourse: false,
  status: 'DRAFT',
};

function renderWorkspace(resource: 'program-offerings' | 'catalog-pages' | 'publishing-queue') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>
    <MemoryRouter initialEntries={[`/admin/academic/${resource}`]}>
      <Routes>
        <Route path="/admin/academic/:resource" element={<CatalogPublishingWorkspacePage resource={resource} />} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>);
}

describe('catalog publishing admin workspace', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('surfaces each backend publish guard error in the review queue', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/program-offerings') && init?.method !== 'POST') {
        return new Response(JSON.stringify({ success: true, data: [{
          id: 77, program_id: 42, intake_semester_id: 12, seats: 0,
          application_open_date: '2027-01-01', application_close_date: '2027-12-01',
          fee_amount: null, mode: 'ON_CAMPUS', eligibility_text: null, status: 'MARKETING_REVIEW',
        }] }));
      }
      if (url.pathname.endsWith('/admin/academic/program-offerings/77/transition')) {
        return new Response(JSON.stringify({
          success: false,
          message: 'Program offering cannot be published until all guard conditions pass',
          errors: [
            { field: 'program', message: 'The program must be active.' },
            { field: 'curriculum', message: 'An approved active curriculum is required.' },
          ],
        }), { status: 409 });
      }
      return new Response(JSON.stringify({ success: true, data: [] }));
    });

    renderWorkspace('publishing-queue');
    fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
    expect(await screen.findByText(/program: The program must be active/)).toBeTruthy();
    expect(screen.getByText(/curriculum: An approved active curriculum is required/)).toBeTruthy();
  });

  it('validates banner type and size, uploads multipart data, and supports delete', async () => {
    let hasBanner = false;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/academic/catalog-pages') && init?.method !== 'POST') {
        return new Response(JSON.stringify({
          success: true,
          data: [{ ...page, bannerFile: hasBanner ? { id: 3, originalName: 'banner.png', mimeType: 'image/png', sizeBytes: 120, url: '/banner' } : null }],
          meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
        }));
      }
      if (url.pathname.endsWith('/admin/academic/catalog-pages/8')) {
        return new Response(JSON.stringify({ success: true, data: page }));
      }
      if (url.pathname.endsWith('/admin/academic/catalog-pages/8/banner') && init?.method === 'POST') {
        expect(init.body instanceof FormData).toBe(true);
        hasBanner = true;
        return new Response(JSON.stringify({ success: true, data: { ...page, bannerFile: { id: 3, originalName: 'banner.png', mimeType: 'image/png', sizeBytes: 120, url: '/banner' } } }));
      }
      if (url.pathname.endsWith('/admin/academic/catalog-pages/8/banner') && init?.method === 'DELETE') {
        hasBanner = false;
        return new Response(JSON.stringify({ success: true, data: null }));
      }
      return new Response(JSON.stringify({ success: true, data: [] }));
    });

    renderWorkspace('catalog-pages');
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const input = screen.getByLabelText('Banner image') as HTMLInputElement;
    const invalid = new File(['text'], 'banner.gif', { type: 'image/gif' });
    fireEvent.change(input, { target: { files: [invalid] } });
    expect(await screen.findByText('Choose a JPEG, PNG, or WebP image.')).toBeTruthy();
    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [oversized] } });
    expect(await screen.findByText('Banner images must be 5 MB or smaller.')).toBeTruthy();

    const valid = new File(['image'], 'banner.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [valid] } });
    expect(await screen.findByText(/banner.png/)).toBeTruthy();
    const uploadCall = fetchMock.mock.calls.find(([url, init]) => String(url).endsWith('/catalog-pages/8/banner') && init?.method === 'POST');
    expect(uploadCall).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete banner' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Delete banner' })).toBeNull());
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith('/catalog-pages/8/banner') && init?.method === 'DELETE')).toBe(true);
  });
});
