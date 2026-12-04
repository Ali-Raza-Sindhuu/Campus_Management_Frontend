import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShortCourseDetailPage } from '@/pages/public/ShortCourseDetailPage';
import { ShortCoursesPage } from '@/pages/public/ShortCoursesPage';

const fetchMock = vi.fn<typeof fetch>();
const shortCourse = {
  slug: 'data-literacy',
  title: 'Data Literacy',
  summary: 'Learn practical data skills.',
  description: '<p>Build practical data skills.</p>',
  highlights: [{ title: 'Hands on', text: 'Learn by doing.' }],
  careerOutcomes: ['Data fluency'],
  faqs: [],
  bannerUrl: null,
  seoTitle: 'Data Literacy',
  seoDescription: 'Short course description',
  course: { code: 'SC-101', name: 'Data Literacy', creditHours: 2, courseType: 'WORKSHOP', category: 'Professional', department: 'Continuing Education' },
};

function renderRoutes(entry: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/short-courses" element={<ShortCoursesPage />} />
        <Route path="/short-courses/:slug" element={<ShortCourseDetailPage />} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>);
}

describe('public short-course pages', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders published courses and an empty catalog state', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      success: true,
      data: [shortCourse],
      meta: { page: 1, pageSize: 12, total: 1, totalPages: 1 },
    })));
    renderRoutes('/short-courses');
    expect((await screen.findAllByRole('heading', { name: 'Data Literacy' })).length).toBeGreaterThan(0);

    cleanup();
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 },
    })));
    renderRoutes('/short-courses');
    expect(await screen.findByText('No short courses are currently published.')).toBeTruthy();
  });

  it('loads published details, follows old slugs, and returns 404 for drafts', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/public/short-courses/old-literacy')) {
        return new Response(JSON.stringify({ success: true, data: { redirectTo: 'data-literacy' } }));
      }
      if (url.pathname.endsWith('/public/short-courses/data-literacy')) {
        return new Response(JSON.stringify({ success: true, data: shortCourse }));
      }
      if (url.pathname.endsWith('/public/short-courses/draft-course')) {
        return new Response(JSON.stringify({ success: false, message: 'Published short course not found' }), { status: 404 });
      }
      return new Response(JSON.stringify({ success: false, message: 'Not found' }), { status: 404 });
    });

    renderRoutes('/short-courses/old-literacy');
    expect((await screen.findAllByRole('heading', { name: 'Data Literacy' })).length).toBeGreaterThan(0);
    cleanup();
    renderRoutes('/short-courses/draft-course');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });

  it('sends list search and page filters to the backend', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: [],
      meta: { page: 2, pageSize: 12, total: 0, totalPages: 0 },
    })));
    renderRoutes('/short-courses?search=data&page=2');
    await screen.findByText('No published short courses match your search.');
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.get('search')).toBe('data');
    expect(url.searchParams.get('page')).toBe('2');
  });
});
