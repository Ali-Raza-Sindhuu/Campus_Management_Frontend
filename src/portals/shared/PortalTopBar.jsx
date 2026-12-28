import { DropdownMenu } from 'radix-ui';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, LogOut, Menu, Moon, Search, Sun, UserRound } from 'lucide-react';
import { useLogout } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import { Avatar } from '@/portals/admin/components/Brand';
import { AnnouncementsPanel } from './AnnouncementsPanel';

const icon = 'relative flex size-9 shrink-0 items-center justify-center rounded-lg transition focus-visible:outline-none';
/** `onColour`: the buttons sit on the portal's own colour instead of white. */
const tone = (onColour) => cn(icon, onColour ? 'text-side-text hover:bg-side-hover hover:text-side-strong focus-visible:ring-2 focus-visible:ring-side-accent' : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900 focus-visible:shadow-focus');

/** Search, theme, announcements and account: the right-hand end of both portal headers — docs/10 §12.6. */
export function PortalTools({ me, portal, home, identity, photo, noticesTo, onSearch, onColour = false }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const button = tone(onColour);
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button type="button" onClick={onSearch} className={cn('mr-1.5 hidden h-9 w-44 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition focus-visible:outline-none md:flex xl:w-56',
        onColour ? 'bg-side-800 text-side-text hover:text-side-strong focus-visible:ring-2 focus-visible:ring-side-accent' : 'border border-ink-200 bg-ink-50 text-ink-500 hover:border-ink-300 focus-visible:shadow-focus')}>
        <Search className="size-4" aria-hidden="true" /><span className="flex-1 text-left">Search</span><kbd className="text-[11px] font-medium opacity-80">Ctrl K</kbd>
      </button>
      <button type="button" onClick={onSearch} className={cn(button, 'md:hidden')} aria-label="Search"><Search className="size-5" aria-hidden="true" /></button>
      <button type="button" onClick={toggle} className={cn(button, 'hidden sm:flex')} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? <Sun className="size-[18px]" aria-hidden="true" /> : <Moon className="size-[18px]" aria-hidden="true" />}</button>
      <AnnouncementsPanel portal={portal} to={noticesTo} triggerClassName={button} onColour={onColour} />
      {me && <AccountMenu me={me} portal={portal} home={home} identity={identity} photo={photo} dark={dark} onTheme={toggle} />}
    </div>
  );
}

export const MenuButton = ({ onClick, onColour }) => <button type="button" onClick={onClick} className={cn(tone(onColour), 'lg:hidden')} aria-label="Open menu"><Menu className="size-5" aria-hidden="true" /></button>;

function AccountMenu({ me, portal, home, identity, photo, dark, onTheme }) {
  const logout = useLogout();
  const navigate = useNavigate();
  const item = 'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100 [&_svg]:size-4 [&_svg]:text-ink-500';
  const signOut = () => logout.mutate(undefined, { onSettled: () => { navigate(`/${portal}/login`, { replace: true }); toast.success('You have been signed out'); } });
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="ml-1.5 shrink-0 rounded-full transition hover:ring-2 hover:ring-ink-300 focus-visible:shadow-focus focus-visible:outline-none" aria-label="Account menu">{photo ?? <Avatar name={me.user.fullName} />}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={10} className="z-[60] w-64 rounded-xl border border-ink-200 bg-white p-1.5 shadow-overlay">
          <div className="px-2.5 py-2"><p className="truncate text-sm font-semibold text-ink-900">{me.user.fullName}</p><p className="truncate text-[12.5px] text-ink-500">{identity ?? me.user.email}</p></div>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={item} onSelect={() => navigate(`${home}/profile`)}><UserRound />My profile</DropdownMenu.Item>
          <DropdownMenu.Item className={item} onSelect={() => navigate(`${home}/change-password`)}><KeyRound />Password and sign-in</DropdownMenu.Item>
          <DropdownMenu.Item className={cn(item, 'sm:hidden')} onSelect={onTheme}>{dark ? <Sun /> : <Moon />}{dark ? 'Light theme' : 'Dark theme'}</DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item className={cn(item, 'text-danger-700 [&_svg]:text-danger-700')} onSelect={signOut}><LogOut />Sign out</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
