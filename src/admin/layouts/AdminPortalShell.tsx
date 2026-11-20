import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Command,
  FileBarChart2,
  Sun,
  Moon,
  GraduationCap,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Settings2,
  ShieldCheck,
  X,
  BriefcaseBusiness,
  Landmark,
  Building2,
  Library,
  BedDouble,
  Bus,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { NavItem, NavSection } from '@/config/sidebarCatalog';
import { paths } from '@/routes/paths';
import type { CurrentUser } from '@/services/authService';
import { type AdminRole } from '@/admin/access/adminAccess';
import { useTheme } from '@/lib/theme-provider';
import '@/admin/styles/admin.css';
import '@/admin/styles/admin-shell.css';

interface AdminPortalShellProps {
  navGroups: NavSection[];
  user: CurrentUser | null;
  userError?: string;
  pendingApplications: number;
  notificationContent: ReactNode;
  onLogout: () => void | Promise<void>;
  activeRole: AdminRole;
  onRoleChange: (role: AdminRole) => void;
  children: ReactNode;
}

type FlatLink = { label: string; path: string; section: string };

function flattenLinks(items: NavItem[], section: string): FlatLink[] {
  return items.flatMap((item) => item.kind === 'link'
    ? [{ label: item.label, path: item.path, section }]
    : flattenLinks(item.children, section));
}

function hasActiveChild(items: NavItem[], pathname: string): boolean {
  return items.some((item) => item.kind === 'link'
    ? pathname === item.path || (item.path !== '/admin' && item.path !== '/admin/dashboard' && pathname.startsWith(`${item.path}/`))
    : hasActiveChild(item.children, pathname));
}

function filterItems(items: NavItem[], query: string): NavItem[] {
  if (!query) return items;
  return items.flatMap<NavItem>((item) => {
    if (item.kind === 'link') return item.label.toLowerCase().includes(query) ? [item] : [];
    const children = filterItems(item.children, query);
    return item.label.toLowerCase().includes(query) || children.length ? [{ ...item, children }] : [];
  });
}

function firstPath(items: NavItem[]): string | undefined {
  for (const item of items) {
    if (item.kind === 'link') return item.path;
    const nested = firstPath(item.children);
    if (nested) return nested;
  }
  return undefined;
}

function getPageTitle(sections: NavSection[], pathname: string): string {
  const links = sections.flatMap((section) => flattenLinks(section.items, section.groupLabel ?? section.key));
  return links.filter((link) => pathname === link.path || pathname.startsWith(`${link.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.label ?? 'Dashboard';
}

function SidebarItems({ items, depth = 0, onNavigate }: { items: NavItem[]; depth?: number; onNavigate: () => void }) {
  const location = useLocation();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="nb-sidebar-items">
      {items.map((item) => {
        if (item.kind === 'link') {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/' || item.path === paths.admin.dashboard || item.path === paths.admin.root || item.path === paths.admin.campusErp || item.path === paths.admin.hrms}
              onClick={onNavigate}
              className={({ isActive }) => `nb-sidebar-link ${depth ? 'nb-sidebar-link-nested' : ''} ${isActive ? 'is-active' : ''}`}
            >
              {Icon ? <Icon className="size-4 shrink-0" /> : <span className="size-4 shrink-0" />}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.count ? <span className="nb-sidebar-count">{item.count}</span> : null}
              {item.badge ? <span className="nb-sidebar-badge">{item.badge}</span> : null}
            </NavLink>
          );
        }

        const Icon = item.icon;
        const isActive = hasActiveChild(item.children, location.pathname);
        const open = expanded[item.id] ?? isActive;
        return (
          <div key={item.id} className="nb-sidebar-group">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExpanded((current) => ({ ...current, [item.id]: !open }))}
              className={`nb-sidebar-group-trigger ${isActive ? 'is-active' : ''} ${depth ? 'nb-sidebar-link-nested' : ''}`}
            >
              {Icon ? <Icon className="size-4 shrink-0" /> : <span className="size-4 shrink-0" />}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {open ? <ChevronDown className="size-3.5 shrink-0" /> : <ChevronRight className="size-3.5 shrink-0" />}
            </button>
            {open ? <div className="nb-sidebar-children"><SidebarItems items={item.children} depth={depth + 1} onNavigate={onNavigate} /></div> : null}
          </div>
        );
      })}
    </div>
  );
}

function getDockIcon(item: NavItem) {
  if (item.id === 'dashboard') return Home;
  if (item.id === 'campus-erp') return GraduationCap;
  if (item.id === 'hrms') return BriefcaseBusiness;
  if (item.id === 'finance') return Landmark;
  if (item.id === 'administration') return Building2;
  if (item.id === 'library-management') return Library;
  if (item.id === 'hostel-management') return BedDouble;
  if (item.id === 'transport-management') return Bus;
  if (item.id === 'student-portal') return GraduationCap;
  if (item.id === 'teacher-portal') return BookOpen;
  if (item.id === 'reports') return FileBarChart2;
  if (item.id === 'access-control') return ShieldCheck;
  return item.icon ?? LayoutGrid;
}

const SIDEBAR_COLLAPSED_KEY = 'northbridge-admin-sidebar-collapsed';

function readSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AdminPortalShell({ navGroups, user, userError, pendingApplications, notificationContent, activeRole, onLogout, children }: AdminPortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => readSidebarCollapsed());
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);
  const [hoveredDockId, setHoveredDockId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');
  const commandInputRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme, setPreference } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const toggleDarkMode = () => setPreference(isDark ? 'light' : 'dark');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const [institutionName, setInstitutionName] = useState(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem('northbridge-campus-erp-standalone-v1') || 'null');
      return stored?.institution?.name || 'NorthBridge University';
    } catch {
      return 'NorthBridge University';
    }
  });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const refreshInstitutionName = () => {
      try {
        const stored = JSON.parse(window.localStorage.getItem('northbridge-campus-erp-standalone-v1') || 'null');
        setInstitutionName(stored?.institution?.name || 'NorthBridge University');
      } catch {
        setInstitutionName('NorthBridge University');
      }
    };
    window.addEventListener('northbridge-institution-profile-updated', refreshInstitutionName);
    window.addEventListener('storage', refreshInstitutionName);
    return () => {
      window.removeEventListener('northbridge-institution-profile-updated', refreshInstitutionName);
      window.removeEventListener('storage', refreshInstitutionName);
    };
  }, []);

  const rootItems = useMemo(() => navGroups.flatMap((section) => section.items), [navGroups]);
  const activeRoot = rootItems.find((item) => item.kind === 'link'
    ? location.pathname === item.path || (item.path !== paths.admin.dashboard && location.pathname.startsWith(`${item.path}/`))
    : hasActiveChild(item.children, location.pathname)) ?? rootItems[0];
  const activeRootLabel = activeRoot?.label ?? 'Workspace';
  const sidebarItems = activeRoot?.kind === 'group' ? activeRoot.children : activeRoot ? [activeRoot] : [];
  const title = getPageTitle(navGroups, location.pathname);
  const links = useMemo(() => navGroups.flatMap((section) => flattenLinks(section.items, section.groupLabel ?? section.key)), [navGroups]);
  const matches = commandSearch.trim()
    ? links.filter((link) => `${link.label} ${link.section}`.toLowerCase().includes(commandSearch.trim().toLowerCase())).slice(0, 12)
    : links.slice(0, 8);
  const displayName = user?.name ?? 'System Administrator';
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const dock = rootItems;

  useEffect(() => {
    try { window.localStorage.setItem('northbridge-admin-theme', isDark ? 'dark' : 'light'); } catch { /* storage may be unavailable */ }
  }, [isDark]);

  useEffect(() => {
    if (searchOpen) window.requestAnimationFrame(() => commandInputRef.current?.focus());
  }, [searchOpen]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandSearch('');
        setSearchOpen((open) => !open);
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const sidebarPanel = (
    <div className="nb-sidebar-panel">
      <div className="nb-sidebar-heading">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700"><BookOpen className="size-4" /></div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-800">{activeRootLabel}</p>
            <p className="truncate text-[10px] text-slate-400">{institutionName}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setSidebarCollapsed(true)} className="nb-collapse-button hidden lg:grid" aria-label="Collapse sidebar" title="Collapse sidebar">
            <PanelLeftClose className="size-4" />
          </button>
          <button type="button" onClick={() => setMobileOpen(false)} className="nb-mobile-close lg:hidden" aria-label="Close navigation" title="Close navigation"><X className="size-4" /></button>
        </div>
      </div>

      <div className="nb-sidebar-search">
        <Search className="size-3.5 shrink-0 text-slate-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter navigation" aria-label="Filter navigation" />
        {search ? <button type="button" onClick={() => setSearch('')} aria-label="Clear navigation filter"><X className="size-3.5" /></button> : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-3">
        {activeRoot?.kind === 'group' ? (
          <>
            <p className="nb-sidebar-section-label">{activeRoot.label} workspace</p>
            <SidebarItems items={filterItems(sidebarItems, search.trim().toLowerCase())} onNavigate={() => setMobileOpen(false)} />
          </>
        ) : (
          <>
            <p className="nb-sidebar-section-label">Workspace</p>
            <SidebarItems items={filterItems(sidebarItems, search.trim().toLowerCase())} onNavigate={() => setMobileOpen(false)} />
            <div className="nb-sidebar-note">
              <Settings2 className="size-4" />
              <span>Use the app rail to switch between university workspaces.</span>
            </div>
          </>
        )}
      </div>

      <div className="nb-sidebar-user">
        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">{initials || 'SA'}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-slate-800">{displayName}</p>
          <p className="truncate text-[10px] text-slate-400">{user?.email ?? 'admin@northbridge.edu'}</p>
        </div>
        <button type="button" onClick={() => void onLogout()} title="Sign out" aria-label="Sign out" className="nb-icon-button"><LogOut className="size-4" /></button>
      </div>
    </div>
  );

  return (
    <div className={`admin-theme nb-admin-frame ${isDark ? 'nb-dark-mode' : ''}`} data-theme={isDark ? 'dark' : 'light'}>
      {mobileOpen ? <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="nb-mobile-backdrop lg:hidden" /> : null}

      <div className={`nb-navigation ${mobileOpen ? 'is-mobile-open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
        <aside className="nb-app-rail">
          <button type="button" className="nb-brand-mark" title={institutionName} onClick={() => navigate(paths.admin.dashboard)}>
            <GraduationCap className="size-5" />
          </button>
          <div className="nb-rail-divider" />
          <div className="nb-rail-items">
            {dock.map((item) => {
              const Icon = getDockIcon(item);
              const isActive = item.kind === 'link'
                ? location.pathname === item.path || (item.path !== paths.admin.dashboard && location.pathname.startsWith(`${item.path}/`))
                : hasActiveChild(item.children, location.pathname);
              const target = item.kind === 'link' ? item.path : firstPath(item.children);
              return (
                <div key={item.id} className="nb-rail-entry" onMouseEnter={() => setHoveredDockId(item.id)} onMouseLeave={() => setHoveredDockId(null)}>
                  <button
                    type="button"
                    title={item.label}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => { if (target) navigate(target); setSearch(''); setMobileOpen(false); }}
                    className={`nb-rail-item ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon className="size-[19px]" />
                    <span>{item.shortLabel ?? item.label}</span>
                  </button>
                  {sidebarCollapsed && hoveredDockId === item.id && item.kind === 'group' ? (
                    <div className="nb-rail-flyout" onMouseEnter={() => setHoveredDockId(item.id)}>
                      <div className="nb-rail-flyout-heading">{item.label}</div>
                      <div className="nb-rail-flyout-content"><SidebarItems items={item.children} onNavigate={() => { setMobileOpen(false); setHoveredDockId(null); }} /></div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="nb-rail-bottom">
            <button type="button" title="All workspaces" aria-label="All workspaces" onClick={() => navigate(paths.admin.dashboard)} className="nb-rail-item"><LayoutGrid className="size-[18px]" /><span>All apps</span></button>
            <div className="nb-rail-avatar">{initials || 'SA'}</div>
          </div>
        </aside>
        {sidebarPanel}
      </div>

      <div className="nb-main-column">
        <header className="nb-topbar">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="nb-mobile-menu lg:hidden"
            aria-label="Open navigation"
            title="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((val) => !val)}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="nb-breadcrumb"><span>NorthBridge</span><ChevronRight className="size-3" /><span>{activeRootLabel}</span><ChevronRight className="size-3" /><span className="text-slate-700">{title}</span></div>
            <h1 className="nb-page-title">{title}</h1>
          </div>

          <button type="button" className="nb-global-search-trigger" onClick={() => { setCommandSearch(''); setSearchOpen(true); }} aria-label="Open page search">
            <Search className="size-4 shrink-0" />
            <span>Search modules and pages...</span>
            <kbd><Command className="size-3" /> K</kbd>
          </button>

          <div className="nb-accessor-badge" title={`Access role: ${activeRole.replaceAll('_', ' ')}`}>
            <ShieldCheck className="size-4" />
            <span>{activeRole.replaceAll('_', ' ')}</span>
          </div>

          <button type="button" className="nb-topbar-icon" onClick={toggleDarkMode} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} title={isDark ? 'Light mode' : 'Dark mode'}>
            {isDark ? <Sun className="size-[17px]" /> : <Moon className="size-[17px]" />}
          </button>

          <div className="relative">
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="nb-topbar-icon" aria-label="Notifications">
              <Bell className="size-[17px]" />
              {pendingApplications > 0 ? <span className="nb-notification-dot" /> : null}
            </button>
            {notificationsOpen ? <div className="nb-notification-popover"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Notifications</p>{pendingApplications > 0 ? <span className="nb-sidebar-count">{pendingApplications}</span> : null}</div>{notificationContent}</div> : null}
          </div>

          <button type="button" onClick={() => navigate('/admin/profile')} className="nb-topbar-profile rounded-xl text-left transition hover:bg-slate-50" aria-label="Open my profile" title="My profile"><div className="nb-profile-avatar">{initials || 'SA'}</div><div className="hidden min-w-0 xl:block"><p className="max-w-32 truncate text-[11px] font-semibold text-slate-800">{displayName}</p><p className="text-[10px] text-slate-400">{activeRole.replaceAll('_', ' ')}</p></div></button>
        </header>

        {userError ? <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">{userError}</div> : null}
        <main className="nb-content-scroll">
          <div className="nb-content-wrap"><div className="admin-shell min-w-0">{children}</div>
            <footer className="nb-footer"><span>{institutionName} · Administration Desk</span><span>NorthBridge University Management System</span></footer>
          </div>
        </main>
      </div>
      {searchOpen ? (
        <div className="nb-command-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="nb-command-dialog" role="dialog" aria-modal="true" aria-label="Search modules and pages">
            <div className="nb-command-input-wrap">
              <Search className="size-5 shrink-0" />
              <input ref={commandInputRef} value={commandSearch} onChange={(event) => setCommandSearch(event.target.value)} placeholder="Search modules, pages and actions..." onKeyDown={(event) => { if (event.key === 'Enter' && matches[0]) { navigate(matches[0].path); setSearchOpen(false); setCommandSearch(''); } }} />
              <kbd>ESC</kbd>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search"><X className="size-4" /></button>
            </div>
            <div className="nb-command-results">
              <p className="nb-command-caption">{commandSearch.trim() ? 'Search results' : 'Quick access'}</p>
              {matches.length ? matches.map((match) => (
                <button key={match.path} type="button" onClick={() => { navigate(match.path); setSearchOpen(false); setCommandSearch(''); setMobileOpen(false); }}>
                  <span className="nb-command-result-icon"><LayoutGrid className="size-4" /></span>
                  <span className="min-w-0 flex-1"><strong>{match.label}</strong><small>{match.section}</small></span>
                  <ChevronRight className="size-4" />
                </button>
              )) : <div className="nb-command-empty">No matching modules or pages found.</div>}
            </div>
            <footer className="nb-command-footer"><span>Navigate to any workspace page</span><span><kbd>↑</kbd> <kbd>↓</kbd> Select <kbd>↵</kbd> Open</span></footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}
