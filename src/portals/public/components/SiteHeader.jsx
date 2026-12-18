import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Mail, Menu, Phone, X } from 'lucide-react';
import { useFaculties } from '@/features/academic/queries';
import { useInstitution } from '@/features/settings/queries';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { mainNav, utilityLinks } from '../nav';
import { Logo } from './Logo';

function UtilityBar() {
  const { data: institution } = useInstitution();
  return (
    <div className="hidden bg-night-950 text-[12.5px] text-white/65 md:block">
      <div className="container-page flex h-9 items-center justify-between">
        <div className="flex items-center gap-5">
          {institution?.phone && <a href={`tel:${institution.phone.replaceAll(' ', '')}`} className="flex items-center gap-1.5 hover:text-white"><Phone className="size-3.5" aria-hidden="true" />{institution.phone}</a>}
          {institution?.email && <a href={`mailto:${institution.email}`} className="flex items-center gap-1.5 hover:text-white"><Mail className="size-3.5" aria-hidden="true" />{institution.email}</a>}
        </div>
        <nav aria-label="Quick links" className="flex items-center gap-5">
          {utilityLinks.map((link) => <Link key={link.to} to={link.to} className="hover:text-white">{link.label}</Link>)}
        </nav>
      </div>
    </div>
  );
}

function AcademicsMega({ onNavigate }) {
  const { data: faculties = [] } = useFaculties();
  return (
    <div className="grid grid-cols-[1fr_230px] gap-6">
      <div>
        <p className="pub-index mb-3 px-3">Faculties</p>
        <div className="grid grid-cols-2 gap-x-2">
          {faculties.map((faculty, index) => (
            <Link key={faculty.code} to={`/academics/faculties/${faculty.code}`} onClick={onNavigate} className="group flex gap-3 rounded-lg px-3 py-2.5 transition hover:bg-ink-50">
              <span className="pt-0.5 font-display text-[13px] tabular-nums text-ink-400 group-hover:text-brand-600">{String(index + 1).padStart(2, '0')}</span>
              <span>
                <span className="block font-display text-[15px] font-medium text-ink-900">{faculty.name.replace('Faculty of ', '')}</span>
                <span className="block text-[13px] text-ink-500">{faculty.departmentCount} {faculty.departmentCount === 1 ? 'department' : 'departments'} · {faculty.programCount} {faculty.programCount === 1 ? 'programme' : 'programmes'}</span>
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-4 flex gap-6 border-t border-ink-100 px-3 pt-4 text-[13.5px] font-medium">
          <Link to="/academics/departments" onClick={onNavigate} className="text-ink-600 hover:text-ink-950">All departments</Link>
          <Link to="/academics/calendar" onClick={onNavigate} className="text-ink-600 hover:text-ink-950">Academic calendar</Link>
          <Link to="/library" onClick={onNavigate} className="text-ink-600 hover:text-ink-950">Library</Link>
        </div>
      </div>
      <Link to="/academics/programs" onClick={onNavigate} className="group relative flex flex-col justify-end overflow-hidden rounded-lg bg-night-950 p-5 text-white">
        <img src="/images/students.png" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60 transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/50 to-transparent" />
        <div className="relative">
          <p className="text-[12px] font-medium text-white/60">Programme finder</p>
          <p className="mt-1.5 font-display text-lg font-medium leading-snug text-white">Find the programme that fits you</p>
          <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-medium">Explore all programmes <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
        </div>
      </Link>
    </div>
  );
}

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
                  className={cn('flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-[14px] font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-950', isOpen && 'bg-ink-50 text-ink-950')}
                >
                  {item.label}
                  <ChevronDown className={cn('size-3.5 text-ink-400 transition', isOpen && 'rotate-180')} aria-hidden="true" />
                </button>
              ) : (
                <NavLink to={item.to} className={({ isActive }) => cn('block whitespace-nowrap rounded-full px-3 py-2 text-[14px] font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-950', isActive && 'bg-ink-50 text-ink-950')}>{item.label}</NavLink>
              )}
              {isOpen && (
                <div
                  onMouseEnter={() => show(item.label)}
                  className={cn('absolute top-full z-50 pt-3', item.mega ? 'left-1/2 w-[880px] -translate-x-1/3' : 'left-0 w-[340px]')}
                >
                  <div className="animate-[fade-in_150ms_ease-out] rounded-xl border border-ink-200 bg-white p-3 shadow-overlay">
                    {item.mega === 'academics' ? <AcademicsMega onNavigate={() => setOpen(null)} /> : (
                      <ul className="space-y-0.5">
                        {item.children.map((child) => (
                          <li key={child.to + child.label}>
                            <Link to={child.to} onClick={() => setOpen(null)} className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 transition hover:bg-ink-50">
                              <span>
                                <span className="block font-display text-[15px] font-medium text-ink-900">{child.label}</span>
                                <span className="block text-[13px] text-ink-500">{child.description}</span>
                              </span>
                              <ArrowUpRight className="mt-1 size-4 shrink-0 text-ink-300 transition group-hover:text-brand-600" aria-hidden="true" />
                            </Link>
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
            if (!children) return <Link key={item.label} to={item.to} onClick={onClose} className="block rounded-lg px-3 py-3 font-display text-lg font-medium text-ink-900 hover:bg-ink-50">{item.label}</Link>;
            const isOpen = expanded === item.label;
            return (
              <div key={item.label}>
                <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : item.label)} className="flex w-full items-center justify-between rounded-lg px-3 py-3 font-display text-lg font-medium text-ink-900 hover:bg-ink-50">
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
        </div>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <UtilityBar />
      <header className={cn('sticky top-0 z-40 border-b border-ink-200 bg-white/90 backdrop-blur-md transition-shadow duration-200', scrolled && 'shadow-xs')}>
        <div className={cn('container-page flex items-center justify-between gap-6 transition-[height] duration-200', scrolled ? 'h-16' : 'h-[72px]')}>
          <Logo />
          <DesktopNav />
          <div className="flex items-center gap-2">
            <Link to="/admissions/inquiry" className="hidden px-2 text-[14px] font-medium text-ink-600 transition hover:text-ink-950 2xl:block">Enquire</Link>
            <Button asChild variant="public-cta" size="md" className="hidden h-10 px-5 text-[14px] sm:inline-flex"><Link to="/admissions">Apply now<ArrowRight className="transition group-hover/button:translate-x-0.5" aria-hidden="true" /></Link></Button>
            <Button variant="ghost" size="icon-md" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></Button>
          </div>
        </div>
      </header>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
