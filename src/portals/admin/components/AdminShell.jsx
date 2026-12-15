import { Suspense, useEffect, useMemo, useState } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ChevronDown, ChevronsLeft, ChevronsRight, KeyRound, LogOut, Menu, Search, UserRound, X } from 'lucide-react';
import { hasPermission, useLogout, useMe } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { findNavItem, groupsOf, isModule, navFor } from '../nav';
import { PageGroupHeader, PageGroupProvider } from '@/shared/ui/PageGroup';
import { PageSkeleton, RouteProgress } from '@/shared/ui/Loader';
import { Avatar, BrandMark } from './Brand';
import { CommandPalette } from './CommandPalette';

const COLLAPSE_KEY = 'nbu.admin.sidebarCollapsed';

const linkBase = 'group relative flex items-center gap-3 rounded-lg transition-colors';

function SidebarLink({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  const link = (
    <NavLink to={item.to} end={item.end} onClick={onNavigate}
    className={({ isActive }) => cn(linkBase, 'h-10 px-3 text-[14px] font-medium', collapsed && 'justify-center px-0',
        isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}>
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-500" aria-hidden="true" />}
          <Icon className={cn('size-[18px] shrink-0', isActive ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-700')} aria-hidden="true" />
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
      className={cn(linkBase, 'h-10 px-3 text-[14px] font-medium outline-none focus-visible:shadow-focus', collapsed && 'justify-center px-0',
        active ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}>
      {active && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-600" aria-hidden="true" />}
      <Icon className={cn('size-[18px] shrink-0', active ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-700')} aria-hidden="true" />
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
 * Module bar — the active module's GROUPS as one tab bar (docs/13 §1 v2.1). A group with several pages is one page
 * whose segmented tabs sit in its header (PageGroupHeader), so the bar stays short: Academics → Overview · Structure · …
 */
function ModuleTabs({ workspace }) {
  if (!workspace || workspace.groups.length < 2) return null;
  const { module, groups, group: activeGroup } = workspace;
  const Icon = module.icon;
  return (
    <div className="sticky top-16 z-10 border-b border-ink-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <span className="hidden shrink-0 items-center gap-2 border-r border-ink-200 py-3 pr-4 text-sm font-semibold text-ink-900 md:flex">
          <Icon className="size-4 text-brand-600" aria-hidden="true" />{module.label}
        </span>
        <nav aria-label={`${module.label} sections`} className="-mb-px flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          {groups.map((group, index) => {
            const active = group.key === activeGroup?.key;
            return (
              <Link key={group.key} to={group.to} aria-current={active ? 'page' : undefined}
                className={cn('flex h-12 shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-[13.5px] font-medium transition-colors',
                  active ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:border-ink-300 hover:text-ink-900')}>
                {groupLabel(group, index)}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

function Sidebar({ sections, collapsed, onToggle, onNavigate, mobile = false }) {
  const { pathname } = useLocation();
  const activeKey = findNavItem(pathname)?.moduleKey;

  return (
    <div className="flex h-full flex-col bg-white shadow-sm">
      <div className={cn('flex min-h-16 shrink-0 items-center gap-3 border-b border-ink-200', collapsed ? 'flex-col justify-center px-0 py-3' : 'px-5')}>
        <BrandMark />
        {!collapsed && <span className="leading-tight"><span className="block font-display text-[15px] font-semibold text-ink-900">Northbridge</span><span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-ink-500">Admin portal</span></span>}
        {!mobile && (
          <button type="button" onClick={onToggle} className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-50 hover:text-ink-900', !collapsed && 'ml-auto')} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronsRight className="size-[18px]" aria-hidden="true" /> : <ChevronsLeft className="size-[18px]" aria-hidden="true" />}
          </button>
        )}
        {mobile && <button type="button" onClick={onNavigate} className="ml-auto flex size-9 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900" aria-label="Close menu"><X className="size-5" /></button>}
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:var(--color-ink-300)_transparent] [scrollbar-width:thin]">
        {sections.map((section) => (
          <div key={section.title} className="mb-5">
            {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-ink-200" aria-hidden="true" /> : <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">{section.title}</p>}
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
      <DropdownMenu.Trigger className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition hover:bg-ink-100 focus-visible:shadow-focus focus-visible:outline-none" aria-label="Account menu">
        <Avatar name={me.user.fullName} size="sm" />
        <span className="hidden text-left leading-tight md:block"><span className="block text-sm font-semibold text-ink-900">{me.user.fullName}</span><span className="block text-xs text-ink-500">{me.roles[0]?.name ?? 'Staff'}</span></span>
        <ChevronDown className="hidden size-4 text-ink-400 md:block" aria-hidden="true" />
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
    document.documentElement.style.setProperty('--app-chrome-h', showsModuleTabs ? '113px' : '64px');
    return () => document.documentElement.style.removeProperty('--app-chrome-h');
  }, [showsModuleTabs]);
  useEffect(() => { setMobileOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, [location.pathname]);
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
        <aside className={cn('fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block', collapsed ? 'w-[72px]' : 'w-[264px]')}>
          <Sidebar sections={sections} collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
        </aside>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-ink-900/60" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
            <div className="absolute inset-y-0 left-0 w-[280px] animate-[slide-in-left_220ms_var(--ease-out-soft)] shadow-overlay"><Sidebar sections={sections} collapsed={false} mobile onNavigate={() => setMobileOpen(false)} /></div>
          </div>
        )}
        <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]')}>
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-200 bg-white px-4 shadow-xs sm:px-6">
            <RouteProgress key={location.pathname} />
            <button type="button" onClick={() => setMobileOpen(true)} className="flex size-10 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
            <button type="button" onClick={() => setPaletteOpen(true)} className="flex h-9 w-full max-w-md items-center gap-3 rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm text-ink-500 transition hover:border-ink-300 hover:bg-white focus-visible:shadow-focus focus-visible:outline-none">
              <Search className="size-4" aria-hidden="true" /><span className="flex-1 text-left">Search pages…</span>
              <kbd className="hidden rounded border border-ink-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-ink-500 sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              <Link to="/" target="_blank" rel="noreferrer" className="hidden h-9 items-center rounded-lg px-3 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900 xl:flex">View website</Link>
              {me && <UserMenu me={me} />}
            </div>
          </header>
          <ModuleTabs workspace={workspace} />
          <main id="admin-main" className="portal-main flex-1 px-4 py-7 text-sm sm:px-6 lg:px-8">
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
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={paletteItems} />
      </div>
    </Tooltip.Provider>
  );
}
