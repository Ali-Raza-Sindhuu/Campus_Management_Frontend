import { DropdownMenu } from 'radix-ui';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { BrandMark } from '@/portals/admin/components/Brand';
import { PortalFrame } from '@/portals/shared/PortalFrame';
import { PortalSidebar, isOpenPage } from '@/portals/shared/PortalSidebar';
import { MenuButton, PortalTools } from '@/portals/shared/PortalTopBar';

/**
 * The face of the teacher portal — docs/10 §12.6: a navy rail with the daily pages as icon and word, the person's own
 * paperwork in one flyout, and a white bar with the page name. Everything for a class is one press away.
 */
export function TeacherShell({ sections, identity, ...frame }) {
  const tools = { portal: 'teacher', home: '/teacher', identity, noticesTo: '/teacher/announcements' };
  return (
    <PortalFrame portal="teacher" label="Teacher portal" sections={sections} titleInHeader asideWidth="92px" className="lg:pl-[92px]" contentClassName="max-w-[1320px]" {...frame}
      aside={<Rail sections={sections} />}
      renderHeader={({ me, pageName, openMenu, openSearch }) => (
        <header className="flex h-14 items-center gap-2 border-b border-ink-200 bg-white px-3 sm:px-6 lg:px-8">
          <MenuButton onClick={openMenu} />
          <p className="min-w-0 flex-1 truncate font-display text-[17px] font-semibold tracking-tight text-ink-900">{pageName}</p>
          <PortalTools me={me} onSearch={openSearch} {...tools} />
        </header>
      )}
      renderMenu={({ close }) => (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-night-950/60" onClick={close} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-[280px] animate-[slide-in-left_220ms_var(--ease-out-soft)] shadow-overlay"><PortalSidebar label="Teacher portal" home="/teacher" sections={sections} folded={[]} onClose={close} /></div>
        </div>
      )} />
  );
}

const cell = 'group relative flex h-[58px] w-full flex-col items-center justify-center gap-1 rounded-xl text-[11.5px] font-medium leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-side-accent short:h-[52px]';
const look = (active) => (active ? 'bg-side-active text-side-strong' : 'text-side-text hover:bg-side-hover hover:text-side-strong');

function Rail({ sections }) {
  const { pathname } = useLocation();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[92px] flex-col bg-side-900 lg:flex print:hidden">
      <Link to="/teacher" className="flex h-14 shrink-0 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-side-accent" aria-label="Northbridge, teacher home"><BrandMark /></Link>
      <nav aria-label="Teacher portal" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2 [scrollbar-width:none] short:py-1">
        {sections.map((section) => (section.title ? <Flyout key={section.title} section={section} pathname={pathname} /> : section.items.map(({ to, label, short, icon: Icon, badge, ...item }) => {
          const active = isOpenPage({ to, ...item }, pathname);
          return (
            <Link key={to} to={to} aria-current={active ? 'page' : undefined} className={cn(cell, look(active))}>
              <Icon className="size-[19px]" strokeWidth={1.75} aria-hidden="true" />{short ?? label}
              {badge > 0 && <span className="absolute right-3 top-1.5 min-w-[17px] rounded-full bg-side-accent px-1 text-center text-[10.5px] font-semibold leading-[17px] text-side-900" aria-label={`${badge} waiting`}>{badge}</span>}
            </Link>
          );
        })))}
      </nav>
    </aside>
  );
}

function Flyout({ section, pathname }) {
  const Icon = section.icon;
  const active = section.items.some((item) => isOpenPage(item, pathname));
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={cn(cell, look(active), 'data-[state=open]:bg-side-hover')}><Icon className="size-[19px]" strokeWidth={1.75} aria-hidden="true" />{section.title}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content side="right" align="end" sideOffset={12} className="z-50 min-w-56 rounded-xl border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
          {section.items.map(({ to, label, icon: ItemIcon, ...item }) => (
            <DropdownMenu.Item key={to} asChild>
              <Link to={to} className={cn('flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] outline-none data-[highlighted]:bg-ink-100', isOpenPage({ to, ...item }, pathname) ? 'font-semibold text-brand-700' : 'text-ink-800')}><ItemIcon className="size-[17px] text-ink-500" strokeWidth={1.75} aria-hidden="true" />{label}</Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
