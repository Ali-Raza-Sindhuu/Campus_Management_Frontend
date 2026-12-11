import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Topbar } from './Topbar';

describe('Topbar', () => {
  afterEach(cleanup);

  it('renders search, theme, notifications, and avatar controls', () => {
    const onSearchChange = vi.fn();
    const onSearchSubmit = vi.fn();
    const onOpenSearch = vi.fn();
    const onOpenMobileNavigation = vi.fn();
    const onToggleNotifications = vi.fn();
    const onCloseNotifications = vi.fn();
    const onToggleTheme = vi.fn();
    const { container } = render(
      <MemoryRouter>
        <Topbar
          onOpenMobileNavigation={onOpenMobileNavigation}
          searchValue=""
          onSearchChange={onSearchChange}
          onSearchSubmit={onSearchSubmit}
          onOpenSearch={onOpenSearch}
          notificationCount={1}
          notificationsOpen={false}
          onToggleNotifications={onToggleNotifications}
          onCloseNotifications={onCloseNotifications}
          notificationContent={<p>New notifications</p>}
          initials="JD"
          isDark={false}
          onToggleTheme={onToggleTheme}
        />
      </MemoryRouter>,
    );

    expect(container.querySelector('.nb-topbar-layout')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /sidebar/i })).toBeNull();
    expect(screen.getByText('JD')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'Dashboard' } });
    fireEvent.submit(screen.getByRole('search'));
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(onSearchChange).toHaveBeenCalledWith('Dashboard');
    expect(onOpenSearch).toHaveBeenCalled();
    expect(onSearchSubmit).toHaveBeenCalledOnce();
    expect(onToggleNotifications).toHaveBeenCalledOnce();
    expect(onOpenMobileNavigation).toHaveBeenCalledOnce();
    expect(onToggleTheme).toHaveBeenCalledOnce();
  });
});
