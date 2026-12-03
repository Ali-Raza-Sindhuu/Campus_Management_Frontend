import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Globe2,
  HeartHandshake,
  Microscope,
  UsersRound,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { publicImages } from '@/data/publicImages';
import { paths } from '@/routes/paths';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { Reveal } from '@/components/shared/Reveal';
import { getPublicContent, getPublicFaculties, getPublicPrograms } from '@/services/publicContentService';
import type { ProgrammeLevel } from '@/types/university';

const sectionHeading = 'text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl';
const eyebrow = 'text-xs font-semibold uppercase tracking-[0.18em] text-primary';

function SectionTitle({ label, title, description, action }: { label: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-5 md:mb-12 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className={eyebrow}>{label}</p>
        <h2 className={`mt-3 ${sectionHeading}`}>{title}</h2>
        {description && <p className="mt-4 max-w-xl leading-7 text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function ActionLink({ to, children, light = false }: { to: string; children: ReactNode; light?: boolean }) {
  return (
    <Link to={to} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${light ? 'bg-white text-ink hover:bg-primary-soft' : 'bg-primary text-white hover:bg-primary-hover'}`}>
      {children}<ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function Hero() {
  const navigate = useNavigate();
  const [programme, setProgramme] = useState('');
  const [level, setLevel] = useState<ProgrammeLevel | ''>('');
  const programmesQuery = useQuery({ queryKey: ['public-programmes'], queryFn: () => getPublicPrograms() });

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (programme) params.set('q', programme);
    if (level) params.set('level', level);
    navigate(`${paths.programs}${params.size ? `?${params}` : ''}`);
  }

  return (
    <section className="relative isolate min-h-[680px] w-full overflow-hidden bg-[#30353d] text-white md:min-h-[740px]">
      <UniversityImage fill src={publicImages.hero} alt="Students walking through the NorthBridge campus" className="w-full bg-[#30353d]" imageClassName="object-center" loading="eager" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#30353d]/55 via-[#30353d]/25 to-transparent" />
      <div className="relative mx-auto flex min-h-[680px] w-full max-w-[1440px] flex-col justify-center px-4 sm:px-8 lg:px-12 pb-36 pt-20 md:min-h-[740px] md:pb-44">
        <Reveal className="max-w-3xl">
          <p className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
            <span className="h-px w-8 bg-primary" />A university for what comes next
          </p>
          <h1 className="max-w-3xl text-[clamp(3rem,8vw,6.75rem)] font-semibold leading-[0.96] tracking-[-0.06em]">
            Learn boldly.<br />Build what matters.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-white/80 md:text-lg">
            Find your people, explore new ideas, and develop the confidence to make a difference in a changing world.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ActionLink to={paths.programs}>Explore programmes</ActionLink>
            <ActionLink to={paths.about} light>Discover NorthBridge</ActionLink>
          </div>
        </Reveal>
        <div className="absolute bottom-6 left-1/2 w-[min(calc(100%-2rem),1120px)] -translate-x-1/2 md:bottom-8 z-20">
          <form onSubmit={search} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-ink shadow-lg sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5">
            <div>
              <label htmlFor="quick-programme" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Programme</label>
              <select id="quick-programme" value={programme} onChange={(event) => setProgramme(event.target.value)} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <option value="">All programmes</option>
                {programmesQuery.data?.rows.slice(0, 6).map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="quick-level" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Study level</label>
              <select id="quick-level" value={level} onChange={(event) => setLevel(event.target.value as ProgrammeLevel | '')} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <option value="">Any level</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="graduate">Graduate</option>
                <option value="postgraduate">Postgraduate</option>
                <option value="not-specified">Not specified</option>
              </select>
            </div>
            <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-white shadow-md hover:bg-primary-hover">
              Find a programme<ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export function WhyChooseUs() {
  const reasons = [
    { Icon: BookOpen, title: 'Learn by doing', copy: 'Bring ideas to life through studio work, real projects, and hands-on practice.' },
    { Icon: UsersRound, title: 'Find your community', copy: 'Be part of a welcoming campus where different perspectives belong.' },
    { Icon: Microscope, title: 'Research with purpose', copy: 'Work alongside curious minds on questions that matter to people and places.' },
    { Icon: Globe2, title: 'Think beyond borders', copy: 'Build the outlook and skills to contribute in a connected world.' },
    { Icon: Building2, title: 'Spaces to grow', copy: 'Make use of dedicated learning, making, research, and gathering spaces.' },
    { Icon: HeartHandshake, title: 'Support that listens', copy: 'Get guidance from people who are invested in your next step.' },
  ];
  return (
    <section className="bg-slate-50 py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="The NorthBridge difference" title="A place to become more you." description="An ambitious education is more than a qualification. It is the people, practice, and perspective you carry into whatever comes next." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map(({ Icon, title, copy }) => (
            <Reveal key={title}>
              <article className="public-lift h-full rounded-2xl border border-rose-100/80 bg-white p-6 shadow-sm hover:shadow-md md:p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{copy}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FeaturedProgrammes() {
  const [filter, setFilter] = useState<'all' | ProgrammeLevel>('all');
  const query = useQuery({ queryKey: ['public-programmes'], queryFn: () => getPublicPrograms() });
  const programmes = query.data?.rows ?? [];
  const visible = useMemo(() => programmes.filter((item) => filter === 'all' || item.level === filter).slice(0, 6), [programmes, filter]);
  const filters: Array<{ id: 'all' | ProgrammeLevel; label: string }> = [
    { id: 'all', label: 'All programmes' },
    { id: 'undergraduate', label: 'Undergraduate' },
    { id: 'graduate', label: 'Graduate' },
    { id: 'postgraduate', label: 'Postgraduate' },
    { id: 'not-specified', label: 'Not specified' },
  ];
  return (
    <section className="border-b border-slate-200/80 bg-slate-50 py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Find your direction" title="Study what moves you." description="Explore a selection of programmes designed to connect your interests with the skills and knowledge to take them further." action={<ActionLink to={paths.programs}>View all programmes</ActionLink>} />
        <div role="group" aria-label="Filter featured programmes" className="mb-7 flex flex-wrap gap-2">
          {filters.map((item) => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={`min-h-11 rounded-full border px-5 text-sm font-semibold transition-all ${filter === item.id ? 'border-primary bg-primary text-white shadow-sm' : 'border-slate-300 bg-white text-ink hover:border-primary hover:text-primary shadow-xs'}`}>
              {item.label}
            </button>
          ))}
        </div>
        {query.isPending ? <p role="status" className="py-8 text-sm text-ink-muted">Loading published programmes…</p>
          : query.isError ? <p role="alert" className="py-8 text-sm text-ink-muted">Published programmes are temporarily unavailable.</p>
            : !programmes.length ? <p role="status" className="rounded-xl border border-dashed bg-white p-8 text-sm text-ink-muted">No approved programmes are currently published.</p>
              : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => {
            const imgSrc = publicImages.campusWalk;
            return (
              <Link key={item.id} to={`${paths.programs}/${item.id}`} className="public-lift group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm hover:border-primary/40 hover:shadow-xl transition-all">
                <UniversityImage src={imgSrc} alt={`${item.name} learning environment`} className="aspect-[16/10] w-full" imageClassName="transition-transform duration-500 group-hover:scale-105" />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{item.level === 'not-specified' ? 'Not specified' : item.level}</span>
                    <span>{item.duration}</span>
                    </div>
                  <h3 className="mt-3 text-lg font-bold leading-snug text-ink group-hover:text-primary transition-colors">{item.name}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-muted">{item.summary}</p>
                  <span className="mt-auto pt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">
                    Explore programme<ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
              </div>}
      </div>
    </section>
  );
}

export function AdmissionSteps() {
  const steps = [
    ['01', 'Explore', 'Find a programme that fits your interests and goals.'],
    ['02', 'Prepare', 'Check entry guidance and gather your documents.'],
    ['03', 'Apply', 'Complete the online application in a few clear steps.'],
    ['04', 'Connect', 'Follow your application and hear from our team.'],
  ];
  return (
    <section className="border-b border-slate-200/80 bg-white py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Your next chapter" title="Four steps to get started." description="We make it clear where to begin, what you will need, and how to keep your application moving." />
        <ol className="grid gap-6 md:grid-cols-4">
          {steps.map(([number, title, copy], index) => (
            <Reveal key={number}>
              <li className="public-lift relative h-full rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 shadow-xs hover:border-primary/40 hover:bg-white hover:shadow-md transition-all">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold tracking-widest text-primary">{number}</span>
                <h3 className="mt-4 text-xl font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{copy}</p>
                {index < steps.length - 1 && <ArrowRight aria-hidden="true" className="absolute right-4 top-6 hidden h-4 w-4 text-primary/60 md:block" />}
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="mt-10"><ActionLink to={paths.student.register}>Start your application</ActionLink></div>
      </div>
    </section>
  );
}
export function FacultiesGrid() {
  const query = useQuery({ queryKey: ['public-faculties'], queryFn: () => getPublicFaculties(), retry: false });
  const faculties = query.data?.rows ?? [];
  return (
    <section className="border-b border-slate-200/80 bg-slate-50 py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Academic communities" title="Explore our faculties." description="Join a community of scholars, practitioners, and students shaping ideas across disciplines." action={<ActionLink to={paths.faculties}>All faculties</ActionLink>} />
        {query.isPending ? <p role="status" className="py-8 text-sm text-ink-muted">Loading published faculties…</p>
          : query.isError ? <p role="alert" className="py-8 text-sm text-ink-muted">Published faculties are temporarily unavailable.</p>
            : !faculties.length ? <p role="status" className="rounded-xl border border-dashed bg-white p-8 text-sm text-ink-muted">No active faculties are currently published.</p>
              : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {faculties.map((faculty) => (
                  <Link key={faculty.id} to={paths.departments} className="public-lift rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm hover:border-primary/40 hover:shadow-xl transition-all">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{faculty.code}</p>
                    <h3 className="mt-2 text-xl font-bold leading-snug text-ink">{faculty.name}</h3>
                    {faculty.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-ink-muted">{faculty.description}</p>}
                    <span className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary">
                      {faculty.departmentsCount} {faculty.departmentsCount === 1 ? 'department' : 'departments'}<ArrowUpRight className="h-4 w-4" />
                    </span>
                  </Link>
                ))}
              </div>}
      </div>
    </section>
  );
}

export function NewsAndEvents() {
  const newsQuery = useQuery({ queryKey: ['public-content', 'news', 0, 3], queryFn: () => getPublicContent('news', 0, 3), retry: false });
  const eventsQuery = useQuery({ queryKey: ['public-content', 'event', 0, 3], queryFn: () => getPublicContent('event', 0, 3), retry: false });
  const news = newsQuery.data?.rows ?? [];
  const events = eventsQuery.data?.rows ?? [];
  return (
    <section className="border-b border-slate-200/80 bg-white py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Around campus" title="Ideas and people in motion." description="Catch a glimpse of the conversations, discoveries, and gatherings shaping our university." />
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-ink">Latest stories</h3>
              <Link to={paths.newsAnnouncements} className="text-sm font-semibold text-primary hover:underline">All news</Link>
            </div>
            <div className="space-y-4">
              {newsQuery.isPending && <p role="status" className="text-sm text-ink-muted">Loading published news…</p>}
              {newsQuery.isError && <p role="alert" className="text-sm text-ink-muted">Published news is temporarily unavailable.</p>}
              {!newsQuery.isPending && !newsQuery.isError && news.map((item) => (
                <article key={item.id} className="public-lift rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{item.category ?? 'News'}</p>
                  <h4 className="mt-1 font-bold leading-snug text-ink">{item.title}</h4>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-muted">{item.summary ?? item.body}</p>
                  {item.publishedAt && <time className="mt-2 block text-[11px] text-ink-muted">{new Date(item.publishedAt).toLocaleDateString()}</time>}
                </article>
              ))}
              {!newsQuery.isPending && !newsQuery.isError && !news.length && <p role="status" className="text-sm text-ink-muted">No published stories are available.</p>}
            </div>
          </div>
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-ink">On the calendar</h3>
              <Link to={paths.events} className="text-sm font-semibold text-primary hover:underline">All events</Link>
            </div>
            <div className="space-y-4">
              {eventsQuery.isPending && <p role="status" className="text-sm text-ink-muted">Loading published events…</p>}
              {eventsQuery.isError && <p role="alert" className="text-sm text-ink-muted">Published events are temporarily unavailable.</p>}
              {!eventsQuery.isPending && !eventsQuery.isError && events.map((item) => (
                <article key={item.id} className="public-lift rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">{item.category ?? 'Event'}</p>
                  <h4 className="mt-1 font-bold leading-snug text-ink">{item.title}</h4>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{item.summary ?? item.body}</p>
                  {item.eventDate && <time className="mt-2 block text-[11px] text-ink-muted">{new Date(item.eventDate).toLocaleString()}{item.location ? ` · ${item.location}` : ''}</time>}
                </article>
              ))}
              {!eventsQuery.isPending && !eventsQuery.isError && !events.length && <p role="status" className="text-sm text-ink-muted">No published events are available.</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ScholarshipsBand() {
  return (
    <section className="bg-[#30353d] py-20 text-white md:py-24 border-y border-[#414750]">
      <div className="public-container grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">Support for your ambition</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl text-white">Your potential should not be limited by cost.</h2>
          <p className="mt-4 leading-7 text-slate-300">Explore currently published scholarship opportunities and contact admissions with questions.</p>
        </div>
        <ActionLink to={paths.scholarships} light>Explore scholarships</ActionLink>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="bg-primary py-16 text-white md:py-20">
      <div className="public-container flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Your next chapter starts here</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">Make room for what you can become.</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to={paths.student.register} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-ink hover:bg-primary-soft">Apply now<ArrowRight className="h-4 w-4" /></Link>
          <Link to={paths.contact} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/60 px-5 text-sm font-semibold text-white hover:bg-white/10">Contact the university<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
