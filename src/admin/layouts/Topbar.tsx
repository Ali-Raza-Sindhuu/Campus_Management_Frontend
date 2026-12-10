import type { ReactNode } from 'react';
import { Bell, ChevronRight, Home, Menu, PanelLeftClose, PanelLeftOpen, Search, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { paths } from '@/routes/paths';

interface TopbarProps {
  breadcrumbLabel: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileNavigation: () => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  notificationCount: number;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
  notificationContent: ReactNode;
  initials: string;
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
  notificationCount,
  notificationsOpen,
  onToggleNotifications,
  notificationContent,
  initials,
  profileControl,
  trailingContent,
}: TopbarProps) {
  return (
    <header className="nb-topbar nb-topbar-layout">
      <div className="nb-topbar-leading">
        <button
          type="button"
          onClick={onOpenMobileNavigation}
          className="nb-topbar-toggle nb-topbar-mobile-toggle"
          aria-label="Open navigation"
          title="Open navigation"
        >
          <Menu className="size-4" />
        </button>
        <button
          type="button"
          onClick={onToggleSidebar}
          className="nb-topbar-toggle nb-topbar-desktop-toggle"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
        <nav className="nb-topbar-breadcrumbs" aria-label="Breadcrumb">
          <Link to={paths.admin.dashboard} aria-label="Home"><Home className="size-4" /></Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span aria-current="page">{breadcrumbLabel}</span>
        </nav>
      </div>

      <form className="nb-topbar-search" role="search" onSubmit={(event) => { event.preventDefault(); onSearchSubmit(); }}>
        <Search className="nb-topbar-search-icon" aria-hidden="true" />
        <input
          type="text"
          aria-label="Search"
          placeholder="Search anything..."
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <kbd>Ctrl K</kbd>
      </form>

      <div className="nb-topbar-actions">
        {trailingContent}
        <div className="nb-topbar-notifications">
          <button type="button" onClick={onToggleNotifications} className="nb-topbar-icon" aria-label="Notifications" aria-expanded={notificationsOpen}>
            <Bell className="size-[17px]" />
            {notificationCount > 0 ? <span className="nb-notification-dot" /> : null}
          </button>
          {notificationsOpen ? (
            <div className="nb-notification-popover">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">Notifications</p>
                {notificationCount > 0 ? <span className="nb-sidebar-count">{notificationCount}</span> : null}
              </div>
              {notificationContent}
            </div>
          ) : null}
        </div>
        {profileControl ?? (
          <button type="button" className="nb-topbar-profile" aria-label="My profile">
            <span className="nb-topbar-avatar">{initials || <UserRound className="size-4" />}</span>
          </button>
        )}
      </div>
    </header>
  );
}
