import { Suspense, useEffect, useState } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ChevronsUpDown, LogOut, Menu, Moon, MoreHorizontal, Sun, UserRound, X } from 'lucide-react';
import { useLogout, useMe } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import { PageSkeleton, RouteProgress } from '@/shared/ui/Loader';
import { Avatar, BrandMark } from '@/portals/admin/components/Brand';

/**
 * Shell of the student and teacher portals — docs/14 "Shared rules", docs/10 §7.1.
 * Same grey surface and white active pill as the admin portal; on a phone the four most used pages
 * sit in a bottom bar and the rest behind "More".
 *
 * `sections`: [{ title, items: [{ label, to, icon, end?, badge? }] }] · `primary`: the `to` values of the bottom bar.
 */
export function PortalShell({ portal, label, home, sections, primary, identity, photo, banner }) {
  const { data: me } = useMe();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = sections.flatMap((section) => section.items);
  const bottom = primary.map((to) => items.find((item) => item.to === to)).filter(Boolean);

  useEffect(() => { setOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  useEffect(() => {
    document.documentElement.style.setProperty('--app-sidebar-w', '248px');
    document.documentElement.style.setProperty('--app-chrome-h', '64px');
    return () => { for (const name of ['--app-sidebar-w', '--app-chrome-h']) document.documentElement.style.removeProperty(name); document.documentElement.classList.remove('dark'); };
  }, []);
  useEffect(() => {
    const onAuthError = (event) => {
      if (event.detail.code === 'PASSWORD_CHANGE_REQUIRED') { navigate('/admin/change-password', { replace: true }); return; }
      toast.error('Your session has ended. Please sign in again.');
      navigate(`/${portal}/login?next=${encodeURIComponent(pathname + search)}`, { replace: true });
    };
    window.addEventListener('cms:auth-error', onAuthError);
    return () => window.removeEventListener('cms:auth-error', onAuthError);
  }, [navigate, pathname, search, portal]);

  const nav = (
    <nav aria-label={label} className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
      {sections.map((section) => (
        <div key={section.title ?? 'home'} className="mb-4">
          {section.title && <p className="mb-1 px-3 text-[12px] font-medium text-ink-500">{section.title}</p>}
          <div className="space-y-0.5">{section.items.map((item) => <SideLink key={item.to} item={item} />)}</div>
        </div>
      ))}
    </nav>
  );
  const head = <Link to={home} className="flex h-16 shrink-0 items-center gap-3 px-5"><BrandMark /><span className="leading-tight"><span className="block font-display text-[15px] font-semibold text-ink-900">Northbridge</span><span className="block text-[12px] text-ink-500">{label}</span></span></Link>;

  return (
    <Tooltip.Provider>
      <div className="min-h-screen bg-ink-50 print:bg-white">
        <a href="#portal-main" className="sr-only z-50 rounded-md bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-ink-100 lg:flex print:hidden">
          {head}{nav}
          {me && <div className="p-3"><AccountMenu me={me} portal={portal} home={home} identity={identity} photo={photo} /></div>}
        </aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" className="absolute inset-0 bg-ink-900/60" onClick={() => setOpen(false)} aria-label="Close menu" />
            <div className="absolute inset-y-0 left-0 flex w-[280px] animate-[slide-in-left_220ms_var(--ease-out-soft)] flex-col bg-ink-100 shadow-overlay">
              <div className="flex items-center justify-between pr-3">{head}<button type="button" onClick={() => setOpen(false)} className="flex size-9 items-center justify-center rounded-md text-ink-500 hover:text-ink-900" aria-label="Close menu"><X className="size-5" /></button></div>
              {nav}
              {me && <div className="p-3"><AccountMenu me={me} portal={portal} home={home} identity={identity} photo={photo} /></div>}
            </div>
          </div>
        )}
        <div className="flex min-h-screen flex-col lg:pl-[248px] print:pl-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 bg-ink-50/95 px-4 backdrop-blur lg:hidden print:hidden">
            <button type="button" onClick={() => setOpen(true)} className="flex size-10 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100" aria-label="Open menu"><Menu className="size-5" /></button>
            <span className="font-display text-[15px] font-semibold text-ink-900">{items.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)))?.label ?? label}</span>
          </header>
          <RouteProgress key={pathname} />
          <main id="portal-main" className="portal-main flex-1 px-4 pb-24 pt-2 text-sm sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
            <div className="mx-auto max-w-[1240px]">
              {banner}
              <Suspense fallback={<PageSkeleton variant="dashboard" />}><Outlet /></Suspense>
            </div>
          </main>
        </div>
        <nav aria-label="Main pages" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
          {bottom.map(({ to, end, icon: Icon, short, label: text }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', isActive ? 'text-brand-700' : 'text-ink-500')}><Icon className="size-5" aria-hidden="true" />{short ?? text}</NavLink>
          ))}
          <button type="button" onClick={() => setOpen(true)} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-500"><MoreHorizontal className="size-5" aria-hidden="true" />More</button>
        </nav>
      </div>
    </Tooltip.Provider>
  );
}

function SideLink({ item }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.to} end={item.end} className={({ isActive }) => cn('group flex h-9 items-center gap-3 rounded-lg px-3 text-[14px] font-medium transition-colors focus-visible:shadow-focus focus-visible:outline-none', isActive ? 'bg-white text-ink-900 shadow-xs ring-1 ring-ink-200' : 'text-ink-600 hover:bg-ink-200/60 hover:text-ink-900')}>
      {({ isActive }) => <><Icon className={cn('size-[18px] shrink-0', isActive ? 'text-brand-600' : 'text-ink-500 group-hover:text-ink-700')} aria-hidden="true" /><span className="flex-1 truncate">{item.label}</span>{item.badge > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold tabular-nums leading-[18px] text-white">{item.badge}</span>}</>}
    </NavLink>
  );
}

function AccountMenu({ me, portal, home, identity, photo }) {
  const logout = useLogout();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const item = 'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100 [&_svg]:size-4 [&_svg]:text-ink-500';
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-ink-200/60 focus-visible:shadow-focus focus-visible:outline-none" aria-label="Account menu">
        {photo ?? <Avatar name={me.user.fullName} />}
        <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13.5px] font-semibold text-ink-900">{me.user.fullName}</span><span className="block truncate text-[12px] text-ink-500">{identity ?? me.user.email}</span></span>
        <ChevronsUpDown className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top" align="start" sideOffset={8} className="z-[60] w-[224px] rounded-lg border border-ink-200 bg-white p-1.5 shadow-overlay">
          <DropdownMenu.Item className={item} onSelect={() => navigate(`${home}/profile`)}><UserRound />My profile</DropdownMenu.Item>
          <DropdownMenu.Item className={item} onSelect={toggle}>{theme === 'dark' ? <Sun /> : <Moon />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}</DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={cn(item, 'text-danger-700 [&_svg]:text-danger-700')} onSelect={() => logout.mutate(undefined, { onSettled: () => { navigate(`/${portal}/login`, { replace: true }); toast.success('You have been signed out'); } })}><LogOut />Sign out</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
