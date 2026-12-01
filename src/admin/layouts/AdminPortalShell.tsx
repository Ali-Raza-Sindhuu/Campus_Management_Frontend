import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  FileBarChart2,
  Sun,
  Moon,
  GraduationCap,
  Home,
  LayoutGrid,
  LogOut,
  LogOutIcon,
  Menu,
  Search,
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
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAppDispatch, useAppSelector } from '@/apps/campus-erp/store';
import type { NavItem, NavSection } from '@/config/sidebarCatalog';
import { paths } from '@/routes/paths';
import type { CurrentUser } from '@/services/authService';
import { getAcademicTermsForSelector } from '@/services/academicModuleService';
import { setSelectedAcademicTermId } from '@/store/slices/uiSlice';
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

function firstPath(items: NavItem[]): string | undefined {
  for (const item of items) {
    if (item.kind === 'link') return item.path;
    const nested = firstPath(item.children);
    if (nested) return nested;
  }
  return undefined;
}

function getPageTitle(sections: NavSection[], pathname: string): string {
  if (pathname === '/admin/academic/design-check') return 'Design System Check';
  const links = sections.flatMap((section) => flattenLinks(section.items, section.groupLabel ?? section.key));
  return links.filter((link) => pathname === link.path || pathname.startsWith(`${link.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.label ?? 'Dashboard';
}

function getAcademicBreadcrumbs(items: NavItem[], pathname: string, parentLabels: string[] = []): string[] {
  if (pathname === '/admin/academic/design-check') return ['Academic Structure', 'Design System Check'];
  for (const item of items) {
    if (item.kind === 'link') {
      if (pathname === item.path || (item.path !== '/admin' && pathname.startsWith(`${item.path}/`))) {
        return [...parentLabels, item.label];
      }
      continue;
    }
    const parents = item.id === 'academic-module' ? parentLabels : [...parentLabels, item.label];
    const found = getAcademicBreadcrumbs(item.children, pathname, parents);
    if (found.length) return found;
  }
  return [];
}

function SidebarItems({ items, depth = 0, onNavigate }: { items: NavItem[]; depth?: number; onNavigate: () => void }) {
  const location = useLocation();
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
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
        const open = expandedGroup === item.id || (expandedGroup === null && isActive);
        return (
          <div key={item.id} className="nb-sidebar-group">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExpandedGroup((current) => current === item.id ? null : item.id)}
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

export function AdminPortalShell({ navGroups, user, userError, pendingApplications, notificationContent, onLogout, children }: AdminPortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [hoveredDockId, setHoveredDockId] = useState<string | null>(null);
  const [pinnedDockId, setPinnedDockId] = useState<string | null>(null);
  const [hoveredDockTop, setHoveredDockTop] = useState(12);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');
  const commandInputRef = useRef<HTMLInputElement>(null);
  const toggleDarkMode = () => setIsDark((current) => !current);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const dispatch = useAppDispatch();
  const selectedAcademicTermId = useAppSelector((state) => state.ui.selectedAcademicTermId);

  const institutionName = 'NorthBridge University';
  const navigate = useNavigate();
  const location = useLocation();
  const isAcademicArea = location.pathname.startsWith('/admin/academic');
  const academicTermsQuery = useQuery({
    queryKey: ['academic-term-selector'],
    queryFn: getAcademicTermsForSelector,
    enabled: isAcademicArea,
    retry: false,
    staleTime: 300_000,
  });
  const academicTerms = academicTermsQuery.data ?? [];
  useEffect(() => {
    if (!academicTermsQuery.data) return;
    const selectedExists = academicTermsQuery.data.some((term) => term.id === selectedAcademicTermId);
    if (selectedAcademicTermId === null || !selectedExists) {
      const currentTerm = academicTermsQuery.data.find((term) => term.isCurrent);
      dispatch(setSelectedAcademicTermId(currentTerm?.id ?? null));
    }
  }, [academicTermsQuery.data, dispatch, selectedAcademicTermId]);
  const isHomePage = location.pathname === '/admin' || location.pathname === paths.admin.dashboard;
  const hideSecondarySidebar = isHomePage || location.pathname === '/admin/profile' || location.pathname === '/admin/settings';

  const rootItems = useMemo(() => navGroups.flatMap((section) => section.items), [navGroups]);
  const activeRoot = rootItems.find((item) => item.kind === 'link'
    ? location.pathname === item.path || (item.path !== paths.admin.dashboard && location.pathname.startsWith(`${item.path}/`))
    : hasActiveChild(item.children, location.pathname)) ?? rootItems[0];
  const activeRootLabel = activeRoot?.label ?? 'Workspace';
  const sidebarItems = activeRoot?.kind === 'group' ? activeRoot.children : activeRoot ? [activeRoot] : [];
  const title = getPageTitle(navGroups, location.pathname);
  const links = useMemo(() => navGroups.flatMap((section) => flattenLinks(section.items, section.groupLabel ?? section.key)), [navGroups]);
  const breadcrumbLabels = isAcademicArea ? getAcademicBreadcrumbs(rootItems, location.pathname) : [title];
  const matches = commandSearch.trim()
    ? links.filter((link) => `${link.label} ${link.section}`.toLowerCase().includes(commandSearch.trim().toLowerCase())).slice(0, 12)
    : links.slice(0, 8);
  const displayName = user?.name ?? '';
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const roleLabel = user?.role?.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ') ?? '';
  const dock = isAcademicArea ? sidebarItems : rootItems;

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
            {!isAcademicArea ? <p className="truncate text-[10px] text-slate-400">{activeRootLabel}</p> : null}
          </div>
          <button type="button" onClick={() => setSidebarCollapsed((value) => !value)} className="nb-sidebar-collapse" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}</button>
        </div>
      </div>

      {isAcademicArea ? (
        <div className="nb-sidebar-module"><GraduationCap className="size-4" /><span>Academic Module</span></div>
      ) : (
        <div className="nb-sidebar-search">
          <Search className="size-3.5 shrink-0 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" aria-label="Filter navigation" />
          {search ? <button type="button" onClick={() => setSearch('')} aria-label="Clear navigation filter"><X className="size-3.5" /></button> : null}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-3">
        {isAcademicArea ? (
          <SidebarItems items={sidebarItems} onNavigate={() => setMobileOpen(false)} />
        ) : activeRoot?.kind === 'group' ? (
          <>
            <p className="nb-sidebar-section-label">{activeRoot.label} workspace</p>
            <SidebarItems items={filterItems(sidebarItems, search.trim().toLowerCase())} onNavigate={() => setMobileOpen(false)} />
          </>
        ) : (
          <>
            <SidebarItems items={filterItems(sidebarItems, search.trim().toLowerCase())} onNavigate={() => setMobileOpen(false)} />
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
    <div className={`admin-theme nb-admin-frame ${isDark ? 'nb-dark-mode' : ''}`} data-theme={isDark ? 'dark' : 'light'} data-academic-shell={isAcademicArea ? 'true' : undefined}>
      {mobileOpen ? <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="nb-mobile-backdrop lg:hidden" /> : null}

      <div className={`nb-navigation ${mobileOpen ? 'is-mobile-open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''} ${hideSecondarySidebar ? 'is-home' : ''}`}>
        <aside className="nb-app-rail">
          <button type="button" className="nb-brand-mark" title={institutionName} onClick={() => navigate(isAcademicArea ? paths.admin.academic.dashboard : paths.admin.dashboard)}>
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
                      <div className="nb-rail-flyout-content"><SidebarItems items={item.children} onNavigate={() => { setMobileOpen(false); setHoveredDockId(null); }} /></div>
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
          <div className="nb-topbar-breadcrumbs">
          <NavLink to={isAcademicArea ? paths.admin.academic.dashboard : paths.admin.dashboard} aria-label="Home"><Home className="size-4" /></NavLink>
          {breadcrumbLabels.map((label) => <span key={label} className="inline-flex min-w-0 items-center gap-2"><ChevronRight className="size-3.5 shrink-0" /><span>{label}</span></span>)}
          </div>

          <button
          type="button"
          className="nb-global-search-trigger"
          onClick={() => { setCommandSearch(''); setSearchOpen(true); }}
          aria-label="Open page search"
          title="Search modules and pages (Ctrl+K)"
          >
          <Search className="size-4 shrink-0" />
          <span>Search anything...</span>
          <kbd>Ctrl K</kbd>
          </button>

          {isAcademicArea ? (
          <label className="nb-term-select" title={academicTermsQuery.error instanceof Error ? academicTermsQuery.error.message : 'Select academic term'}>
            <CalendarDays className="size-4 shrink-0" />
            <select
              aria-label="Academic term"
              value={selectedAcademicTermId ?? ''}
              disabled={academicTermsQuery.isPending || academicTermsQuery.isError || academicTerms.length === 0}
              onChange={(event) => dispatch(setSelectedAcademicTermId(event.target.value ? Number(event.target.value) : null))}
            >
              {academicTermsQuery.isPending ? <option value="">Loading terms...</option> : null}
              {academicTermsQuery.isError ? <option value="">Unable to load terms</option> : null}
              {!academicTermsQuery.isPending && !academicTermsQuery.isError && academicTerms.length === 0 ? <option value="">No terms available</option> : null}
              {academicTerms.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}
            </select>
          </label>
          ) : null}

          <div className="relative">
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="nb-topbar-icon" aria-label="Notifications">
              <Bell className="size-[17px]" />
              {pendingApplications > 0 ? <span className="nb-notification-dot" /> : null}
            </button>
            {notificationsOpen ? <div className="nb-notification-popover"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Notifications</p>{pendingApplications > 0 ? <span className="nb-sidebar-count">{pendingApplications}</span> : null}</div>{notificationContent}</div> : null}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="nb-topbar-profile"
                  aria-label="Open profile menu"
                  title="My profile"
                >
                  <div className="nb-profile-avatar">{initials || <UserRound className="size-4" />}</div>
                </button>
              }
            />
            <DropdownMenuContent align="end" className={`w-52 nb-admin-dropdown-content ${isDark ? 'nb-admin-dropdown-content-dark' : ''}`}>
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-800">{displayName || (userError ? 'Account unavailable' : 'Loading account…')}</p>
              </div>
              <DropdownMenuItem onClick={() => navigate('/admin/profile')}>
                <UserIcon className="size-4 text-slate-400" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/admin/settings')}>
                <SettingsIcon className="size-4 text-slate-400" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleDarkMode}>
                {isDark ? <Sun className="size-4 text-slate-400" /> : <Moon className="size-4 text-slate-400" />}
                {isDark ? 'Light mode' : 'Dark mode'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => void onLogout()}>
                <LogOutIcon className="size-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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