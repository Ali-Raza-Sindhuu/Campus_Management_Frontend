import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CourseCatalog from './CourseCatalog';

vi.mock('@/admin/access/adminAccess', () => ({
  canPerformAdminAction: () => true,
  getActiveAdminRole: () => 'admin',
}));

const fetchMock = vi.fn<typeof fetch>();
const category = { id: 2, code: 'CORE', name: 'Core', isActive: true };
const course = {
  id: 8,
  version: 1,
  categoryId: 2,
  departmentId: 3,
  code: 'CS101',
  name: 'Foundations of Computing',
  description: null,
  creditHours: 3,
  theoryCreditHours: 3,
  practicalCreditHours: 0,
  contactHoursPerWeek: 3,
  courseType: 'THEORY',
  courseNumberLevel: 100,
  gradingMode: 'GRADED',
  isCreditBearing: true,
  isSummerEligible: true,
  status: 'ACTIVE',
  category: { id: 2, name: 'Core' },
  prerequisites: [],
  corequisites: [],
  equivalencies: [],
};
const json = (body: unknown) => new Response(JSON.stringify(body), {
  headers: { 'Content-Type': 'application/json' },
});

describe('course catalog regression', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/admin/course-categories')) return json({ success: true, data: [category] });
      if (url.pathname.endsWith('/admin/courses/8')) return json({ success: true, data: course });
      if (url.pathname.endsWith('/admin/courses')) return json({ success: true, data: [course], meta: { total: 1 } });
      return json({ success: false, message: 'Unexpected request' });
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('loads live course rows and remains available beside the new academic pages', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><CourseCatalog /></QueryClientProvider>);

    expect(await screen.findByText('Foundations of Computing')).toBeTruthy();
    expect(screen.getByText('CS101')).toBeTruthy();
    expect(screen.getByText('3 + 0 (3)')).toBeTruthy();
  });
});
