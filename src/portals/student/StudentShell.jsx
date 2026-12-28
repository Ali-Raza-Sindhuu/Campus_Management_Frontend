import { DropdownMenu } from 'radix-ui';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { BrandMark } from '@/portals/admin/components/Brand';
import { PortalFrame } from '@/portals/shared/PortalFrame';
import { isOpenPage } from '@/portals/shared/PortalSidebar';
import { MenuButton, PortalTools } from '@/portals/shared/PortalTopBar';

/**
 * The face of the student portal — docs/10 §12.6: no sidebar. A crimson bar across the top carries the pages a student
 * opens every day, and three short menus hold the rest. On a phone the menu opens as a sheet of tiles.
 */
export function StudentShell({ sections, identity, photo, ...frame }) {
  const tools = { portal: 'student', home: '/student', identity, photo, noticesTo: '/student/notices' };
  return (
    <PortalFrame portal="student" label="Student portal" sections={sections} contentClassName="max-w-[1180px]" {...frame}
      renderHeader={({ me, openMenu, openSearch }) => (
        <header className="bg-side-900">
          <div className="mx-auto flex h-14 max-w-[1244px] items-center gap-2 px-3 sm:px-6 lg:px-8">
            <MenuButton onClick={openMenu} onColour />
            <Link to="/student" className="mr-auto flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-side-accent lg:mr-5" aria-label="Northbridge, student home">
              <BrandMark onColour /><span className="font-display text-[15px] font-semibold text-side-strong">Northbridge</span>
            </Link>
            <TopNav sections={sections} />
            <PortalTools me={me} onSearch={openSearch} onColour {...tools} />
          </div>
        </header>
      )}
      renderMenu={({ close }) => <PhoneSheet sections={sections} onClose={close} />} />
  );
}

const tab = 'relative flex h-14 items-center gap-1 px-3 text-[13.5px] font-medium outline-none transition-colors focus-visible:bg-side-hover';
const mark = <span className="absolute inset-x-3 bottom-0 h-[3px] bg-side-accent" aria-hidden="true" />;

function TopNav({ sections }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Student portal" className="mr-auto hidden items-center lg:flex">
      {sections.map((section) => (section.title ? <Group key={section.title} section={section} pathname={pathname} /> : section.items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn(tab, isActive ? 'text-side-strong' : 'text-side-text hover:text-side-strong')}>
          {({ isActive }) => <>{item.short ?? item.label}{isActive && mark}</>}
        </NavLink>
      ))))}
    </nav>
  );
}

function Group({ section, pathname }) {
  const open = section.items.some((item) => isOpenPage(item, pathname));
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={cn(tab, 'data-[state=open]:bg-side-hover', open ? 'text-side-strong' : 'text-side-text hover:text-side-strong')}>
        {section.title}<ChevronDown className="size-3.5" aria-hidden="true" />{open && mark}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 min-w-56 rounded-xl border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
          {section.items.map(({ to, label, icon: Icon, badge, ...item }) => (
            <DropdownMenu.Item key={to} asChild>
              <Link to={to} className={cn('flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] outline-none data-[highlighted]:bg-ink-100', isOpenPage({ to, ...item }, pathname) ? 'font-semibold text-brand-700' : 'text-ink-800')}>
                <Icon className="size-[17px] text-ink-500" strokeWidth={1.75} aria-hidden="true" />{label}{badge > 0 && <span className="ml-auto rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold leading-[18px] text-night-0">{badge}</span>}
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function PhoneSheet({ sections, onClose }) {
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" className="absolute inset-0 bg-night-950/60" onClick={onClose} aria-label="Close menu" />
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] animate-[form-in_260ms_var(--ease-out-soft)] overflow-y-auto rounded-t-2xl bg-white px-4 pb-8 pt-3">
        <div className="flex items-center justify-between"><p className="font-display text-base font-semibold text-ink-900">All pages</p><button type="button" onClick={onClose} aria-label="Close menu" className="flex size-10 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"><X className="size-5" aria-hidden="true" /></button></div>
        {sections.map((section) => (
          <div key={section.title ?? 'main'} className="mt-3">
            {section.title && <p className="mb-2 text-[13px] text-ink-500">{section.title}</p>}
            <div className="grid grid-cols-4 gap-2">
              {section.items.map(({ to, end, label, short, icon: Icon }) => (
                <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => cn('flex h-[74px] flex-col items-center justify-center gap-1.5 rounded-xl px-1 text-center text-[12px] leading-tight', isActive ? 'bg-brand-600 text-night-0' : 'bg-ink-100 text-ink-800')}><Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />{short ?? label}</NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
