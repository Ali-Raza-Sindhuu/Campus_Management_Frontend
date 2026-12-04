import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { BookOpen, GraduationCap } from 'lucide-react';
import type { NavSection } from '@/config/sidebarCatalog';
import { AdminPortalShell } from './AdminPortalShell';

vi.mock('@/modules/academic/calendar/components/AcademicTermSelector', () => ({
  AcademicTermSelector: () => <div>Academic term selector</div>,
}));

const academicNav: NavSection[] = [{
  key: 'academic',
  items: [{
    id: 'academic-module',
    kind: 'group',
    label: 'Academic',
    icon: GraduationCap,
    children: [{
      id: 'programs',
      kind: 'link',
      label: 'Programs',
      path: '/admin/academic/programs',
      icon: BookOpen,
    }],
  }],
}];

describe('AdminPortalShell', () => {
  afterEach(cleanup);

  it('keeps academic pages in the shared admin navigation shell', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/admin/academic/programs']}>
        <AdminPortalShell
          navGroups={academicNav}
          user={null}
          pendingApplications={0}
          notificationContent={null}
          onLogout={vi.fn()}
        >
          <div>Programs page</div>
        </AdminPortalShell>
      </MemoryRouter>,
    );

    expect(container.querySelector('.nb-admin-frame')?.hasAttribute('data-academic-shell')).toBe(false);
    expect(screen.getByRole('button', { name: 'Academic' })).toBeTruthy();
    expect(screen.getByLabelText('Filter navigation')).toBeTruthy();
    expect(screen.getByText('Academic term selector')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/admin/dashboard');
  });
});
