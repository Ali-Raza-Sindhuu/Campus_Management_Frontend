import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useFaculties } from '@/features/academic/queries';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';
import { resolveMediaUrl } from '@/shared/lib/media';
import { mainNav } from '../nav';
import { Logo } from './Logo';

function AcademicsMega({ onNavigate }) {
  const { data: faculties = [] } = useFaculties();
  return (
    <div className="grid grid-cols-[1fr_250px] gap-6">
      <div>
        <div className="grid grid-cols-2 gap-x-2">
          {faculties.map((faculty) => (
            <Link key={faculty.code} to={`/academics/faculties/${faculty.code}`} onClick={onNavigate} className="group rounded-md px-3 py-2.5 transition-colors hover:bg-ink-100">
              <span className="block text-[14.5px] font-semibold text-ink-900">{faculty.name.replace('Faculty of ', '')}</span>
              <span className="block text-[13px] text-ink-500">{plural(faculty.programCount, 'programme')}</span>
            </Link>
          ))}
        </div>
        <div className="mt-3 flex gap-6 border-t border-ink-200 px-3 pt-4 text-[13.5px] font-semibold">
          {[['Departments', '/academics/departments'], ['Academic calendar', '/academics/calendar'], ['Library', '/library']].map(([label, to]) => <Link key={to} to={to} onClick={onNavigate} className="text-ink-700 hover:text-brand-600">{label}</Link>)}
        </div>
      </div>
      <Link to="/academics/programs" onClick={onNavigate} className="group flex flex-col overflow-hidden rounded-md bg-brand-600 text-night-0">
        <span className="block h-28 overflow-hidden"><img src={resolveMediaUrl('/media/site/team-meeting.jpg')} alt="" className="size-full object-cover transition duration-500 group-hover:scale-105" /></span>
        <span className="mt-auto p-4 font-display text-[19px] font-medium leading-snug">Find the programme that fits you</span>
      </Link>
    </div>
  );
}

const navLink = 'flex h-[72px] items-center gap-1 whitespace-nowrap border-b-[3px] border-transparent px-2.5 pt-[3px] text-[14.5px] font-semibold text-ink-800 transition-colors hover:text-brand-600 focus-visible:outline-none focus-visible:shadow-focus';

function DesktopNav() {
  const [open, setOpen] = useState(null);
  const closeTimer = useRef();
  const location = useLocation();
  useEffect(() => { setOpen(null); }, [location.pathname]);

  const show = (label) => { clearTimeout(closeTimer.current); setOpen(label); };
  const hide = () => { closeTimer.current = setTimeout(() => setOpen(null), 120); };

  return (
    <nav aria-label="Main" className="hidden lg:block" onMouseLeave={hide}>
      <ul className="flex items-center gap-0.5">
        {mainNav.map((item) => {
          const hasMenu = Boolean(item.children || item.mega);
          const isOpen = open === item.label;
          return (
            <li key={item.label} className="relative" onMouseEnter={() => (hasMenu ? show(item.label) : setOpen(null))}>
              {hasMenu ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : item.label)}
                  className={cn(navLink, isOpen && 'border-brand-600 text-brand-600')}
                >
                  {item.label}
                  <ChevronDown className={cn('size-3.5 transition', isOpen && 'rotate-180')} aria-hidden="true" />
                </button>
              ) : (
                <NavLink to={item.to} className={({ isActive }) => cn(navLink, isActive && 'border-brand-600 text-brand-600')}>{item.label}</NavLink>
              )}
              {isOpen && (
                <div
                  onMouseEnter={() => show(item.label)}
                  className={cn('absolute top-full z-50', item.mega ? 'left-1/2 w-[820px] -translate-x-1/3' : 'left-0 w-[260px]')}
                >
                  <div className="animate-[fade-in_150ms_ease-out] rounded-b-md border border-t-0 border-ink-200 bg-white p-3 shadow-overlay">
                    {item.mega === 'academics' ? <AcademicsMega onNavigate={() => setOpen(null)} /> : (
                      <ul className="space-y-0.5">
                        {item.children.map((child) => (
                          <li key={child.to + child.label}>
                            <Link to={child.to} onClick={() => setOpen(null)} className="block rounded-md px-3 py-2 text-[14.5px] font-semibold text-ink-800 transition-colors hover:bg-ink-100 hover:text-brand-600">{child.label}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MobileNav({ open, onClose }) {
  const [expanded, setExpanded] = useState(null);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" className="absolute inset-0 bg-ink-900/50" onClick={onClose} aria-label="Close menu" />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-sm animate-[slide-in-right_250ms_var(--ease-out-soft)] flex-col bg-white shadow-overlay">
        <div className="flex h-16 items-center justify-between border-b border-ink-200 px-5">
          <Logo compact />
          <Button variant="ghost" size="icon-md" onClick={onClose} aria-label="Close menu"><X /></Button>
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
          {mainNav.map((item) => {
            const children = item.children ?? (item.mega === 'academics' ? [
              { label: 'All programmes', to: '/academics/programs' }, { label: 'Faculties', to: '/academics/faculties' },
              { label: 'Departments', to: '/academics/departments' }, { label: 'Academic calendar', to: '/academics/calendar' },
            ] : null);
            if (!children) return <Link key={item.label} to={item.to} onClick={onClose} className="block rounded-md px-3 py-3 text-[17px] font-semibold text-ink-900 hover:bg-ink-100">{item.label}</Link>;
            const isOpen = expanded === item.label;
            return (
              <div key={item.label}>
                <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : item.label)} className="flex w-full items-center justify-between rounded-md px-3 py-3 text-[17px] font-semibold text-ink-900 hover:bg-ink-100">
                  {item.label}<ChevronDown className={cn('size-5 text-ink-500 transition', isOpen && 'rotate-180')} aria-hidden="true" />
                </button>
                {isOpen && (
                  <div className="mb-2 ml-3 border-l border-ink-200 pl-3">
                    {children.map((child) => <Link key={child.label} to={child.to} onClick={onClose} className="block rounded-md px-3 py-2 text-ink-600 hover:bg-ink-50 hover:text-ink-950">{child.label}</Link>)}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="border-t border-ink-200 p-5">
          <Button asChild variant="public-cta" size="lg" className="w-full"><Link to="/admissions" onClick={onClose}>Apply now</Link></Button>
          <Button asChild variant="public-outline" size="lg" className="mt-3 w-full"><Link to="/apply/home" onClick={onClose}>My application</Link></Button>
        </div>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white">
        <div className="container-page flex h-[72px] items-center justify-between gap-4">
          <Logo />
          <DesktopNav />
          <div className="flex items-center gap-2">
            <Link to="/apply/home" className="hidden whitespace-nowrap px-2 text-[14px] font-semibold text-ink-800 hover:text-brand-600 xl:block">My application</Link>
            <Button asChild variant="public-cta" size="md" className="hidden h-10 px-5 text-[14px] sm:inline-flex"><Link to="/admissions">Apply now</Link></Button>
            <Button variant="ghost" size="icon-md" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></Button>
          </div>
        </div>
      </header>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
