import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Topbar } from './Topbar';

describe('Topbar', () => {
  afterEach(cleanup);

  it('renders the breadcrumb, search, notifications, and avatar controls', () => {
    const onSearchChange = vi.fn();
    const onSearchSubmit = vi.fn();
    const onToggleSidebar = vi.fn();
    const onOpenMobileNavigation = vi.fn();
    const onToggleNotifications = vi.fn();
    const { container } = render(
      <MemoryRouter>
        <Topbar
          breadcrumbLabel="Dashboard"
          sidebarCollapsed={false}
          onToggleSidebar={onToggleSidebar}
          onOpenMobileNavigation={onOpenMobileNavigation}
          searchValue=""
          onSearchChange={onSearchChange}
          onSearchSubmit={onSearchSubmit}
          notificationCount={1}
          notificationsOpen={false}
          onToggleNotifications={onToggleNotifications}
          notificationContent={<p>New notifications</p>}
          initials="JD"
        />
      </MemoryRouter>,
    );

    expect(container.querySelector('.nb-topbar-layout')).not.toBeNull();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toContain('Dashboard');
    expect(screen.getByText('JD')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'Dashboard' } });
    fireEvent.submit(screen.getByRole('search'));
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(onSearchChange).toHaveBeenCalledWith('Dashboard');
    expect(onSearchSubmit).toHaveBeenCalledOnce();
    expect(onToggleNotifications).toHaveBeenCalledOnce();
    expect(onToggleSidebar).toHaveBeenCalledOnce();
    expect(onOpenMobileNavigation).toHaveBeenCalledOnce();
  });
});
