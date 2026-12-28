import { Suspense, useEffect, useMemo, useState } from 'react';
import { Tooltip } from 'radix-ui';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MoreHorizontal } from 'lucide-react';
import { useMe } from '@/features/identity/queries';
import { usePortalIdentity } from '@/shared/hooks/usePortalIdentity';
import { cn } from '@/shared/lib/cn';
import { PageSkeleton, RouteProgress } from '@/shared/ui/Loader';
import { PageGroupProvider } from '@/shared/ui/PageGroup';
import { CommandPalette } from '@/portals/admin/components/CommandPalette';
import { isOpenPage } from './PortalSidebar';

/**
 * What the student and teacher portals share behind their different faces — docs/10 §12.6, docs/14 "Shared rules":
 * session handling, search, the theme, the phone bar and the page area. The look comes from the portal:
 *
 * `renderHeader({ me, pageName, openMenu, openSearch })` · `renderMenu({ close })`, the phone menu · `aside`, a fixed
 * element beside the page with its width in `asideWidth` · `titleInHeader` when the header already shows the page name.
 * `sections`: [{ title, items: [{ label, to, icon, end?, badge? }] }] · `primary`: the `to` values of the phone bar ·
 * `courses`: [{ id, label, group, to, icon }], the person's own courses or sections for the search.
 */
export function PortalFrame({ portal, label, sections, primary, courses = [], aside, asideWidth = '0px', renderHeader, renderMenu, titleInHeader = false, className, contentClassName }) {
  usePortalIdentity(portal);
  const { data: me } = useMe();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const items = sections.flatMap((section) => section.items);
  const bottom = primary.map((to) => items.find((item) => item.to === to)).filter(Boolean);
  const pages = useMemo(() => [...sections.flatMap((section) => section.items.map((item) => ({ id: item.to, label: item.label, group: section.title ?? label, to: item.to, icon: item.icon }))), ...courses], [sections, courses, label]);

  useEffect(() => { setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  useEffect(() => {
    // Full-page forms (shared/ui/Drawer) sit beside the rail and below the header: they read both sizes from :root.
    const root = document.documentElement;
    root.style.setProperty('--app-sidebar-w', asideWidth);
    root.style.setProperty('--app-chrome-h', '56px');
    return () => { for (const name of ['--app-sidebar-w', '--app-chrome-h']) root.style.removeProperty(name); root.classList.remove('dark'); };
  }, [asideWidth]);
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

  const pageName = items.find((item) => isOpenPage(item, pathname))?.label ?? (pathname.endsWith('/profile') ? 'My profile' : label);
  return (
    <Tooltip.Provider>
      <div className="min-h-screen overflow-x-clip bg-ink-50 print:bg-white">
        <a href="#portal-main" className="sr-only z-50 rounded-md bg-brand-600 px-4 py-2 text-night-0 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        {aside}
        {menuOpen && renderMenu({ close: () => setMenuOpen(false) })}
        <div className={cn('flex min-h-screen flex-col print:pl-0', className)}>
          <div className="sticky top-0 z-20 print:hidden">
            {renderHeader({ me, pageName, openMenu: () => setMenuOpen(true), openSearch: () => setSearchOpen(true) })}
            <RouteProgress key={pathname} />
          </div>
          <main id="portal-main" className="portal-main flex-1 px-4 pb-24 pt-5 text-sm sm:px-6 lg:px-8 lg:pb-12 short:lg:pt-4">
            <div className={cn('mx-auto', contentClassName)}>
              <PageGroupProvider value={titleInHeader ? portal : null}>
                <div key={pathname} className="animate-[page-in_240ms_var(--ease-out-soft)]"><Suspense fallback={<PageSkeleton variant="dashboard" />}><Outlet /></Suspense></div>
              </PageGroupProvider>
            </div>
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
