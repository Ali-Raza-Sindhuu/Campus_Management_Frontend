import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  GraduationCap,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { paths } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const menuGroups = [
  {
    label: 'Study',
    links: [
      { label: 'Explore programmes', path: paths.programs, description: 'Find the right degree for your ambitions.' },
      { label: 'Faculties', path: paths.faculties, description: 'Meet our academic communities.' },
      { label: 'Academic calendar', path: paths.academicCalendar, description: 'Plan the year ahead.' },
    ],
  },
  {
    label: 'Admissions',
    links: [
      { label: 'How to apply', path: paths.admissions, description: 'Your guide from enquiry to enrolment.' },
      { label: 'Apply online', path: paths.admissionsApply, description: 'Start your application.' },
      { label: 'Tuition & fees', path: paths.tuitionFees, description: 'Understand the cost of study.' },
      { label: 'Scholarships', path: paths.scholarships, description: 'Explore financial support.' },
      { label: 'International students', path: paths.internationalStudents, description: 'Information for global applicants.' },
    ],
  },
  {
    label: 'Research',
    links: [
      { label: 'Research & innovation', path: paths.research, description: 'Ideas with real-world impact.' },
      { label: 'News & announcements', path: paths.newsAnnouncements, description: 'The latest from our community.' },
    ],
  },
  {
    label: 'Campus Life',
    links: [
      { label: 'Student life', path: paths.campusLife, description: 'Discover the life beyond lectures.' },
      { label: 'Campus facilities', path: paths.campusFacilities, description: 'Explore spaces to learn and thrive.' },
      { label: 'Library catalogue', path: paths.library, description: 'Search books and check shelf availability.' },
      { label: 'Events', path: paths.events, description: 'What is happening on campus.' },
    ],
  },
  {
    label: 'About',
    links: [
      { label: 'Our university', path: paths.about, description: 'Our story, vision, and values.' },
      { label: 'Leadership', path: paths.leadership, description: 'Meet our university leaders.' },
      { label: 'Careers', path: paths.careers, description: 'Build your career with us.' },
      { label: 'Contact', path: paths.contact, description: 'We are here to help.' },
      { label: 'Frequently asked questions', path: paths.faqs, description: 'Quick answers to common questions.' },
    ],
  },
];

export function SiteHeader() {
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [compact, setCompact] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onScroll() {
      setCompact(window.scrollY > 24);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function closeMenus(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
        setLoginOpen(false);
      }
    }
    document.addEventListener('mousedown', closeMenus);
    return () => document.removeEventListener('mousedown', closeMenus);
  }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = searchQuery.trim();
    if (!term) return;
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`${paths.programs}?q=${encodeURIComponent(term)}`);
  }

  return (
    <div ref={rootRef} className="relative z-40">
      {announcementVisible && (
        <div className="bg-[#30353d] text-slate-100 border-b border-[#414750]">
          <div className="public-container flex min-h-10 items-center justify-between gap-3 py-1.5 text-xs sm:text-sm">
            <p className="truncate">
              <span className="mr-2 inline-flex h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              Spring 2027 applications are open <span className="hidden sm:inline">· Priority deadline 15 December 2026</span>
            </p>
            <div className="flex shrink-0 items-center gap-3">
              <Link to={paths.admissions} className="font-semibold text-amber-300 underline decoration-amber-400/60 underline-offset-4 hover:text-amber-200">
                Learn more
              </Link>
              <button
                type="button"
                aria-label="Dismiss admissions announcement"
                onClick={() => setAnnouncementVisible(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 border-b border-line bg-white shadow-sm">
        <div className={`public-container flex items-center justify-between gap-3 transition-[height] duration-200 ${compact ? 'h-16' : 'h-[76px]'}`}>
          <Link to={paths.home} className="flex min-w-0 items-center gap-2.5" aria-label="NorthBridge University home">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
              <GraduationCap className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-bold leading-tight tracking-tight text-ink sm:text-lg">NorthBridge University</span>
              <span className="hidden text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-muted sm:block">Learn · Discover · Lead</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 min-[980px]:flex">
            {menuGroups.map((group) => (
              <div className="relative" key={group.label}>
                <button
                  type="button"
                  aria-expanded={openMenu === group.label}
                  onClick={() => {
                    setOpenMenu(openMenu === group.label ? null : group.label);
                    setLoginOpen(false);
                  }}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium transition-colors hover:bg-primary-soft hover:text-primary ${openMenu === group.label ? 'bg-primary-soft text-primary' : 'text-ink'}`}
                >
                  {group.label}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${openMenu === group.label ? 'rotate-180' : ''}`} />
                </button>
                {openMenu === group.label && (
                  <div className="absolute left-1/2 top-full z-50 mt-3 w-[min(26rem,90vw)] -translate-x-1/2 rounded-2xl border border-line bg-white p-3 shadow-2xl">
                    <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">{group.label} at NorthBridge</p>
                    <div className="grid gap-1">
                      {group.links.map((item) => (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setOpenMenu(null)}
                          className="group rounded-xl px-3 py-2.5 transition-colors hover:bg-primary-soft"
                        >
                          <span className="flex items-center justify-between text-sm font-semibold text-ink group-hover:text-primary">
                            {item.label}<ArrowRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-muted">{item.description}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Search programmes"
              onClick={() => setSearchOpen(true)}
              className="rounded-full text-ink hover:bg-primary-soft hover:text-primary"
            >
              <Search className="h-5 w-5" />
            </Button>

            <div className="relative hidden min-[980px]:block">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-expanded={loginOpen}
                onClick={() => {
                  setLoginOpen(!loginOpen);
                  setOpenMenu(null);
                }}
                className="rounded-full px-4"
              >
                Login<ChevronDown className="h-3.5 w-3.5" />
              </Button>
              {loginOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-line bg-white p-2 shadow-xl">
                  <Link onClick={() => setLoginOpen(false)} to={paths.student.portalLogin} className="block min-h-11 rounded-lg px-3 py-3 text-sm font-medium hover:bg-primary-soft hover:text-primary">Student login</Link>
                  <Link onClick={() => setLoginOpen(false)} to={paths.teacher.login} className="block min-h-11 rounded-lg px-3 py-3 text-sm font-medium hover:bg-primary-soft hover:text-primary">Teacher login</Link>
                  <Link onClick={() => setLoginOpen(false)} to={paths.admin.login} className="block min-h-11 rounded-lg px-3 py-3 text-sm font-medium hover:bg-primary-soft hover:text-primary">Admin login</Link>
                </div>
              )}
            </div>

            <Link to={paths.admissionsApply} className="hidden min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex">
              Apply now<ArrowRight className="h-4 w-4" />
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-full min-[980px]:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto border-t border-line bg-white px-5 pb-6 pt-3 min-[980px]:hidden">
            <div className="mx-auto max-w-[1280px]">
              {menuGroups.map((group) => (
                <section key={group.label} className="border-b border-line">
                  <button
                    type="button"
                    aria-expanded={mobileGroup === group.label}
                    onClick={() => setMobileGroup(mobileGroup === group.label ? null : group.label)}
                    className="flex min-h-12 w-full items-center justify-between text-left text-sm font-semibold"
                  >
                    {group.label}<ChevronDown className={`h-4 w-4 transition-transform ${mobileGroup === group.label ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileGroup === group.label && (
                    <div className="pb-2">
                      {group.links.map((item) => (
                        <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)} className="block min-h-11 rounded-lg px-3 py-2.5 hover:bg-primary-soft">
                          <span className="block text-sm font-medium">{item.label}</span>
                          <span className="block text-xs text-ink-muted">{item.description}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              ))}
              <section className="grid gap-2 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Portal login</p>
                <div className="grid grid-cols-3 gap-2">
                  <Link to={paths.student.portalLogin} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-center rounded-lg border border-line text-sm font-medium">Student</Link>
                  <Link to={paths.teacher.login} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-center rounded-lg border border-line text-sm font-medium">Teacher</Link>
                  <Link to={paths.admin.login} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-center rounded-lg border border-line text-sm font-medium">Admin</Link>
                </div>
                <Link to={paths.admissionsApply} onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white">
                  Apply now<ArrowRight className="h-4 w-4" />
                </Link>
              </section>
            </div>
          </div>
        )}
      </header>

      {searchOpen && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false);
          }}
          className="fixed inset-0 z-[60] flex items-start justify-center bg-[#30353d]/65 px-4 pt-[12vh]"
        >
          <form onSubmit={submitSearch} role="search" className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-lg sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <label htmlFor="site-search" className="text-lg font-semibold">What would you like to study?</label>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Close search" onClick={() => setSearchOpen(false)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="flex gap-2">
              <Input id="site-search" autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search programmes and faculties" className="h-12" />
              <Button type="submit" size="lg" className="shrink-0 rounded-lg">Search</Button>
            </div>
            <p className="mt-3 text-xs text-ink-muted">Search by programme, subject, or faculty.</p>
          </form>
        </div>
      )}
    </div>
  );
}
