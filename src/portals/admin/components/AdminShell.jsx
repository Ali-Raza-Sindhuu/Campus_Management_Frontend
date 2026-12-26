import { Suspense, useEffect, useMemo, useState } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Bell, ChevronDown, KeyRound, LogOut, Menu, Moon, PanelLeft, Search, Sun, UserRound, X } from 'lucide-react';
import { hasPermission, useLogout, useMe } from '@/features/identity/queries';
import { useFeed } from '@/features/comms/api';
import { formatDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import { findNavItem, groupsOf, isModule, navFor } from '../nav';
import { PageGroupHeader, PageGroupProvider } from '@/shared/ui/PageGroup';
import { PageSkeleton, RouteProgress } from '@/shared/ui/Loader';
import { Avatar, BrandMark } from './Brand';
import { CommandPalette } from './CommandPalette';

const COLLAPSE_KEY = 'nbu.admin.sidebarCollapsed';

const linkBase = 'group relative flex items-center gap-3 rounded-lg transition-colors';
/** Active sidebar item — docs/10 §7.1: a white pill lifted off the grey sidebar (reference layout). */
const activeItem = 'bg-white text-ink-900 shadow-xs ring-1 ring-ink-200';

function SidebarLink({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  const link = (
    <NavLink to={item.to} end={item.end} onClick={onNavigate}
    className={({ isActive }) => cn(linkBase, 'h-10 px-3 text-[14px] font-medium', collapsed && 'w-full justify-center px-0',
        isActive ? activeItem : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900')}>
      {({ isActive }) => (
        <>
          <Icon className={cn('size-[18px] shrink-0', collapsed && 'absolute left-1/2 -translate-x-1/2', isActive ? 'text-brand-600' : 'text-ink-500 group-hover:text-ink-700')} aria-hidden="true" />
          {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
        </>
      )}
    </NavLink>
  );
  if (!collapsed) return link;
  return (
    <Tooltip.Root delayDuration={200}>
      <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content side="right" sideOffset={10} className="z-50 rounded-md bg-ink-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-raised">{item.label}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>
  );
}

/**
 * A module in the sidebar — v2.0: ONE entry per module (no dropdown). It opens the module's first page;
 * the module's sub-pages are tabs at the top of the content area (ModuleTabs), so every module reads as one page.
 */
function SidebarModule({ module, active, collapsed, onNavigate }) {
  const Icon = module.icon;
  const first = module.children[0];
  const link = (
    <Link to={first.to} onClick={onNavigate} aria-current={active ? 'page' : undefined}
      className={cn(linkBase, 'h-10 px-3 text-[14px] font-medium outline-none focus-visible:shadow-focus', collapsed && 'w-full justify-center px-0',
        active ? activeItem : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900')}>
      <Icon className={cn('size-[18px] shrink-0', collapsed && 'absolute left-1/2 -translate-x-1/2', active ? 'text-brand-600' : 'text-ink-500 group-hover:text-ink-700')} aria-hidden="true" />
      {collapsed ? <span className="sr-only">{module.label}</span> : (
        <>
          <span className="flex-1 truncate">{module.label}</span>
        </>
      )}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip.Root delayDuration={200}>
      <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content side="right" sideOffset={10} className="z-50 rounded-md bg-ink-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-raised">{module.label}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Where the current path sits: its module, the module's groups, the active group and page (`exact` = a list page, not a detail page). */
function useWorkspace(sections) {
  const { pathname } = useLocation();
  return useMemo(() => {
    const item = findNavItem(pathname);
    const module = item?.moduleKey && sections.flatMap((section) => section.items).find((entry) => isModule(entry) && entry.key === item.moduleKey);
    if (!module) return null;
    const groups = groupsOf(module);
    const group = groups.find((candidate) => candidate.items.some((child) => child.id === item.id));
    const exact = (pathname.replace(/\/+$/, '') || '/admin') === item.to;
    return { module, groups, group, item, exact, tabs: group?.items.filter((child) => child.tab !== false) ?? [] };
  }, [pathname, sections]);
}

const groupLabel = (group, index) => (index === 0 && group.items.length === 1 && group.items[0].template === 'Dashboard' ? 'Overview' : group.label);

/**
 * Module header — docs/13 §1 (v2.3). One card on the grey shell carrying the two things a module page
 * needs for wayfinding: which module you are in (quiet identity row) and its sections (the tabs, which
 * take the weight). The active tab's crimson underline is the only accent: it ties the tab to the
 * content below it. A group with several pages is one page whose own tabs sit in its PageGroupHeader,
 * so this stays one short row: Academics → Overview · Structure · Curriculum · Term planning · Scheduling.
 */
function ModuleTabs({ workspace }) {
  if (!workspace || workspace.groups.length < 2) return null;
  const { module, groups, group: activeGroup } = workspace;
  const Icon = module.icon;
  return (
    <div className="sticky top-16 z-10 bg-ink-50/95 px-4 pb-3 pt-4 backdrop-blur sm:px-6 lg:px-8 print:hidden">
      <div className="mx-auto max-w-[1400px] overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
        <div className="flex h-11 items-center gap-2.5 px-4">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600" aria-hidden="true">
            <Icon className="size-4" />
          </span>
          <span className="truncate text-[15px] font-semibold tracking-tight text-ink-900">{module.label}</span>
        </div>
        <div className="h-px bg-ink-100" aria-hidden="true" />
        <nav aria-label={`${module.label} sections`} className="flex items-center gap-0.5 overflow-x-auto px-2 [scrollbar-width:none]">
          {groups.map((group, index) => {
            const active = group.key === activeGroup?.key;
            return (
              <Link key={group.key} to={group.to} aria-current={active ? 'page' : undefined}
                className={cn('relative flex h-12 shrink-0 items-center whitespace-nowrap rounded-md px-3 text-[15.5px] font-medium transition-colors focus-visible:shadow-focus focus-visible:outline-none',
                  active ? 'text-brand-700' : 'text-ink-500 hover:text-ink-900')}>
                {groupLabel(group, index)}
                {active && <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-t-full bg-brand-600" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

function Sidebar({ sections, collapsed, onNavigate, mobile = false }) {
  const { pathname } = useLocation();
  const activeKey = findNavItem(pathname)?.moduleKey;

  return (
    <div className="flex h-full flex-col bg-ink-100">
      <div className={cn('flex min-h-16 shrink-0 items-center gap-3', collapsed ? 'flex-col justify-center px-0 py-3' : 'px-5')}>
        <BrandMark />
        {!collapsed && <span className="leading-tight"><span className="block font-display text-[15px] font-semibold text-ink-900">Northbridge</span><span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-ink-500">Admin portal</span></span>}
        {mobile && <button type="button" onClick={onNavigate} className="ml-auto flex size-9 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900" aria-label="Close menu"><X className="size-5" /></button>}
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--color-ink-300)_transparent]">
        {sections.map((section) => (
          <div key={section.title} className="mb-5">
            {!collapsed && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">{section.title}</p>}
            <div className="space-y-0.5">
              {section.items.map((entry) => (isModule(entry)
                ? <SidebarModule key={entry.key} module={entry} active={entry.key === activeKey} collapsed={collapsed} onNavigate={onNavigate} />
                : <SidebarLink key={entry.id} item={entry} collapsed={collapsed} onNavigate={onNavigate} />))}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}

function UserMenu({ me }) {
  const logout = useLogout();
  const navigate = useNavigate();
  const signOut = () => logout.mutate(undefined, { onSettled: () => { navigate('/admin/login', { replace: true }); toast.success('You have been signed out'); } });
  const item = 'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100 [&_svg]:size-4 [&_svg]:text-ink-500';
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex size-9 items-center justify-center rounded-full transition hover:ring-2 hover:ring-ink-200 focus-visible:shadow-focus focus-visible:outline-none" aria-label="Account menu">
        <Avatar name={me.user.fullName} size="sm" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-64 rounded-lg border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
          <div className="px-2.5 py-2">
            <p className="text-sm font-semibold text-ink-900">{me.user.fullName}</p>
            <p className="truncate text-xs text-ink-500">{me.user.email}</p>
            <div className="mt-2 flex flex-wrap gap-1">{me.roles.map((role) => <span key={role.code + role.scopeType} className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand-700">{role.name}</span>)}</div>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={item} onSelect={() => navigate('/admin/profile')}><UserRound />My profile</DropdownMenu.Item>
          <DropdownMenu.Item className={item} onSelect={() => navigate('/admin/profile?tab=security')}><KeyRound />Change password</DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={cn(item, 'text-danger-700 [&_svg]:text-danger-700 data-[highlighted]:bg-danger-50')} onSelect={signOut}><LogOut />Sign out</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Top-bar icon button — docs/10 §7.1. */
const iconButton = 'flex size-9 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none';

/** Light / dark switch — flips the token theme for the whole portal (docs/10 §2.8). */
function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <Tooltip.Root delayDuration={300}>
      <Tooltip.Trigger asChild>
        <button type="button" onClick={toggle} className={iconButton} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} aria-pressed={dark}>
          {dark ? <Sun className="size-[18px]" aria-hidden="true" /> : <Moon className="size-[18px]" aria-hidden="true" />}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content side="bottom" sideOffset={8} className="z-50 rounded-md bg-ink-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-raised">{dark ? 'Light theme' : 'Dark theme'}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** The bell shows the announcements for this person (A-003, docs/13 §13.1). */
function NotificationsMenu() {
  const { data } = useFeed('admin'); const navigate = useNavigate(); const unread = data?.unread ?? 0;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={cn(iconButton, 'relative')} aria-label={unread ? `Announcements, ${unread} new` : 'Announcements'}><Bell className="size-[18px]" aria-hidden="true" />{unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold tabular-nums text-white">{unread > 9 ? '9+' : unread}</span>}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-[340px] max-w-[calc(100vw-24px)] rounded-lg border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
          <p className="px-2.5 py-2 text-sm font-semibold text-ink-900">Announcements</p>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          {data?.items.length ? data.items.slice(0, 5).map((item) => <DropdownMenu.Item key={item.id} onSelect={() => navigate(`/admin/notifications?open=${item.id}`)} className="flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2.5 outline-none data-[highlighted]:bg-ink-100"><span className={cn('mt-1.5 size-2 shrink-0 rounded-full', item.readAt ? 'bg-transparent' : 'bg-brand-600')} /><span className="min-w-0"><span className="line-clamp-2 text-sm font-medium text-ink-900">{item.title}</span><span className="text-[12.5px] text-ink-500">{formatDateTime(item.publishAt)}</span></span></DropdownMenu.Item>) : <p className="px-2.5 py-6 text-center text-sm text-ink-500">Nothing new for you.</p>}
          {data?.items.length > 0 && <><DropdownMenu.Separator className="my-1 h-px bg-ink-100" /><DropdownMenu.Item onSelect={() => navigate('/admin/notifications')} className="cursor-pointer rounded-md px-2.5 py-2 text-center text-sm font-medium text-brand-700 outline-none data-[highlighted]:bg-ink-100">See all</DropdownMenu.Item></>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const PageLoader = () => <PageSkeleton />;

/** Admin portal shell — docs/10 §7.1 (dark sidebar 264/72 px, top bar 64 px, Ctrl+K palette). */
export function AdminShell() {
  const { data: me } = useMe();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const sections = useMemo(() => navFor(me, hasPermission), [me]);
  const workspace = useWorkspace(sections);
  const grouped = workspace?.exact && workspace.tabs.length > 1;
  const paletteItems = useMemo(() => sections.flatMap((section) => section.items.flatMap((entry) => (isModule(entry)
    ? entry.children.map((child) => ({ ...child, icon: child.icon ?? entry.icon, group: `${entry.label}${child.section ? ` · ${child.section}` : ''}` }))
    : [{ ...entry, group: section.title }]))), [sections]);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    // Full-page forms (shared/ui/Drawer) sit beside the sidebar: they read this width from :root.
    document.documentElement.style.setProperty('--app-sidebar-w', collapsed ? '72px' : '264px');
    return () => document.documentElement.style.removeProperty('--app-sidebar-w');
  }, [collapsed]);
  // Height of the fixed chrome: top bar (64px) plus the module tab bar (48px + its border) when that bar is shown.
  // Full-page forms start below it, so the top bar and module tabs stay visible while a form is open.
  const showsModuleTabs = Boolean(workspace && workspace.groups.length > 1);
  useEffect(() => {
    document.documentElement.style.setProperty('--app-chrome-h', showsModuleTabs ? '185px' : '64px');
    return () => document.documentElement.style.removeProperty('--app-chrome-h');
  }, [showsModuleTabs]);
  useEffect(() => { setMobileOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, [location.pathname]);
  // The dark theme belongs to the portals; leaving the shell (e.g. to the public website) drops it.
  useEffect(() => () => document.documentElement.classList.remove('dark'), []);
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteOpen((open) => !open); }
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const onAuthError = (event) => {
      if (event.detail.code === 'PASSWORD_CHANGE_REQUIRED') { navigate('/admin/change-password', { replace: true }); return; }
      toast.error('Your session has ended. Please sign in again.');
      navigate(`/admin/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
    };
    window.addEventListener('cms:auth-error', onAuthError);
    return () => window.removeEventListener('cms:auth-error', onAuthError);
  }, [navigate, location.pathname, location.search]);

  return (
    <Tooltip.Provider>
      <div className="min-h-screen bg-ink-50">
        <a href="#admin-main" className="sr-only z-50 rounded-md bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <aside className={cn('fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block print:!hidden', collapsed ? 'w-[72px]' : 'w-[264px]')}>
          <Sidebar sections={sections} collapsed={collapsed} />
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-ink-900/60" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
            <div className="absolute inset-y-0 left-0 w-[280px] animate-[slide-in-left_220ms_var(--ease-out-soft)] shadow-overlay"><Sidebar sections={sections} collapsed={false} mobile onNavigate={() => setMobileOpen(false)} /></div>
          </div>
        )}
        <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200 print:!pl-0', collapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]')}>
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 bg-ink-50 px-4 sm:px-6 print:hidden">
            <RouteProgress key={location.pathname} />
            <button type="button" onClick={() => setMobileOpen(true)} className="flex size-10 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
            <button type="button" onClick={() => setCollapsed((value) => !value)} className={cn(iconButton, 'hidden lg:flex')} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <PanelLeft className="size-[18px]" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPaletteOpen(true)} className="flex h-9 w-full max-w-sm items-center gap-2.5 rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-500 transition hover:border-ink-300 focus-visible:shadow-focus focus-visible:outline-none">
              <Search className="size-4" aria-hidden="true" /><span className="flex-1 text-left">Search</span>
              <kbd className="hidden rounded border border-ink-200 bg-ink-50 px-1.5 py-0.5 text-[11px] font-medium text-ink-500 sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
              <NotificationsMenu />
              {me && <UserMenu me={me} />}
            </div>
          </header>
          {/* Sidebar, top bar and content area share one grey surface; only cards and panels inside pages are white. */}
          <div className="flex flex-1 flex-col">
            <ModuleTabs workspace={workspace} />
            <main id="admin-main" className={cn('portal-main flex-1 px-4 pb-7 text-sm sm:px-6 lg:px-8', showsModuleTabs ? 'pt-1' : 'pt-7')}>
              <div className="mx-auto max-w-[1400px]">
                {grouped && <PageGroupHeader title={workspace.group.label} items={workspace.tabs} />}
                <PageGroupProvider value={grouped ? workspace.group : null}>
                  <div key={location.pathname} className="animate-[page-in_240ms_var(--ease-out-soft)]">
                    <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
                  </div>
                </PageGroupProvider>
              </div>
            </main>
          </div>
        </div>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={paletteItems} />
      </div>
    </Tooltip.Provider>
  );
}
