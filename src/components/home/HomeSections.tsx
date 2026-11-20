import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Globe2,
  HeartHandshake,
  Microscope,
  MoveUpRight,
  UsersRound,
} from 'lucide-react';
import { programmes } from '@/data/programmes';
import { facultiesData, eventsData, newsArticlesData } from '@/data/universityData';
import { publicImages } from '@/data/publicImages';
import { paths } from '@/routes/paths';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { Reveal } from '@/components/shared/Reveal';
import type { ProgrammeLevel } from '@/types/university';

const sectionHeading = 'text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl';
const eyebrow = 'text-xs font-semibold uppercase tracking-[0.18em] text-primary';

const programmeImageMap: Record<string, string> = {
  'bs-cs': publicImages.computerLab,
  'bs-se': publicImages.softwareEng,
  'bs-ai': publicImages.ai,
  'bs-it': 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&h=500&fit=crop&q=82',
  'bba': publicImages.business,
  'bs-ee': publicImages.engineering,
  'ms-cs': 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&h=500&fit=crop&q=82',
  'ms-ai': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&h=500&fit=crop&q=82',
  'mba': 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=500&fit=crop&q=82',
  'ms-se': 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800&h=500&fit=crop&q=82',
};

const facultyImages: Record<string, string> = {
  'computing-it': publicImages.computerLab,
  'engineering-tech': publicImages.engineering,
  'business-management': publicImages.business,
  'sciences-math': publicImages.laboratory,
};

const newsThumbnails = [
  'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=320&h=220&fit=crop&q=80',
  'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=320&h=220&fit=crop&q=80',
  'https://images.unsplash.com/photo-1588072432836-e10032774350?w=320&h=220&fit=crop&q=80',
];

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

function dateBadge(value: string) {
  const monthDay = value.match(/^([A-Za-z]+)\s+(\d{1,2})/);
  const year = value.match(/\b20\d{2}\b/)?.[0] ?? String(new Date().getFullYear());
  if (!monthDay) return { month: 'Date', day: '—' };
  const parsed = new Date(`${monthDay[1]} ${monthDay[2]}, ${year}`);
  if (Number.isNaN(parsed.getTime())) return { month: 'Date', day: '—' };
  return {
    month: parsed.toLocaleDateString('en', { month: 'short' }),
    day: parsed.getDate(),
  };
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

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (programme) params.set('q', programme);
    if (level) params.set('level', level);
    navigate(`${paths.programs}${params.size ? `?${params}` : ''}`);
  }

  return (
    <section className="relative isolate min-h-[680px] w-full overflow-hidden bg-ink text-white md:min-h-[740px]">
      <UniversityImage fill src={publicImages.hero} alt="Students walking through the NorthBridge campus" className="w-full bg-ink" imageClassName="object-center" loading="eager" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-black/5" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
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
          <form onSubmit={search} className="grid gap-3 rounded-2xl border border-white/20 bg-white/95 p-4 text-ink shadow-2xl backdrop-blur-md sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5">
            <div>
              <label htmlFor="quick-programme" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Programme</label>
              <select id="quick-programme" value={programme} onChange={(event) => setProgramme(event.target.value)} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <option value="">All programmes</option>
                {programmes.slice(0, 6).map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="quick-level" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Study level</label>
              <select id="quick-level" value={level} onChange={(event) => setLevel(event.target.value as ProgrammeLevel | '')} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <option value="">Any level</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="graduate">Graduate</option>
                <option value="postgraduate">Professional & continuing</option>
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

function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(value);
      return;
    }
    let current = 0;
    const step = Math.max(1, Math.ceil(value / 32));
    const timer = window.setInterval(() => {
      current = Math.min(value, current + step);
      setCount(current);
      if (current >= value) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [value]);
  return <>{count.toLocaleString()}{suffix}</>;
}

export function KeyNumbers() {
  const stats = [
    { number: 25, suffix: '+', label: 'years of learning' },
    { number: 8500, suffix: '+', label: 'students building futures' },
    { number: 40, suffix: '+', label: 'programmes to explore' },
    { number: 60, suffix: '+', label: 'countries represented' },
  ];
  return (
    <section className="relative z-10 border-b border-slate-200/80 bg-slate-50 py-12 md:py-16">
      <div className="public-container">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((stat) => (
            <Reveal key={stat.label}>
              <div className="public-lift rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-sm hover:shadow-md">
                <p className="text-3xl font-bold tracking-tight text-primary md:text-4xl">
                  <CountUp value={stat.number} suffix={stat.suffix} />
                </p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-ink-muted md:text-sm">
                  {stat.label}
                </p>
              </div>
            </Reveal>
          ))}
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
    <section className="bg-primary-soft py-20 md:py-24">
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
  const [filter, setFilter] = useState<'all' | 'undergraduate' | 'graduate'>('all');
  const visible = useMemo(() => programmes.filter((item) => filter === 'all' || item.level === filter).slice(0, 6), [filter]);
  const filters = [{ id: 'all', label: 'All programmes' }, { id: 'undergraduate', label: 'Undergraduate' }, { id: 'graduate', label: 'Graduate' }] as const;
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
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => {
            const imgSrc = programmeImageMap[item.id] ?? publicImages.campusWalk;
            return (
              <Link key={item.id} to={`${paths.programs}/${item.id}`} className="public-lift group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm hover:border-primary/40 hover:shadow-xl transition-all">
                <UniversityImage src={imgSrc} alt={`${item.name} learning environment`} className="aspect-[16/10] w-full" imageClassName="transition-transform duration-500 group-hover:scale-105" />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{item.level === 'undergraduate' ? 'Undergraduate' : 'Graduate'}</span>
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
        </div>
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
        <div className="mt-10"><ActionLink to={paths.admissionsApply}>Start your application</ActionLink></div>
      </div>
    </section>
  );
}
export function FacultiesGrid() {
  return (
    <section className="border-b border-slate-200/80 bg-slate-50 py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Academic communities" title="Explore our faculties." description="Join a community of scholars, practitioners, and students shaping ideas across disciplines." action={<ActionLink to={paths.faculties}>All faculties</ActionLink>} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {facultiesData.map((faculty) => {
            const photo = facultyImages[faculty.id] ?? publicImages.campusWalk;
            return (
              <Link key={faculty.id} to={paths.departments} className="public-lift group relative min-h-80 overflow-hidden rounded-2xl border border-slate-200/90 bg-ink text-white shadow-md hover:border-primary/40 hover:shadow-xl transition-all">
                <UniversityImage fill src={photo} alt={`${faculty.name} academic spaces`} imageClassName="transition-transform duration-700 group-hover:scale-108" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <span className="inline-block rounded-full bg-white/20 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    {faculty.departmentsCount} departments
                  </span>
                  <h3 className="mt-2 text-xl font-bold leading-snug">{faculty.name}</h3>
                  <span className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-white group-hover:text-primary transition-colors">
                    Explore faculty<ArrowUpRight className="h-4 w-4 text-primary" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function CampusLifeBento() {
  const tiles = [
    { src: publicImages.studentCommunity, alt: 'Students meeting and working together', title: 'Make your mark', className: 'sm:col-span-2 sm:row-span-2' },
    { src: publicImages.sports, alt: 'Students enjoying sport and recreation', title: 'Move together', className: '' },
    { src: publicImages.residence, alt: 'A welcoming university residence', title: 'Feel at home', className: '' },
    { src: publicImages.library, alt: 'Quiet campus study and library space', title: 'Find your focus', className: '' },
    { src: publicImages.graduation, alt: 'Graduates celebrating together', title: 'Celebrate every step', className: '' },
  ];
  return (
    <section className="bg-primary-soft py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Life at NorthBridge" title="There is room to make it yours." description="From a late study session to a new society, campus is where small moments become lasting connections." action={<ActionLink to={paths.campusLife}>Explore campus life</ActionLink>} />
        <div className="grid auto-rows-[190px] gap-4 sm:grid-cols-4 sm:auto-rows-[200px]">
          {tiles.map((tile) => (
            <article key={tile.title} className={`group relative overflow-hidden rounded-2xl border border-white/60 bg-ink shadow-sm hover:shadow-lg transition-all ${tile.className}`}>
              <UniversityImage fill src={tile.src} alt={tile.alt} imageClassName="transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <h3 className="absolute bottom-5 left-5 text-lg font-bold text-white drop-shadow-xs">{tile.title}</h3>
            </article>
          ))}
        </div>
        <Link to={paths.campusFacilities} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
          Take the campus tour<MoveUpRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

export function NewsAndEvents() {
  const news = newsArticlesData.slice(0, 3);
  const events = eventsData.slice(0, 3);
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
              {news.map((item, idx) => (
                <article key={item.id} className="public-lift flex gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 hover:border-primary/40 hover:bg-white hover:shadow-md transition-all">
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-200">
                    <img src={newsThumbnails[idx % newsThumbnails.length]} alt="" className="h-full w-full object-cover" />
                    <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.5 text-[9px] font-bold uppercase text-white">
                      {new Date(item.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <div className="flex flex-col justify-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{item.category}</p>
                    <h4 className="mt-1 font-bold leading-snug text-ink">{item.title}</h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-muted">{item.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-ink">On the calendar</h3>
              <Link to={paths.events} className="text-sm font-semibold text-primary hover:underline">All events</Link>
            </div>
            <div className="space-y-4">
              {events.map((item) => {
                const date = dateBadge(item.date);
                return (
                  <article key={item.id} className="public-lift flex gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 hover:border-primary/40 hover:bg-white hover:shadow-md transition-all">
                    <div className="flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary text-white shadow-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider">{date.month}</span>
                      <span className="text-2xl font-black leading-none mt-1">{date.day}</span>
                    </div>
                    <div className="flex flex-col justify-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">{item.category} · {item.time}</p>
                      <h4 className="mt-1 font-bold leading-snug text-ink">{item.title}</h4>
                      <p className="mt-1 text-xs text-ink-muted flex items-center gap-1">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/60" />
                        {item.location}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const stories = [
  { name: 'Amara K.', programme: 'Business & Management', quote: 'I came here looking for a degree. I found a community that changed the way I see the world.', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=360&h=360&fit=crop&q=80' },
  { name: 'Sofia R.', programme: 'Medicine & Health', quote: 'The people around me helped me find confidence in my ideas and the courage to keep asking better questions.', image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=360&h=360&fit=crop&q=80' },
  { name: 'Isabella T.', programme: 'Engineering & Technology', quote: 'I learned to turn a classroom idea into something useful, and to trust the team beside me.', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=360&h=360&fit=crop&q=80' },
];

export function StudentStories() {
  const [active, setActive] = useState(0);
  const story = stories[active];
  return (
    <section className="bg-slate-50 py-20 md:py-24">
      <div className="public-container">
        <SectionTitle label="Student voices" title="A story that keeps unfolding." />
        <div className="grid items-center gap-8 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-md sm:p-10 md:grid-cols-[0.7fr_1.3fr] md:p-14">
          <UniversityImage src={story.image} alt={`Portrait of student ${story.name}`} className="mx-auto aspect-square w-full max-w-[240px] rounded-2xl shadow-sm border border-slate-200/80" />
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Student Perspective
            </span>
            <blockquote className="mt-4 text-2xl font-medium leading-snug tracking-tight md:text-3xl text-ink">“{story.quote}”</blockquote>
            <p className="mt-6 text-base font-bold text-ink">{story.name}</p>
            <p className="mt-1 text-sm font-medium text-primary">{story.programme}</p>
            <div className="mt-6 flex gap-2">
              <button type="button" aria-label="Previous student story" onClick={() => setActive((active + stories.length - 1) % stories.length)} className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white shadow-xs hover:border-primary hover:text-primary transition-colors"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Next student story" onClick={() => setActive((active + 1) % stories.length)} className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white shadow-xs hover:border-primary hover:text-primary transition-colors"><ChevronRight className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ScholarshipsBand() {
  return (
    <section className="bg-slate-900 py-20 text-white md:py-24 border-y border-slate-800">
      <div className="public-container grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">Support for your ambition</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl text-white">Your potential should not be limited by cost.</h2>
          <p className="mt-4 leading-7 text-slate-300">Explore illustrative scholarship and financial assistance guidance, and speak with our admissions team about your options.</p>
        </div>
        <ActionLink to={paths.scholarships} light>Explore scholarships</ActionLink>
      </div>
    </section>
  );
}

export function PartnersMarquee() {
  const partners = ['Academic exchange', 'Research network', 'Community partners', 'Professional learning', 'Innovation partners'];
  return (
    <section className="overflow-hidden bg-white py-12 md:py-16">
      <div className="public-container">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">Connected through learning and discovery</p>
      </div>
      <div className="mt-8 overflow-hidden">
        <div className="public-marquee flex w-max items-center gap-14 grayscale transition hover:grayscale-0">
          {[...partners, ...partners].map((partner, index) => <span key={`${partner}-${index}`} className="whitespace-nowrap text-lg font-semibold tracking-tight text-ink/60">{partner}</span>)}
        </div>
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
          <Link to={paths.admissionsApply} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-ink hover:bg-primary-soft">Apply now<ArrowRight className="h-4 w-4" /></Link>
          <Link to={paths.contact} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/60 px-5 text-sm font-semibold text-white hover:bg-white/10">Book a visit<CalendarDays className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
