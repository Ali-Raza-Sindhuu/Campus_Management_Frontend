import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AcademicModulePage } from '@/admin/academic/AcademicModulePage';

describe('legacy academic screen compatibility', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true,
      message: 'Dashboard loaded',
      data: {
        summary: {},
        enrollmentByFaculty: [],
        registrationProgress: [],
        seatUtilizationByDepartment: [],
        gradeDistributionLastPublishedTerm: [],
        programIntakeVersusApplications: [],
        actionQueue: {},
        upcomingCalendarDates: [],
        alerts: {},
        recentActivity: [],
      },
    }), { headers: { 'Content-Type': 'application/json' } })));
  });

  it('loads the existing academic dashboard through the compatibility service', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/academic/dashboard']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/admin/academic/:resource" element={<AcademicModulePage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Academic Dashboard')).toBeTruthy());
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/admin/academic/dashboard'),
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    );
  });
});
