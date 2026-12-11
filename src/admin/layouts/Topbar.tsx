import { useEffect, useRef, type ReactNode } from 'react';
import { Bell, ChevronRight, Home, Menu, Moon, Search, Sun, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { paths } from '@/routes/paths';

interface TopbarProps {
  breadcrumbLabel?: string;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileNavigation: () => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onOpenSearch: () => void;
  notificationCount: number;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
  onCloseNotifications: () => void;
  notificationContent: ReactNode;
  initials: string;
  isDark: boolean;
  onToggleTheme: () => void;
  profileControl?: ReactNode;
  trailingContent?: ReactNode;
}

export function Topbar({
  breadcrumbLabel,
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileNavigation,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  onOpenSearch,
  notificationCount,
  notificationsOpen,
  onToggleNotifications,
  onCloseNotifications,
  notificationContent,
  initials,
  isDark,
  onToggleTheme,
  profileControl,
  trailingContent,
}: TopbarProps) {
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!notificationRef.current?.contains(event.target as Node)) onCloseNotifications();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseNotifications();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notificationsOpen, onCloseNotifications]);

  return (
    <header className="nb-topbar nb-topbar-layout">
      <div className="nb-topbar-leading">
        <button type="button" onClick={onOpenMobileNavigation} className="nb-topbar-toggle nb-topbar-mobile-toggle" aria-label="Open navigation" title="Open navigation"><Menu className="size-4" /></button>
        {breadcrumbLabel ? (
          <nav className="nb-topbar-breadcrumbs" aria-label="Breadcrumb">
            <Link to={paths.admin.dashboard} aria-label="Home"><Home className="size-4" /></Link>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            <span aria-current="page">{breadcrumbLabel}</span>
          </nav>
        ) : null}
      </div>

      <form className="nb-topbar-search" role="search" onSubmit={(event) => { event.preventDefault(); onSearchSubmit(); }}>
        <Search className="nb-topbar-search-icon" aria-hidden="true" />
        <input
          type="text"
          aria-label="Search"
          placeholder="Search anything..."
          value={searchValue}
          onFocus={onOpenSearch}
          onChange={(event) => {
            onSearchChange(event.target.value);
            onOpenSearch();
          }}
        />
        <kbd>Ctrl K</kbd>
      </form>

      <div className="nb-topbar-actions">
        {trailingContent}
        <button
          type="button"
          onClick={onToggleTheme}
          className="nb-topbar-icon nb-topbar-theme-toggle"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
        >
          {isDark ? <Sun className="size-[17px]" /> : <Moon className="size-[17px]" />}
        </button>
        <div ref={notificationRef} className="nb-topbar-notifications">
          <button type="button" onClick={onToggleNotifications} className="nb-topbar-icon" aria-label="Notifications" aria-expanded={notificationsOpen}>
            <Bell className="size-[17px]" />
            {notificationCount > 0 ? <span className="nb-notification-dot" /> : null}
          </button>
          {notificationsOpen ? (
            <div className="nb-notification-popover">
              <div className="mb-3 flex items-center justify-between">
                <p className="nb-notification-header">Notifications</p>
                {notificationCount > 0 ? <span className="nb-sidebar-count">{notificationCount}</span> : null}
              </div>
              {notificationContent}
            </div>
          ) : null}
        </div>
        {profileControl ?? (
          <Link to="/admin/profile" className="nb-topbar-profile" aria-label="My profile">
            <span className="nb-topbar-avatar">{initials || <UserRound className="size-4" />}</span>
          </Link>
        )}
      </div>
    </header>
  );
}
