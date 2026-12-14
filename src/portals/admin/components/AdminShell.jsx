import { Suspense, useEffect, useMemo, useState } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ChevronDown, ChevronsLeft, ChevronsRight, KeyRound, LogOut, Menu, Search, UserRound, X } from 'lucide-react';
import { hasPermission, useLogout, useMe } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { findNavItem, isModule, navFor } from '../nav';
import { Avatar, BrandMark } from './Brand';
import { CommandPalette } from './CommandPalette';

const COLLAPSE_KEY = 'nbu.admin.sidebarCollapsed';

const linkBase = 'group relative flex items-center gap-3 rounded-lg transition-colors';

function SidebarLink({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  const link = (
    <NavLink to={item.to} end={item.end} onClick={onNavigate}
    className={({ isActive }) => cn(linkBase, 'h-10 px-3 text-[15px] font-medium', collapsed && 'justify-center px-0',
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

/** Flat children of a module. Section metadata remains available to search, but is not shown in the sidebar. */
function ModuleChildren({ module, onNavigate, flyout = false }) {
  return module.children.map((child) => (
    <NavLink key={child.id} to={child.to} end={child.end} onClick={onNavigate}
      className={({ isActive }) => cn('relative flex h-9 items-center rounded-md pr-2 text-[14px] transition-colors',
        flyout ? 'px-3' : 'pl-[38px]',
        isActive ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}>
      {({ isActive }) => (
        <>
          {!flyout && <span className={cn('absolute left-[18px] top-1/2 size-1.5 -translate-y-1/2 rounded-full transition', isActive ? 'scale-125 bg-brand-400 shadow-[0_0_0_3px_rgb(204_42_76/0.25)]' : 'bg-ink-600')} aria-hidden="true" />}
          <span className="truncate">{child.label}</span>
        </>
      )}
    </NavLink>
  ));
}

function SidebarModule({ module, open, active, onToggle, collapsed, onNavigate }) {
  const Icon = module.icon;
  if (collapsed) {
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={cn(linkBase, 'h-10 w-full justify-center outline-none focus-visible:shadow-focus', active ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-900')} aria-label={module.label}>
          {active && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-500" aria-hidden="true" />}
          <Icon className={cn('size-[18px]', active ? 'text-brand-600' : 'text-ink-400')} aria-hidden="true" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="right" align="start" sideOffset={14} className="z-50 max-h-[80vh] w-64 overflow-y-auto rounded-xl border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
            <p className="flex items-center gap-2 px-3 pb-1.5 pt-2 text-sm font-bold text-ink-900"><Icon className="size-4 text-brand-600" aria-hidden="true" />{module.label}</p>
            <ModuleChildren module={module} flyout onNavigate={onNavigate} />
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }
  const panelId = `nav-${module.key}`;
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId}
        className={cn(linkBase, 'h-10 w-full px-3 text-left text-[15px] font-medium outline-none focus-visible:shadow-focus', active ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}>
        <Icon className={cn('size-[18px] shrink-0', active ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-700')} aria-hidden="true" />
        <span className="flex-1 truncate">{module.label}</span>
        <ChevronDown className={cn('size-4 shrink-0 text-ink-400 transition-transform duration-200', open && 'rotate-180 text-brand-600')} aria-hidden="true" />
      </button>
      <div id={panelId} className={cn('grid transition-[grid-template-rows] duration-300 ease-[var(--ease-out-soft)]', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')} inert={!open || undefined}>
        <div className="overflow-hidden">
          <div className="relative space-y-px pb-2 pt-0.5 before:absolute before:bottom-3 before:left-[20px] before:top-1 before:w-px before:bg-ink-200">
            <ModuleChildren module={module} onNavigate={onNavigate} />
          </div>
        </div>
      </div>
    </div>
  );
}

const OPEN_KEY = 'nbu.admin.openModules';

function Sidebar({ sections, collapsed, onToggle, onNavigate, mobile = false }) {
  const { pathname } = useLocation();
  const activeKey = findNavItem(pathname)?.moduleKey;
  const [openKey, setOpenKey] = useState(() => {
    const stored = localStorage.getItem(OPEN_KEY);
    if (!stored) return null;
    try {
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.at(-1) ?? null : parsed;
    } catch { return stored; }
  });
  useEffect(() => { if (activeKey) setOpenKey(activeKey); }, [activeKey]);
  useEffect(() => {
    if (openKey) localStorage.setItem(OPEN_KEY, openKey);
    else localStorage.removeItem(OPEN_KEY);
  }, [openKey]);
  const toggle = (key) => setOpenKey((current) => (current === key ? null : key));

  return (
    <div className="flex h-full flex-col bg-white shadow-sm">
      <div className={cn('flex min-h-16 shrink-0 items-center gap-3 border-b border-ink-200', collapsed ? 'flex-col justify-center px-0 py-3' : 'px-5')}>
        <BrandMark />
        {!collapsed && <span className="leading-tight"><span className="block font-display text-[15px] font-extrabold text-ink-900">Northbridge</span><span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-ink-500">Admin portal</span></span>}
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
                ? <SidebarModule key={entry.key} module={entry} open={openKey === entry.key} active={entry.key === activeKey} onToggle={() => toggle(entry.key)} collapsed={collapsed} onNavigate={onNavigate} />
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

const PageLoader = () => <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading"><span className="size-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /></div>;

/** Admin portal shell — docs/10 §7.1 (dark sidebar 264/72 px, top bar 64 px, Ctrl+K palette). */
export function AdminShell() {
  const { data: me } = useMe();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const sections = useMemo(() => navFor(me, hasPermission), [me]);
  const paletteItems = useMemo(() => sections.flatMap((section) => section.items.flatMap((entry) => (isModule(entry)
    ? entry.children.map((child) => ({ ...child, icon: child.icon ?? entry.icon, group: `${entry.label}${child.section ? ` · ${child.section}` : ''}` }))
    : [{ ...entry, group: section.title }]))), [sections]);

  useEffect(() => { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); }, [collapsed]);
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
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
            <button type="button" onClick={() => setMobileOpen(true)} className="flex size-10 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
            <button type="button" onClick={() => setPaletteOpen(true)} className="flex h-10 w-full max-w-md items-center gap-3 rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm text-ink-500 transition hover:border-ink-300 hover:bg-white focus-visible:shadow-focus focus-visible:outline-none">
              <Search className="size-4" aria-hidden="true" /><span className="flex-1 text-left">Search pages…</span>
              <kbd className="hidden rounded border border-ink-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-ink-500 sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              <Link to="/" target="_blank" rel="noreferrer" className="hidden h-10 items-center rounded-lg px-3 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900 xl:flex">View website</Link>
              {me && <UserMenu me={me} />}
            </div>
          </header>
          <main id="admin-main" className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1400px]"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></div>
          </main>
        </div>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={paletteItems} />
      </div>
    </Tooltip.Provider>
  );
}
