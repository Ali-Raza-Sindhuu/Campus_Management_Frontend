import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { BookOpen, GraduationCap, Users } from 'lucide-react';
import { sidebarCatalog, type NavSection } from '@/config/sidebarCatalog';
import { ADMIN_PAGE_REGISTRY } from '@/admin/access/adminAccess';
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
    children: [
      {
        id: 'programs',
        kind: 'link',
        label: 'Programs',
        path: '/admin/academic/programs',
        icon: BookOpen,
      },
      {
        id: 'courses',
        kind: 'link',
        label: 'Courses',
        path: '/admin/academic/courses',
        icon: BookOpen,
      },
    ],
  }],
}];

const nestedAcademicNav: NavSection[] = [{
  key: 'academic',
  items: [{
    id: 'academic-module',
    kind: 'group',
    label: 'Academic',
    icon: GraduationCap,
    children: [
      {
        id: 'program-setup',
        kind: 'group',
        label: 'Program setup',
        icon: BookOpen,
        children: [
          { id: 'programs', kind: 'link', label: 'Programs', path: '/admin/academic/programs', icon: BookOpen },
          { id: 'program-details', kind: 'link', label: 'Program details', path: '/admin/academic/program-details', icon: BookOpen },
        ],
      },
      {
        id: 'course-setup',
        kind: 'group',
        label: 'Course setup',
        icon: BookOpen,
        children: [
          { id: 'courses', kind: 'link', label: 'Courses', path: '/admin/academic/courses', icon: BookOpen },
          { id: 'course-details', kind: 'link', label: 'Course details', path: '/admin/academic/course-details', icon: BookOpen },
        ],
      },
    ],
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
    expect(container.querySelector('.nb-app-rail')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Collapse sidebar' })).toBeNull();
    expect(screen.getByText('Academic')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Programs' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByLabelText('Filter navigation')).toBeTruthy();
    expect(screen.getByText('Academic term selector')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull();
  });

  it('opens unified search and supports arrow-key selection', () => {
    render(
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

    fireEvent.focus(screen.getByRole('textbox', { name: 'Search' }));
    const dialog = screen.getByRole('dialog', { name: 'Search modules and pages' });
    const input = screen.getByRole('textbox', { name: 'Search modules and pages' });
    const options = within(dialog).getAllByRole('option');
    expect(dialog).toBeTruthy();
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[1].getAttribute('aria-selected')).toBe('true');
  });

  it('flattens nested groups to one navigation level', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/admin/academic/programs']}>
        <AdminPortalShell
          navGroups={nestedAcademicNav}
          user={null}
          pendingApplications={0}
          notificationContent={null}
          onLogout={vi.fn()}
        >
          <div>Programs page</div>
        </AdminPortalShell>
      </MemoryRouter>,
    );

    expect(screen.getByText('Program setup')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Program details' })).toBeTruthy();
    expect(screen.getByText('Course setup')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Course details' })).toBeTruthy();
    expect(container.querySelector('.nb-sidebar-group')).toBeNull();
  });

  it('keeps the unified sidebar permanently expanded', () => {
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

    expect(container.querySelector('.nb-sidebar-panel')).not.toBeNull();
    expect(container.querySelector('.nb-app-rail')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Collapse sidebar' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Programs' })).toBeTruthy();
  });

  it('allows only one expandable module group open at a time and restores active parent on direct URL load', () => {
    const twoModuleNav: NavSection[] = [
      {
        key: 'ops',
        groupLabel: 'CORE UNIVERSITY OPERATIONS',
        items: [
          {
            id: 'admission-module',
            kind: 'group',
            label: 'Admission Module',
            icon: Users,
            children: [
              { id: 'applicants', kind: 'link', label: 'Applicants', path: '/admin/admission/applicants', icon: BookOpen },
            ],
          },
          {
            id: 'academic-module',
            kind: 'group',
            label: 'Academic Module',
            icon: GraduationCap,
            children: [
              { id: 'programs', kind: 'link', label: 'Programs', path: '/admin/academic/programs', icon: BookOpen },
            ],
          },
        ],
      },
    ];

    render(
      <MemoryRouter initialEntries={['/admin/academic/programs']}>
        <AdminPortalShell
          navGroups={twoModuleNav}
          user={null}
          pendingApplications={0}
          notificationContent={null}
          onLogout={vi.fn()}
        >
          <div>Programs page</div>
        </AdminPortalShell>
      </MemoryRouter>,
    );

    const admissionTrigger = screen.getByRole('button', { name: 'Admission Module' });
    const academicTrigger = screen.getByRole('button', { name: 'Academic Module' });

    expect(academicTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(admissionTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('link', { name: 'Programs' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Applicants' })).toBeNull();

    fireEvent.click(admissionTrigger);
    expect(admissionTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(academicTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('link', { name: 'Applicants' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Programs' })).toBeNull();
  });

  it('organizes sidebarCatalog in the approved module order without duplicate module dashboards while preserving permissions', () => {
    const moduleLabels = sidebarCatalog.flatMap((section) => section.items.map((item) => item.label));
    expect(moduleLabels).toEqual([
      'Application Workspace',
      'Admission Module',
      'SIS Module',
      'Academic Module',
      'Student Portal & LMS',
      'Teacher Portal & LMS',
      'Finance',
      'HRMS',
      'Campus Administration',
      'Library Management',
      'Hostel Management',
      'Transport Management',
      'Reports & Insights',
      'Security & Access',
    ]);

    const collectLinks = (items: NavSection['items']): string[] => items.flatMap((item) =>
      item.kind === 'link' ? [item.path] : collectLinks(item.children));
    const sidebarPaths = sidebarCatalog.flatMap((section) => collectLinks(section.items));

    expect(sidebarPaths).toContain('/admin/dashboard');
    expect(sidebarPaths).not.toContain('/admin/academic/dashboard');
    expect(sidebarPaths).not.toContain('/admin/admission');
    expect(sidebarPaths).not.toContain('/admin/sis');
    expect(sidebarPaths).not.toContain('/admin/administration');
    expect(sidebarPaths).not.toContain('/admin/library');
    expect(sidebarPaths).not.toContain('/admin/hostel');
    expect(sidebarPaths).not.toContain('/admin/transport');
    expect(sidebarPaths).not.toContain('/admin/finance');
    expect(sidebarPaths).not.toContain('/admin/hrms');
    expect(sidebarPaths).not.toContain('/admin/student-lms');
    expect(sidebarPaths).not.toContain('/admin/teacher-lms');

    const registryPaths = new Set(ADMIN_PAGE_REGISTRY.map((page) => page.path));
    for (const preservedPath of [
      '/admin/academic/dashboard',
      '/admin/admission',
      '/admin/sis',
      '/admin/administration',
      '/admin/library',
      '/admin/hostel',
      '/admin/transport',
      '/admin/finance',
      '/admin/hrms',
      '/admin/student-lms',
      '/admin/teacher-lms',
    ]) {
      expect(registryPaths.has(preservedPath)).toBe(true);
    }
  });
});
