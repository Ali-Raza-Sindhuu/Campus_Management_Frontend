import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileBarChart2,
  GraduationCap,
  Home,
  LayoutGrid,
  LogOut,
  LogOutIcon,
  Search,
  School,
  ClipboardList,
  Settings2,
  SettingsIcon,
  ShieldCheck,
  UserRound,
  UserIcon,
  X,
  BriefcaseBusiness,
  Landmark,
  Building2,
  Library,
  BedDouble,
  Bus,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { NavItem, NavSection } from '@/config/sidebarCatalog';
import { paths } from '@/routes/paths';
import type { CurrentUser } from '@/services/authService';
import { AcademicTermSelector } from '@/modules/academic/calendar/components/AcademicTermSelector';
import { Topbar } from '@/admin/layouts/Topbar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import '@/admin/styles/admin.css';
import '@/admin/styles/admin-shell.css';

interface AdminPortalShellProps {
  navGroups: NavSection[];
  user: CurrentUser | null;
  userError?: string;
  pendingApplications: number;
  notificationContent: ReactNode;
  onLogout: () => void | Promise<void>;
  children: ReactNode;
}

type FlatLink = { label: string; path: string; section: string };

const ADMIN_MODULES = [
  { id: 'academic', label: 'Academic', path: paths.admin.academic.dashboard, icon: School },
  { id: 'admission', label: 'Admission', path: paths.admin.admission.cycles, icon: ClipboardList },
  { id: 'sis', label: 'Student Information System', path: paths.admin.sis.dashboard, icon: Users },
] as const;

function moduleForPath(pathname: string): typeof ADMIN_MODULES[number]['id'] | null {
  if (pathname.startsWith('/admin/academic')) return 'academic';
  if (pathname.startsWith('/admin/admission') || pathname.startsWith('/admin/admissions')) return 'admission';
  if (pathname.startsWith('/admin/sis')) return 'sis';
  return null;
}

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

function simplifySingleChildGroups(items: NavItem[]): NavItem[] {
  return items.reduce<NavItem[]>((simplified, item) => {
    if (item.kind === 'link') {
      simplified.push(item);
      return simplified;
    }

    const children = simplifySingleChildGroups(item.children);
    if (children.length !== 1) {
      simplified.push({ ...item, children });
      return simplified;
    }

    const [child] = children;
    simplified.push(child.kind === 'link'
      ? { ...child, id: item.id, label: item.label, icon: item.icon ?? child.icon }
      : child);
    return simplified;
  }, []);
}

function filterItems(items: NavItem[], query: string): NavItem[] {
  if (!query) return items;
  return items.flatMap<NavItem>((item) => {
    if (item.kind === 'link') return item.label.toLowerCase().includes(query) ? [item] : [];
    const children = filterItems(item.children, query);
    return item.label.toLowerCase().includes(query) || children.length ? [{ ...item, children }] : [];
  });
}

function activeGroupsByDepth(items: NavItem[], pathname: string, depth = 0, groups: Record<number, string | null> = {}): Record<number, string | null> {
  for (const item of items) {
    if (item.kind === 'group' && hasActiveChild(item.children, pathname)) {
      groups[depth] = item.id;
      activeGroupsByDepth(item.children, pathname, depth + 1, groups);
    }
  }
  return groups;
}

function firstPath(items: NavItem[]): string | undefined {
  for (const item of items) {
    if (item.kind === 'link') return item.path;
    const nested = firstPath(item.children);
    if (nested) return nested;
  }
  return undefined;
}

function SidebarItems({
  items,
  depth = 0,
  onNavigate,
  expandedGroups,
  onToggleGroup,
}: {
  items: NavItem[];
  depth?: number;
  onNavigate: () => void;
  expandedGroups: Record<number, string | null>;
  onToggleGroup: (depth: number, id: string) => void;
}) {
  const location = useLocation();
  const displayItems = simplifySingleChildGroups(items);

  return (
    <div className="nb-sidebar-items">
      {displayItems.map((item) => {
        if (item.kind === 'link') {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/' || item.path === paths.admin.dashboard || item.path === paths.admin.root || item.path === paths.admin.campusErp || item.path === paths.admin.hrms}
              onClick={onNavigate}
              className={({ isActive }) => `nb-sidebar-link ${depth ? 'nb-sidebar-link-nested' : ''} ${item.id === 'admission-dashboard' || item.id === 'sis-dashboard' ? 'is-module-dashboard' : ''} ${isActive ? 'is-active' : ''}`}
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
        const expandedGroup = expandedGroups[depth] ?? null;
        const open = expandedGroup === item.id || (expandedGroup === null && isActive);
        return (
          <div key={item.id} className="nb-sidebar-group">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => onToggleGroup(depth, item.id)}
              className={`nb-sidebar-group-trigger ${isActive ? 'is-active' : ''} ${depth ? 'nb-sidebar-link-nested' : ''}`}
            >
              {Icon ? <Icon className="size-4 shrink-0" /> : <span className="size-4 shrink-0" />}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {open ? <ChevronDown className="size-3.5 shrink-0" /> : <ChevronRight className="size-3.5 shrink-0" />}
            </button>
            {open ? <div className="nb-sidebar-children"><SidebarItems items={item.children} depth={depth + 1} onNavigate={onNavigate} expandedGroups={expandedGroups} onToggleGroup={onToggleGroup} /></div> : null}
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

// Legacy shared admin shell retained for future reference. It is not rendered by AdminLayout.
export function AdminPortalShellLegacy({ navGroups, user, userError, pendingApplications, notificationContent, onLogout, children }: AdminPortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<number, string | null>>({});
  const [isDark, setIsDark] = useState(false);
  const [hoveredDockId, setHoveredDockId] = useState<string | null>(null);
  const [pinnedDockId, setPinnedDockId] = useState<string | null>(null);
  const [hoveredDockTop, setHoveredDockTop] = useState(12);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');
  const [selectedMatchIndex, setSelectedMatchIndex] = useState(0);
  const commandInputRef = useRef<HTMLInputElement>(null);
  const toggleDarkMode = () => setIsDark((current) => !current);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const institutionName = 'NorthBridge University';
  const navigate = useNavigate();
  const location = useLocation();
  const isAcademicArea = location.pathname.startsWith('/admin/academic');
  const isAdmissionArea = location.pathname.startsWith('/admin/admission') || location.pathname.startsWith('/admin/admissions');
  const isSisArea = location.pathname.startsWith('/admin/sis');
  const isHomePage = location.pathname === '/admin' || location.pathname === paths.admin.dashboard;
  const hideSecondarySidebar = isHomePage || location.pathname === '/admin/profile' || location.pathname === '/admin/settings';

  const rootItems = useMemo(() => navGroups.flatMap((section) => section.items), [navGroups]);
  const activeRoot = rootItems.find((item) => item.kind === 'link'
    ? location.pathname === item.path || (item.path !== paths.admin.dashboard && location.pathname.startsWith(`${item.path}/`))
    : hasActiveChild(item.children, location.pathname)) ?? rootItems[0];
  const activeRootLabel = activeRoot?.label ?? 'Workspace';
  const sidebarItems = activeRoot?.kind === 'group' ? activeRoot.children : activeRoot ? [activeRoot] : [];
  const links = useMemo(() => navGroups.flatMap((section) => flattenLinks(section.items, section.groupLabel ?? section.key)), [navGroups]);
  const matches = commandSearch.trim()
    ? links.filter((link) => `${link.label} ${link.section}`.toLowerCase().includes(commandSearch.trim().toLowerCase()))
    : links.slice(0, 5);
  const displayName = user?.name ?? '';
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const roleLabel = user?.role?.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ') ?? '';
  const dock = rootItems;
  const [lastModule, setLastModule] = useState<typeof ADMIN_MODULES[number]['id']>(() => {
    if (typeof window === 'undefined') return 'academic';
    const stored = window.localStorage.getItem('admin-last-module');
    return ADMIN_MODULES.some((item) => item.id === stored) ? stored as typeof ADMIN_MODULES[number]['id'] : 'academic';
  });
  const activeModule = moduleForPath(location.pathname) ?? lastModule;

  useEffect(() => {
    setExpandedGroups(activeGroupsByDepth(sidebarItems, location.pathname));
  }, [location.pathname, sidebarItems]);

  function toggleSidebarGroup(depth: number, id: string) {
    setExpandedGroups((current) => ({
      ...current,
      [depth]: current[depth] === id ? null : id,
    }));
  }

  useEffect(() => {
    const currentModule = moduleForPath(location.pathname);
    if (currentModule) {
      setLastModule(currentModule);
      window.localStorage.setItem('admin-last-module', currentModule);
    }
  }, [location.pathname]);

  function switchModule(moduleId: typeof ADMIN_MODULES[number]['id']) {
    const module = ADMIN_MODULES.find((item) => item.id === moduleId) ?? ADMIN_MODULES[0];
    setLastModule(module.id);
    window.localStorage.setItem('admin-last-module', module.id);
    navigate(module.path);
    setSearch('');
    setMobileOpen(false);
  }

  function openSearch() {
    setSearchOpen(true);
  }

  function navigateToMatch(index: number) {
    const match = matches[index];
    if (!match) return;
    navigate(match.path);
    setCommandSearch('');
    setSearchOpen(false);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (searchOpen) window.requestAnimationFrame(() => commandInputRef.current?.focus());
  }, [searchOpen]);

  useEffect(() => {
    setSelectedMatchIndex(0);
  }, [commandSearch]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const sidebarPanel = (
    <div className="nb-sidebar-panel">
      <div className="nb-sidebar-heading">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><ShieldCheck className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-slate-800">{institutionName}</p>
            <p className="truncate text-[10px] text-slate-400">{activeRootLabel}</p>
          </div>
          <button type="button" onClick={() => setSidebarCollapsed((value) => !value)} className="nb-sidebar-collapse" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}</button>
        </div>
      </div>

      <div className="px-3 pt-3">
        <label className="sr-only" htmlFor="admin-module-switcher">Current admin module</label>
        <div className="nb-role-switch w-full bg-slate-50">
          {(() => { const Icon = ADMIN_MODULES.find((item) => item.id === activeModule)?.icon ?? School; return <Icon className="size-3.5 shrink-0 text-primary" />; })()}
          <select id="admin-module-switcher" value={activeModule} onChange={(event) => switchModule(event.target.value as typeof ADMIN_MODULES[number]['id'])} aria-label="Switch admin module">
            {ADMIN_MODULES.map((module) => <option key={module.id} value={module.id}>{module.label}</option>)}
          </select>
        </div>
      </div>

      <div className="nb-sidebar-search">
        <Search className="size-3.5 shrink-0 text-slate-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" aria-label="Filter navigation" />
        {search ? <button type="button" onClick={() => setSearch('')} aria-label="Clear navigation filter"><X className="size-3.5" /></button> : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-3">
        {activeRoot?.kind === 'group' ? (
          <>
            <p className="nb-sidebar-section-label">{activeRoot.label} workspace</p>
            <SidebarItems items={filterItems(sidebarItems, search.trim().toLowerCase())} onNavigate={() => setMobileOpen(false)} expandedGroups={expandedGroups} onToggleGroup={toggleSidebarGroup} />
          </>
        ) : (
          <>
            <SidebarItems items={filterItems(sidebarItems, search.trim().toLowerCase())} onNavigate={() => setMobileOpen(false)} expandedGroups={expandedGroups} onToggleGroup={toggleSidebarGroup} />
            <div className="nb-sidebar-note">
              <Settings2 className="size-4" />
              <span>Use the app rail to switch between university workspaces.</span>
            </div>
          </>
        )}
      </div>

      <div className="nb-sidebar-user">
        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">{initials || <UserRound className="size-4" />}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-slate-800">{displayName || (userError ? 'Account unavailable' : 'Loading account…')}</p>
          <p className="truncate text-[10px] text-slate-400">{roleLabel || (userError ? '—' : 'Loading role…')}</p>
        </div>
        <button type="button" onClick={() => navigate('/admin/settings')} title="Settings" aria-label="Settings" className="nb-icon-button"><Settings className="size-4" /></button>
        <button type="button" onClick={() => void onLogout()} title="Sign out" aria-label="Sign out" className="nb-icon-button"><LogOut className="size-4" /></button>
      </div>
    </div>
  );

  return (
    <div className={`admin-theme nb-admin-frame ${isDark ? 'nb-dark-mode' : ''}`} data-theme={isDark ? 'dark' : 'light'} data-academic-shell={isAcademicArea || isAdmissionArea || isSisArea ? 'true' : undefined}>
      {mobileOpen ? <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="nb-mobile-backdrop lg:hidden" /> : null}

      <div className={`nb-navigation ${mobileOpen ? 'is-mobile-open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''} ${hideSecondarySidebar ? 'is-home' : ''}`}>
        <aside className="nb-app-rail">
          <button type="button" className="nb-brand-mark" title={institutionName} onClick={() => navigate(paths.admin.dashboard)}>
            <ShieldCheck className="size-5" />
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
                <div
                  key={item.id}
                  className="nb-rail-entry"
                  onMouseEnter={(event) => {
                    setHoveredDockId(item.id);
                    const rect = event.currentTarget.getBoundingClientRect();
                    const flyoutHeight = Math.min(window.innerHeight * 0.76, 680) + 60;
                    setHoveredDockTop(Math.max(12, Math.min(rect.top - 4, window.innerHeight - flyoutHeight - 12)));
                  }}
                  onMouseLeave={() => setHoveredDockId(null)}
                >
                  <button
                    type="button"
                    title={item.label}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      if (sidebarCollapsed && item.kind === 'group') {
                        setPinnedDockId((current) => current === item.id ? null : item.id);
                        return;
                      }
                      if (target) navigate(target);
                      setSearch('');
                      setMobileOpen(false);
                    }}
                    className={`nb-rail-item ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon className="size-[19px]" />
                    <span>{item.shortLabel ?? item.label}</span>
                  </button>
                  {sidebarCollapsed && (hoveredDockId === item.id || pinnedDockId === item.id) && item.kind === 'group' ? (
                    <div className="nb-rail-flyout" style={{ top: hoveredDockTop }} onMouseEnter={() => setHoveredDockId(item.id)}>
                      <div className="nb-rail-flyout-heading">{item.label}</div>
                      <div className="nb-rail-flyout-content"><SidebarItems items={item.children} onNavigate={() => { setMobileOpen(false); setHoveredDockId(null); }} expandedGroups={expandedGroups} onToggleGroup={toggleSidebarGroup} /></div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="nb-rail-bottom">
            <button
              type="button"
              title="My profile"
              aria-label="My profile"
              onClick={() => navigate('/admin/profile')}
              className="nb-rail-item nb-rail-profile-button"
            >
              <span className="nb-profile-avatar">{initials || <UserRound className="size-4" />}</span>
              <span>Profile</span>
            </button>
          </div>
        </aside>
        {!hideSecondarySidebar ? sidebarPanel : null}
      </div>

      <div className="nb-main-column">
        <Topbar
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
          onOpenMobileNavigation={() => setMobileOpen(true)}
          searchValue={commandSearch}
          onSearchChange={setCommandSearch}
          onSearchSubmit={() => openSearch()}
          onOpenSearch={openSearch}
          notificationCount={pendingApplications}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((value) => !value)}
          onCloseNotifications={() => setNotificationsOpen(false)}
          notificationContent={notificationContent}
          initials={initials}
          isDark={isDark}
          onToggleTheme={toggleDarkMode}
          trailingContent={<AcademicTermSelector />}
          profileControl={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="nb-topbar-profile"
                  aria-label="Open profile menu"
                  title="My profile"
                >
                  <div className="nb-topbar-avatar">{initials || <UserRound className="size-4" />}</div>
                </button>
              }
            />
            <DropdownMenuContent align="end" className={`w-52 nb-admin-dropdown-content ${isDark ? 'nb-admin-dropdown-content-dark' : ''}`}>
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-800">{displayName || (userError ? 'Account unavailable' : 'Loading account…')}</p>
              </div>
              <DropdownMenuItem onClick={() => navigate('/admin/profile')}>
                <UserIcon className="size-4 text-slate-400" />
                My Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/admin/settings')}>
                <SettingsIcon className="size-4 text-slate-400" />
                Account Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => void onLogout()}>
                <LogOutIcon className="size-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          }
        />

        {userError ? <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">{userError}</div> : null}
        <main className="nb-content-scroll">
          <div className="nb-content-wrap"><div className="admin-shell min-w-0">{children}</div></div>
        </main>
      </div>
      {searchOpen ? (
        <div className="nb-command-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="nb-command-dialog" role="dialog" aria-modal="true" aria-label="Search modules and pages">
            <div className="nb-command-input-wrap">
              <Search className="size-5 shrink-0" />
              <input
                ref={commandInputRef}
                value={commandSearch}
                aria-label="Search modules and pages"
                onChange={(event) => setCommandSearch(event.target.value)}
                placeholder="Search modules, pages and actions..."
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setSelectedMatchIndex((current) => Math.min(current + 1, Math.max(matches.length - 1, 0)));
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setSelectedMatchIndex((current) => Math.max(current - 1, 0));
                  } else if (event.key === 'Enter') {
                    event.preventDefault();
                    navigateToMatch(selectedMatchIndex);
                  }
                }}
              />
              <kbd>ESC</kbd>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search"><X className="size-4" /></button>
            </div>
            <div className="nb-command-results" role="listbox" aria-label="Navigation search results">
              <p className="nb-command-caption">{commandSearch.trim() ? 'Search results' : 'Quick access'}</p>
              {matches.length ? matches.map((match, index) => (
                <button key={match.path} type="button" role="option" aria-selected={selectedMatchIndex === index} onMouseEnter={() => setSelectedMatchIndex(index)} onClick={() => navigateToMatch(index)}>
                  <span className="nb-command-result-icon"><LayoutGrid className="size-4" /></span>
                  <span className="min-w-0 flex-1"><strong>{match.label}</strong><small>{match.section}</small></span>
                  <ChevronRight className="size-4" />
                </button>
              )) : <div className="nb-command-empty">No matching modules or pages found.</div>}
            </div>
            <footer className="nb-command-footer"><span>Navigate to any workspace page</span><span><kbd>↑</kbd> <kbd>↓</kbd> Select <kbd>↵</kbd> Open <kbd>ESC</kbd> Close</span></footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}
