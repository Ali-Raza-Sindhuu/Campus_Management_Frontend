import { Suspense, useEffect, useMemo, useState } from 'react';
import { Tooltip } from 'radix-ui';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MoreHorizontal } from 'lucide-react';
import { useMe } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { PageSkeleton, RouteProgress } from '@/shared/ui/Loader';
import { PageGroupProvider } from '@/shared/ui/PageGroup';
import { CommandPalette } from '@/portals/admin/components/CommandPalette';
import { PortalSidebar, isOpenPage } from './PortalSidebar';
import { PortalTopBar } from './PortalTopBar';

const COLLAPSE_KEY = 'nbu.portal.sidebarCollapsed';
const FOLD_KEY = 'nbu.portal.foldedGroups';
const readFolded = () => { try { const list = JSON.parse(localStorage.getItem(FOLD_KEY)); return Array.isArray(list) ? list : []; } catch { return []; } };

/**
 * Shell of the student and teacher portals — docs/14 "Shared rules", docs/10 §7.1a: the shared sidebar that folds, a top bar,
 * and on a phone the four most used pages in a bottom bar with the rest behind "More".
 *
 * `sections`: [{ title, items: [{ label, to, icon, end?, badge? }] }] · `primary`: the `to` values of the bottom bar ·
 * `courses`: [{ id, label, group, to, icon }], the person's own courses or sections for the search.
 */
export function PortalShell({ portal, label, home, sections, primary, identity, photo, noticesTo, courses = [] }) {
  const { data: me } = useMe();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [folded, setFolded] = useState(readFolded);
  const items = sections.flatMap((section) => section.items);
  const bottom = primary.map((to) => items.find((item) => item.to === to)).filter(Boolean);
  const pages = useMemo(() => [...sections.flatMap((section) => section.items.map((item) => ({ id: item.to, label: item.label, group: section.title ?? label, to: item.to, icon: item.icon }))), ...courses], [sections, courses, label]);
  const fold = (title) => setFolded((list) => (list.includes(title) ? list.filter((name) => name !== title) : [...list, title]));

  useEffect(() => { setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  useEffect(() => { localStorage.setItem(FOLD_KEY, JSON.stringify(folded)); }, [folded]);
  useEffect(() => {
    // Full-page forms (shared/ui/Drawer) sit beside the sidebar and below the top bar: they read both sizes from :root.
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    document.documentElement.style.setProperty('--app-sidebar-w', collapsed ? '72px' : '256px');
  }, [collapsed]);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const size = () => document.documentElement.style.setProperty('--app-chrome-h', wide.matches ? '72px' : '64px');
    size(); wide.addEventListener('change', size);
    return () => { wide.removeEventListener('change', size); for (const name of ['--app-sidebar-w', '--app-chrome-h']) document.documentElement.style.removeProperty(name); document.documentElement.classList.remove('dark'); };
  }, []);
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen((open) => !open); }
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const onAuthError = (event) => {
      if (event.detail.code === 'PASSWORD_CHANGE_REQUIRED') { navigate(`/${portal}/change-password`, { replace: true }); return; }
      toast.error('Your session has ended. Please sign in again.');
      navigate(`/${portal}/login?next=${encodeURIComponent(pathname + search)}`, { replace: true });
    };
    window.addEventListener('cms:auth-error', onAuthError);
    return () => window.removeEventListener('cms:auth-error', onAuthError);
  }, [navigate, pathname, search, portal]);

  const side = { label, home, sections, folded, onFold: fold };
  return (
    <Tooltip.Provider>
      <div className="min-h-screen bg-ink-50 print:bg-white">
        <a href="#portal-main" className="sr-only z-50 rounded-md bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <aside className={cn('fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block print:hidden', collapsed ? 'w-[72px]' : 'w-64')}><PortalSidebar {...side} collapsed={collapsed} /></aside>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-ink-900/60" onClick={() => setMenuOpen(false)} aria-label="Close menu" />
            <div className="absolute inset-y-0 left-0 w-[280px] animate-[slide-in-left_220ms_var(--ease-out-soft)] shadow-overlay"><PortalSidebar {...side} onClose={() => setMenuOpen(false)} /></div>
          </div>
        )}
        <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200 print:pl-0', collapsed ? 'lg:pl-[72px]' : 'lg:pl-64')}>
          <PortalTopBar me={me} portal={portal} home={home} identity={identity} photo={photo} noticesTo={noticesTo} pageName={items.find((item) => isOpenPage(item, pathname))?.label ?? (pathname.endsWith('/profile') ? 'My profile' : label)} atHome={pathname === home} collapsed={collapsed} onCollapse={() => setCollapsed((value) => !value)} onMenu={() => setMenuOpen(true)} onSearch={() => setSearchOpen(true)} />
          <RouteProgress key={pathname} />
          <main id="portal-main" className="portal-main flex-1 px-4 pb-24 pt-5 text-sm sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
            <div className="mx-auto max-w-[1320px]"><PageGroupProvider value={portal}><div key={pathname} className="animate-[page-in_240ms_var(--ease-out-soft)]"><Suspense fallback={<PageSkeleton variant="dashboard" />}><Outlet /></Suspense></div></PageGroupProvider></div>
          </main>
        </div>
        <nav aria-label="Main pages" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
          {bottom.map(({ to, end, icon: Icon, short, label: text }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', isActive ? 'text-brand-700' : 'text-ink-500')}><Icon className="size-5" aria-hidden="true" />{short ?? text}</NavLink>
          ))}
          <button type="button" onClick={() => setMenuOpen(true)} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-500"><MoreHorizontal className="size-5" aria-hidden="true" />More</button>
        </nav>
        <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} items={pages} placeholder={portal === 'student' ? 'Search pages and courses…' : 'Search pages and sections…'} />
      </div>
    </Tooltip.Provider>
  );
}
