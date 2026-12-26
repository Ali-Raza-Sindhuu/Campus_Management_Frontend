import { DropdownMenu } from 'radix-ui';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, LogOut, Menu, Moon, PanelLeft, Search, Sun, UserRound } from 'lucide-react';
import { useLogout } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { firstName } from '@/shared/lib/names';
import { useTheme } from '@/shared/lib/theme';
import { Avatar } from '@/portals/admin/components/Brand';
import { AnnouncementsPanel } from './AnnouncementsPanel';
import { dayLong, nowInPakistan } from './kit';

export const topIcon = 'relative flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-600 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none';

/** Top bar of the student and teacher portals — docs/10 §7.1a. */
export function PortalTopBar({ me, portal, home, identity, photo, pageName, atHome, collapsed, onCollapse, noticesTo, onMenu, onSearch }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-ink-200 bg-white px-3 sm:px-6 lg:h-[72px] lg:px-8 print:hidden">
      <button type="button" onClick={onMenu} className={cn(topIcon, 'lg:hidden')} aria-label="Open menu"><Menu className="size-5" aria-hidden="true" /></button>
      <button type="button" onClick={onCollapse} className={cn(topIcon, 'hidden lg:flex')} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}><PanelLeft className="size-[18px]" aria-hidden="true" /></button>
      <p className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-display text-[16px] font-semibold tracking-tight text-ink-900 lg:text-[19px]">{atHome && me ? `Welcome back, ${firstName(me.user.fullName)}` : pageName}</span>
        {atHome && <span className="hidden text-[13px] text-ink-500 lg:block">{dayLong(nowInPakistan().date)}</span>}
      </p>
      <button type="button" onClick={onSearch} className="hidden h-10 w-64 items-center gap-2.5 rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-500 transition hover:border-ink-300 focus-visible:shadow-focus focus-visible:outline-none md:flex xl:w-80">
        <Search className="size-4" aria-hidden="true" /><span className="flex-1 text-left">Search</span><kbd className="rounded border border-ink-200 bg-ink-50 px-1.5 py-0.5 text-[11px] font-medium text-ink-500">Ctrl K</kbd>
      </button>
      <button type="button" onClick={onSearch} className={cn(topIcon, 'md:hidden')} aria-label="Search"><Search className="size-5" aria-hidden="true" /></button>
      <button type="button" onClick={toggle} className={cn(topIcon, 'hidden sm:flex')} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}</button>
      <AnnouncementsPanel portal={portal} to={noticesTo} triggerClassName={topIcon} />
      {me && <AccountMenu me={me} portal={portal} home={home} identity={identity} photo={photo} dark={dark} onTheme={toggle} />}
    </header>
  );
}

function AccountMenu({ me, portal, home, identity, photo, dark, onTheme }) {
  const logout = useLogout();
  const navigate = useNavigate();
  const item = 'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100 [&_svg]:size-4 [&_svg]:text-ink-500';
  const signOut = () => logout.mutate(undefined, { onSettled: () => { navigate(`/${portal}/login`, { replace: true }); toast.success('You have been signed out'); } });
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="ml-1 shrink-0 rounded-full transition hover:ring-2 hover:ring-ink-200 focus-visible:shadow-focus focus-visible:outline-none" aria-label="Account menu">{photo ?? <Avatar name={me.user.fullName} />}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={10} className="z-[60] w-64 rounded-xl border border-ink-200 bg-white p-1.5 shadow-overlay">
          <div className="px-2.5 py-2"><p className="truncate text-sm font-semibold text-ink-900">{me.user.fullName}</p><p className="truncate text-[12.5px] text-ink-500">{identity ?? me.user.email}</p></div>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={item} onSelect={() => navigate(`${home}/profile`)}><UserRound />My profile</DropdownMenu.Item>
          <DropdownMenu.Item className={item} onSelect={() => navigate(`${home}/change-password`)}><KeyRound />Change password</DropdownMenu.Item>
          <DropdownMenu.Item className={cn(item, 'sm:hidden')} onSelect={onTheme}>{dark ? <Sun /> : <Moon />}{dark ? 'Light theme' : 'Dark theme'}</DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={cn(item, 'text-danger-700 [&_svg]:text-danger-700')} onSelect={signOut}><LogOut />Sign out</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
