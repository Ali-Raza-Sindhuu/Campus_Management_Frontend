import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ChevronRight,
  LayoutGrid,
  LogOutIcon,
  Search,
  SettingsIcon,
  ShieldCheck,
  UserRound,
  UserIcon,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { NavIcon, NavItem, NavSection } from '@/config/sidebarCatalog';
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
type UnifiedSidebarLink = Extract<NavItem, { kind: 'link' }> & { sectionLabel?: string };
type UnifiedSidebarModule = {
  id: string;
  label: string;
  icon?: NavIcon;
  path?: string;
  items: UnifiedSidebarLink[];
};

type UnifiedSidebarSection = {
  key: string;
  groupLabel?: string;
  modules: UnifiedSidebarModule[];
};

function flattenLinks(items: NavItem[], section: string): FlatLink[] {
  return items.flatMap((item) => item.kind === 'link'
    ? [{ label: item.label, path: item.path, section }]
    : flattenLinks(item.children, section));
}

function flattenUnifiedLinks(items: NavItem[], sectionLabel?: string): UnifiedSidebarLink[] {
  return items.flatMap((item) => item.kind === 'link'
    ? [{ ...item, sectionLabel }]
    : flattenUnifiedLinks(item.children, item.label));
}

function buildUnifiedSections(navGroups: NavSection[]): UnifiedSidebarSection[] {
  return navGroups
    .map((section) => ({
      key: section.key,
      groupLabel: section.groupLabel,
      modules: section.items.map((item) => item.kind === 'link'
        ? { id: item.id, label: item.label, icon: item.icon, path: item.path, items: [] }
        : { id: item.id, label: item.label, icon: item.icon, items: flattenUnifiedLinks(item.children) }),
    }))
    .filter((section) => section.modules.length > 0);
}

function filterUnifiedSections(sections: UnifiedSidebarSection[], query: string): UnifiedSidebarSection[] {
  if (!query) return sections;
  return sections
    .map((section) => ({
      ...section,
      modules: section.modules.flatMap((module) => {
        const moduleMatches = module.label.toLowerCase().includes(query);
        if (moduleMatches) return [module];
        const items = module.items.filter((item) =>
          item.label.toLowerCase().includes(query)
          || item.sectionLabel?.toLowerCase().includes(query));
        return items.length ? [{ ...module, items }] : [];
      }),
    }))
    .filter((section) => section.modules.length > 0);
}

function pathIsActive(pathname: string, path: string): boolean {
  return pathname === path || (path !== '/admin' && path !== '/admin/dashboard' && pathname.startsWith(`${path}/`));
}

function moduleIsActive(module: UnifiedSidebarModule, pathname: string): boolean {
  return module.path
    ? pathIsActive(pathname, module.path)
    : module.items.some((item) => pathIsActive(pathname, item.path));
}

function findActiveModuleId(sections: UnifiedSidebarSection[], pathname: string): string | null {
  for (const section of sections) {
    for (const module of section.modules) {
      if (module.items.length > 0 && moduleIsActive(module, pathname)) {
        return module.id;
      }
    }
  }
  return null;
}

function UnifiedSidebarModules({
  sections,
  isFiltering,
  onNavigate,
}: {
  sections: UnifiedSidebarSection[];
  isFiltering: boolean;
  onNavigate: () => void;
}) {
  const location = useLocation();
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(
    () => findActiveModuleId(sections, location.pathname),
  );

  useEffect(() => {
    const activeId = findActiveModuleId(sections, location.pathname);
    if (activeId) {
      setExpandedModuleId(activeId);
    }
  }, [location.pathname, sections]);

  return (
    <nav className="nb-unified-sidebar" aria-label="Sidebar navigation">
      {sections.map((section) => (
        <div key={section.key} className="nb-unified-nav-section">
          {section.groupLabel ? <p className="nb-unified-group-label">{section.groupLabel}</p> : null}
          <div className="nb-unified-module-list">
            {section.modules.map((module) => {
              const ModuleIcon = module.icon;
              const active = moduleIsActive(module, location.pathname);
              const isExpanded = module.items.length > 0 && (isFiltering || expandedModuleId === module.id);
              let previousSection: string | undefined;

              return (
                <section key={module.id} className={`nb-unified-module ${active ? 'is-active' : ''}`}>
                  {module.path ? (
                    <NavLink
                      to={module.path}
                      end={module.path === '/admin' || module.path === '/admin/dashboard' || module.path === '/admin/hrms'}
                      onClick={onNavigate}
                      className={({ isActive }) => `nb-unified-module-heading nb-unified-module-link ${isActive ? 'is-active' : ''}`}
                    >
                      {ModuleIcon ? <ModuleIcon className="size-4 shrink-0" /> : null}
                      <span className="min-w-0 flex-1 truncate">{module.label}</span>
                    </NavLink>
                  ) : (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={`nb-module-panel-${module.id}`}
                      onClick={() => setExpandedModuleId((current) => (current === module.id ? null : module.id))}
                      className={`nb-unified-module-heading nb-unified-module-trigger ${active ? 'is-active' : ''} ${isExpanded ? 'is-expanded' : ''}`}
                    >
                      {ModuleIcon ? <ModuleIcon className="size-4 shrink-0" /> : null}
                      <span className="min-w-0 flex-1 truncate">{module.label}</span>
                      <ChevronRight className={`nb-unified-chevron size-3.5 shrink-0 ${isExpanded ? 'is-expanded' : ''}`} aria-hidden="true" />
                    </button>
                  )}
                  {isExpanded ? (
                    <div id={`nb-module-panel-${module.id}`} className="nb-unified-module-items">
                      {module.items.map((item) => {
                        const ItemIcon = item.icon;
                        const showSection = item.sectionLabel && item.sectionLabel !== previousSection;
                        previousSection = item.sectionLabel;
                        return (
                          <Fragment key={item.id}>
                            {showSection ? <p className="nb-unified-section-label">{item.sectionLabel}</p> : null}
                            <NavLink
                              to={item.path}
                              end={item.path === '/admin' || item.path === '/admin/dashboard' || item.path === '/admin/hrms'}
                              onClick={onNavigate}
                              className={({ isActive }) => `nb-unified-link ${isActive ? 'is-active' : ''}`}
                            >
                              {ItemIcon ? <ItemIcon className="size-4 shrink-0" /> : <span className="size-4 shrink-0" />}
                              <span className="min-w-0 flex-1 truncate">{item.label}</span>
                              {item.count ? <span className="nb-sidebar-count">{item.count}</span> : null}
                              {item.badge ? <span className="nb-sidebar-badge">{item.badge}</span> : null}
                            </NavLink>
                          </Fragment>
                        );
                      })}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AdminPortalShell({ navGroups, user, userError, pendingApplications, notificationContent, onLogout, children }: AdminPortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');
  const [selectedMatchIndex, setSelectedMatchIndex] = useState(0);
  const commandInputRef = useRef<HTMLInputElement>(null);
  const toggleDarkMode = () => setIsDark((current) => !current);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const institutionName = 'University CMS';
  const navigate = useNavigate();
  const unifiedSections = useMemo(() => buildUnifiedSections(navGroups), [navGroups]);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredSections = useMemo(
    () => filterUnifiedSections(unifiedSections, normalizedSearch),
    [unifiedSections, normalizedSearch],
  );
  const links = useMemo(() => navGroups.flatMap((section) => flattenLinks(section.items, section.groupLabel ?? section.key)), [navGroups]);
  const matches = commandSearch.trim()
    ? links.filter((link) => `${link.label} ${link.section}`.toLowerCase().includes(commandSearch.trim().toLowerCase()))
    : links.slice(0, 5);
  const displayName = user?.name ?? '';
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const roleLabel = user?.role?.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ') ?? '';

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
    <aside className="nb-sidebar-panel">
      <div className="nb-sidebar-heading">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/assets/universityIcon.png"
            alt={institutionName}
            className="nb-sidebar-brand-icon"
          />
          <div className="min-w-0 flex-1">
            <p className="nb-sidebar-brand-title truncate">{institutionName}</p>
            <p className="nb-sidebar-brand-subtitle truncate">Administration</p>
          </div>
        </div>
        <button type="button" onClick={() => setMobileOpen(false)} className="nb-sidebar-mobile-close" aria-label="Close navigation"><X className="size-4" /></button>
      </div>

      <div className="nb-sidebar-search">
        <Search className="size-3.5 shrink-0 nb-sidebar-search-icon" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter navigation..." aria-label="Filter navigation" />
        {search ? <button type="button" onClick={() => setSearch('')} aria-label="Clear navigation filter"><X className="size-3.5" /></button> : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-3">
        <UnifiedSidebarModules sections={filteredSections} isFiltering={Boolean(normalizedSearch)} onNavigate={() => setMobileOpen(false)} />
      </div>

      <div className="nb-sidebar-user">
        <div className="nb-sidebar-user-avatar">{initials || <UserRound className="size-4" />}</div>
        <div className="min-w-0 flex-1">
          <p className="nb-sidebar-user-name truncate">{displayName || (userError ? 'Account unavailable' : 'Loading account…')}</p>
          <p className="nb-sidebar-user-role truncate">{roleLabel || (userError ? '—' : 'Loading role…')}</p>
        </div>
      </div>
    </aside>
  );

  return (
    <div className={`admin-theme nb-admin-frame ${isDark ? 'nb-dark-mode' : ''}`} data-theme={isDark ? 'dark' : 'light'}>
      {mobileOpen ? <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="nb-mobile-backdrop lg:hidden" /> : null}

      <div className={`nb-navigation ${mobileOpen ? 'is-mobile-open' : ''}`}>
        {sidebarPanel}
      </div>

      <div className="nb-main-column">
        <Topbar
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
                <p className="nb-topbar-profile-name truncate">{displayName || (userError ? 'Account unavailable' : 'Loading account…')}</p>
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
