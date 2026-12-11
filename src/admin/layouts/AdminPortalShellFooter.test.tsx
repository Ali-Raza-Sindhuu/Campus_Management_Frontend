import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AdminPortalShell } from './AdminPortalShell';

vi.mock('@/modules/academic/calendar/components/AcademicTermSelector', () => ({
  AcademicTermSelector: () => <div>Academic term selector</div>,
}));

describe('AdminPortalShell footer', () => {
  afterEach(cleanup);

  it('does not render the administration footer strip on admin pages', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/admin/profile']}>
        <AdminPortalShell
          navGroups={[]}
          user={null}
          pendingApplications={0}
          notificationContent={null}
          onLogout={vi.fn()}
        >
          <div>Profile page</div>
        </AdminPortalShell>
      </MemoryRouter>,
    );

    expect(container.querySelector('.nb-footer')).toBeNull();
    expect(screen.queryByText('NorthBridge University · Administration Desk')).toBeNull();
    expect(screen.queryByText('NorthBridge University Management System')).toBeNull();
  });
});
