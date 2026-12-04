import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@/apps/campus-erp/store';
import { AdminLayout } from '@/admin/layouts/AdminLayout';
import { AcademicDashboardPage } from '../AcademicDashboardPage';
import type { AcademicDashboardData } from '@/types/academicModule';

const fetchMock = vi.fn<typeof fetch>();

const emptyDashboard: AcademicDashboardData = {
  summary: {},
  enrollmentByFaculty: [],
  registrationProgress: [],
  seatUtilizationByDepartment: [],
  gradeDistributionLastPublishedTerm: [],
  programIntakeVersusApplications: [],
  actionQueue: {},
  upcomingCalendarDates: [],
  alerts: {
    sectionsOverCapacity: { count: 0 },
    offeringsWithoutInstructor: [],
    timetableClashes: [],
    registrationWindowsClosingWithin48Hours: [],
  },
  recentActivity: [],
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify({ success: true, message: 'OK', data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter><AcademicDashboardPage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('academic dashboard', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders KPI and chart values, a data-derived legend, calendar events, and recent activity', async () => {
    fetchMock.mockResolvedValue(json({
      ...emptyDashboard,
      summary: { active_students: 41, seat_utilization_percent: 67 },
      registrationProgress: [{ registration_date: '2026-09-04', registrations: 12 }, { registration_date: '2026-09-05', registrations: 27 }],
      programIntakeVersusApplications: [
        { program: 'Computing', intake_seats: 80, applications: 60 },
        { program: 'Business', intake_seats: 40, applications: 50 },
      ],
      seatUtilizationByDepartment: [{ department: 'Engineering', utilization_percent: 75 }],
      gradeDistributionLastPublishedTerm: [{ letter_grade: 'A', grade_count: 9 }],
      actionQueue: { advisor_pending: 3 },
      upcomingCalendarDates: [
        { title: 'Later event', starts_at: '2026-10-10T09:00:00.000Z' },
        { title: 'Earlier event', starts_at: '2026-09-10T09:00:00.000Z' },
      ],
      recentActivity: [{ action: 'Published results', entity_type: 'Course', created_at: '2026-09-01T10:00:00.000Z' }],
    }));

    renderDashboard();

    expect(await screen.findByText('41')).toBeTruthy();
    expect(screen.getByText('67%')).toBeTruthy();
    expect(screen.getByText('Computing')).toBeTruthy();
    expect(screen.getByText('Business')).toBeTruthy();
    expect(screen.getByText('Engineering')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('Published results')).toBeTruthy();
    expect(screen.getByText('Earlier event').compareDocumentPosition(screen.getByText('Later event')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector('polyline')?.getAttribute('points')).not.toBe('');
    expect(screen.queryByText(/Wk\d|Computing · 44%|This term|Last term/)).toBeNull();
  });

  it('shows empty states for widgets when the API returns empty collections', async () => {
    fetchMock.mockResolvedValue(json(emptyDashboard));
    renderDashboard();

    expect(await screen.findByText('No KPI data is available.')).toBeTruthy();
    expect(screen.getByText('No registration trend data is available.')).toBeTruthy();
    expect(screen.getByText('No program intake data is available.')).toBeTruthy();
    expect(screen.getByText('No seat utilization data is available.')).toBeTruthy();
    expect(screen.getByText('No published grade data is available.')).toBeTruthy();
    expect(screen.getByText('No upcoming dates.')).toBeTruthy();
    expect(screen.getByText('No active alerts.')).toBeTruthy();
    expect(screen.getByText('No recent activity.')).toBeTruthy();
    expect(document.querySelector('polyline')).toBeNull();
  });

  it('shows an error state in every widget when the dashboard API fails', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      success: false,
      message: 'Dashboard API unavailable',
    }), { status: 500, headers: { 'Content-Type': 'application/json' } }));
    renderDashboard();

    await screen.findAllByText('Dashboard API unavailable');
    expect(screen.getAllByRole('alert')).toHaveLength(9);
    expect(screen.getAllByRole('button', { name: /Retry/ })).toHaveLength(9);
  });

  it('links capacity, missing-instructor, and timetable alerts to their fix screens', async () => {
    fetchMock.mockResolvedValue(json({
      ...emptyDashboard,
      alerts: {
        sectionsOverCapacity: { count: 2 },
        offeringsWithoutInstructor: [{ offering_id: 17, section_code: 'CS-101-A' }],
        timetableClashes: [{
          first_slot_id: 6,
          second_slot_id: 9,
          day_of_week: 'MONDAY',
          start_time: '09:00',
          end_time: '10:00',
        }],
        registrationWindowsClosingWithin48Hours: [],
      },
    }));
    renderDashboard();

    const capacityLink = await screen.findByRole('link', { name: 'Fix section capacity' });
    const instructorLink = screen.getByRole('link', { name: 'Assign instructor' });
    const timetableLink = screen.getByRole('link', { name: 'Fix timetable' });
    expect(capacityLink.getAttribute('href')).toBe('/admin/academic/sections');
    expect(instructorLink.getAttribute('href')).toBe('/admin/academic/instructors');
    expect(timetableLink.getAttribute('href')).toBe('/admin/academic/timetable');
  });

  it('does not contain fixed year or week labels in the dashboard source', () => {
    const source = readFileSync(resolve('src/admin/academic/AcademicDashboardPage.tsx'), 'utf8');
    expect(source).not.toMatch(/\b(?:19|20)\d{2}\b|\b(?:wk|week)\s*\d+\b/i);
  });

  it('keeps academic sidebar badges connected to the badges API', async () => {
    fetchMock.mockImplementation(async (input) => {
      const pathname = new URL(String(input), window.location.origin).pathname;
      if (pathname.endsWith('/admin/me')) {
        return json({
          user: { id: 8, name: 'Dashboard Admin', email: 'admin@example.test', phone: null, role: 'SUPER_ADMIN', avatarUrl: null, version: 1 },
          profile: { avatarUrl: null },
          linkedRecords: { administrationAccount: null, employee: null },
        });
      }
      if (pathname.endsWith('/admin/academic/sidebar-badges')) {
        return json({ pendingAddDropRequests: 7 });
      }
      if (pathname.endsWith('/admin/hr/notifications')) return json([]);
      if (pathname.endsWith('/admin/access-control/me/permissions')) return json({});
      return json([]);
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={client}>
        <Provider store={store}>
          <MemoryRouter initialEntries={['/admin/academic/sections']}>
            <Routes>
              <Route path="/admin/*" element={<AdminLayout />}>
                <Route path="academic/sections" element={<p>Dashboard route</p>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </Provider>
      </QueryClientProvider>,
    );

    const registrationGroups = await screen.findAllByRole('button', { name: 'Students and Registration' });
    fireEvent.click(registrationGroups[registrationGroups.length - 1]);
    const addDropLink = await screen.findByRole('link', { name: /Add\/Drop Requests/ });
    await waitFor(() => expect(within(addDropLink).getByText('7')).toBeTruthy());
    expect(screen.getByText('Dashboard route')).toBeTruthy();
  });
});
