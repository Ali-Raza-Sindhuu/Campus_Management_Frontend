import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Bell, KeyRound, Lock, LogOut, Menu, Moon, PanelLeft, Search, Sun, UserRound } from 'lucide-react';
import { hasPermission, useLogout, useMe } from '@/features/identity/queries';
import { useFeed, useNotifications, useReadNotification } from '@/features/comms/api';
import { formatDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { PermissionContext } from '@/shared/lib/permission';
import { useTheme } from '@/shared/lib/theme';
import { findNavItem, groupsOf, isModule, navFor } from '../nav';
import { Button, EmptyState } from '@/shared/ui';
import { PageGroup } from '@/shared/ui/PageGroup';
import { PageSkeleton, RouteProgress } from '@/shared/ui/Loader';
import { SidebarNav } from '@/shared/ui/SidebarNav';
import { Avatar, BrandMark } from './Brand';
import { CommandPalette } from './CommandPalette';

const COLLAPSE_KEY = 'nbu.admin.sidebarCollapsed';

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
 * The shared sidebar with the admin modules: the open module lists its page groups underneath, so a page needs
 * only one title and one row of tabs (docs/10 §7.1b).
 */
function Sidebar({ sections, collapsed, onClose }) {
  const { pathname } = useLocation();
  const item = findNavItem(pathname);
  const groups = sections.map((section, index) => ({
    title: index === 0 ? undefined : section.title,
    items: section.items.map((entry) => {
      if (!isModule(entry)) return { key: entry.id, label: entry.label, to: entry.to, icon: entry.icon, active: item?.id === entry.id };
      const pages = groupsOf(entry);
      return {
        key: entry.key, label: entry.label, icon: entry.icon, to: entry.children[0].to, active: item?.moduleKey === entry.key,
        children: pages.map((group, at) => ({ key: group.key, label: groupLabel(group, at), to: group.to, active: group.items.some((child) => child.id === item?.id) })),
      };
    }),
  }));
  return <SidebarNav light brand={<BrandMark />} label="Admin portal" home="/admin" groups={groups} collapsed={collapsed} onClose={onClose} />;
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
  const { data } = useFeed('admin'); const { data: personal } = useNotifications('admin'); const read = useReadNotification('admin'); const navigate = useNavigate(); const unread = (data?.unread ?? 0) + (personal?.unread ?? 0);
  const items = [...(personal?.items ?? []).map((item) => ({ key: `n${item.id}`, title: item.title, at: item.createdAt, readAt: item.readAt, open: () => { if (!item.readAt) read.mutate(item.id); navigate(item.link ?? '/admin/notifications'); } })), ...(data?.items ?? []).map((item) => ({ key: `a${item.id}`, title: item.title, at: item.publishAt, readAt: item.readAt, open: () => navigate(`/admin/notifications?open=${item.id}`) }))].sort((a, b) => Number(Boolean(a.readAt)) - Number(Boolean(b.readAt)) || new Date(b.at) - new Date(a.at));
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={cn(iconButton, 'relative')} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}><Bell className="size-[18px]" aria-hidden="true" />{unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold tabular-nums text-night-0">{unread > 9 ? '9+' : unread}</span>}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-[340px] max-w-[calc(100vw-24px)] rounded-lg border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
          <p className="px-2.5 py-2 text-sm font-semibold text-ink-900">Notifications</p>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          {items.length ? items.slice(0, 6).map((item) => <DropdownMenu.Item key={item.key} onSelect={item.open} className="flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2.5 outline-none data-[highlighted]:bg-ink-100"><span className={cn('mt-1.5 size-2 shrink-0 rounded-full', item.readAt ? 'bg-transparent' : 'bg-brand-600')} /><span className="min-w-0"><span className="line-clamp-2 text-sm font-medium text-ink-900">{item.title}</span><span className="text-[12.5px] text-ink-500">{formatDateTime(item.at)}</span></span></DropdownMenu.Item>) : <p className="px-2.5 py-6 text-center text-sm text-ink-500">Nothing new for you.</p>}
          {data?.items.length > 0 && <><DropdownMenu.Separator className="my-1 h-px bg-ink-100" /><DropdownMenu.Item onSelect={() => navigate('/admin/notifications')} className="cursor-pointer rounded-md px-2.5 py-2 text-center text-sm font-medium text-brand-700 outline-none data-[highlighted]:bg-ink-100">See all</DropdownMenu.Item></>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const PageLoader = () => <PageSkeleton />;
const NotForThisRole = () => <EmptyState icon={Lock} title="Your role cannot open this page" description="Ask the system administrator if you need it for your work." action={<Button asChild variant="secondary"><Link to="/admin">Back to dashboard</Link></Button>} />;

/** Admin portal shell — docs/10 §7.1 (shared sidebar 232/72 px, top bar 56 px, Ctrl+K palette). */
export function AdminShell() {
  const { data: me } = useMe();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const sections = useMemo(() => navFor(me, hasPermission), [me]);
  const allowed = useCallback((code) => hasPermission(me, code), [me]);
  const workspace = useWorkspace(sections);
  const grouped = workspace?.exact && workspace.tabs.length > 1;
  // A page of the menu that this role may not open: say so, instead of asking the API and showing its refusal.
  const refused = Boolean(me) && !hasPermission(me, findNavItem(location.pathname)?.permission);
  const paletteItems = useMemo(() => sections.flatMap((section) => section.items.flatMap((entry) => (isModule(entry)
    ? entry.children.map((child) => ({ ...child, icon: child.icon ?? entry.icon, group: `${entry.label}${child.section ? ` · ${child.section}` : ''}` }))
    : [{ ...entry, group: section.title }]))), [sections]);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    // Full-page forms (shared/ui/Drawer) sit beside the sidebar: they read this width from :root.
    document.documentElement.style.setProperty('--app-sidebar-w', collapsed ? '72px' : '232px');
    return () => document.documentElement.style.removeProperty('--app-sidebar-w');
  }, [collapsed]);
  // Full-page forms start below the top bar, so it stays visible while a form is open.
  useEffect(() => {
    document.documentElement.style.setProperty('--app-chrome-h', '56px');
    return () => document.documentElement.style.removeProperty('--app-chrome-h');
  }, []);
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
      <div className="min-h-screen bg-ink-50 has-[[data-form-page]]:bg-white">
        <a href="#admin-main" className="sr-only z-50 rounded-md bg-brand-600 px-4 py-2 text-night-0 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <aside className={cn('fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block print:!hidden', collapsed ? 'w-[72px]' : 'w-[232px]')}>
          <Sidebar sections={sections} collapsed={collapsed} />
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-ink-900/60" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
            <div className="absolute inset-y-0 left-0 w-[280px] animate-[slide-in-left_220ms_var(--ease-out-soft)] shadow-overlay"><Sidebar sections={sections} collapsed={false} onClose={() => setMobileOpen(false)} /></div>
          </div>
        )}
        <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200 print:!pl-0', collapsed ? 'lg:pl-[72px]' : 'lg:pl-[232px]')}>
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-ink-200 bg-white px-4 sm:px-6 print:hidden">
            <RouteProgress key={location.pathname} />
            <button type="button" onClick={() => setMobileOpen(true)} className="flex size-10 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
            <button type="button" onClick={() => setCollapsed((value) => !value)} className={cn(iconButton, 'hidden lg:flex')} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              <PanelLeft className="size-[18px]" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPaletteOpen(true)} className="flex h-9 w-full max-w-sm items-center gap-2.5 rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm text-ink-500 transition hover:border-ink-300 focus-visible:shadow-focus focus-visible:outline-none">
              <Search className="size-4" aria-hidden="true" /><span className="flex-1 text-left">Search</span>
              <kbd className="hidden rounded border border-ink-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-ink-500 sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
              <NotificationsMenu />
              {me && <UserMenu me={me} />}
            </div>
          </header>
          <div className="flex flex-1 flex-col">
            <main id="admin-main" className="portal-main flex-1 px-4 pb-10 pt-5 text-sm short:pt-4 sm:px-6 lg:px-8">
              <div className="mx-auto max-w-[1400px]">
                <PageGroup title={workspace?.group?.label} items={grouped ? workspace.tabs : null}>
                  <div key={location.pathname} className="animate-[page-in_240ms_var(--ease-out-soft)]">
                    {refused ? <NotForThisRole /> : <PermissionContext.Provider value={allowed}><Suspense fallback={<PageLoader />}><Outlet /></Suspense></PermissionContext.Provider>}
                  </div>
                </PageGroup>
              </div>
            </main>
          </div>
        </div>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={paletteItems} />
      </div>
    </Tooltip.Provider>
  );
}
