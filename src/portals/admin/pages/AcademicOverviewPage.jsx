import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarDays, CalendarRange, Check, CircleDashed, ClipboardList, GraduationCap, Landmark, Layers, ListChecks,
  ScrollText, Target,
} from 'lucide-react';
import { useAcademicOverview } from '@/features/academic/queries';
import { hasPermission, useMe } from '@/features/identity/queries';
import { ErrorState, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, humanize } from '@/shared/lib/format';
import { vividPalette } from '@/shared/lib/tokens';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { CountUp, GradientTile, Hero, MiniBars, Panel, Reveal, Ring, glass } from '../components/Vivid';
import { adminNav } from '../nav';

const termSteps = ['planned', 'registration', 'in_progress', 'exams', 'result_pending', 'closed'];

/** The registrar's yearly loop — docs/13 §1.1. */
const loop = [
  { key: 'Structure', icon: Landmark, gradient: 'bg-[image:var(--gradient-indigo)]', text: 'Faculties, departments and programmes own everything that follows.' },
  { key: 'Curriculum', icon: BookOpen, gradient: 'bg-[image:var(--gradient-violet)]', text: 'Courses and schemes of study pass department, faculty and council approval.' },
  { key: 'Term planning', icon: CalendarRange, gradient: 'bg-[image:var(--gradient-teal)]', text: 'The calendar fixes teaching, registration, exam and result dates; intakes become batches.' },
  { key: 'Scheduling', icon: Layers, gradient: 'bg-[image:var(--gradient-ocean)]', text: 'Offerings from curricula, sections staffed, rooms and periods without clashes.' },
  { key: 'Registration & results', icon: ScrollText, gradient: 'bg-[image:var(--gradient-sunset)]', text: 'Students register, sit exams and receive approved results — then the loop repeats.' },
];

const academicModule = adminNav.flatMap((section) => section.items).find((entry) => entry.key === 'academics');

function TermCard({ term }) {
  if (!term) {
    return (
      <div className={cn('flex flex-col items-center justify-center rounded-2xl p-8 text-center', glass)}>
        <CalendarDays className="size-8 text-amber-400" aria-hidden="true" />
        <p className="mt-3 text-lg font-bold">No upcoming term</p>
        <p className="mt-1 text-sm text-white/70">Add the next academic year and its terms.</p>
      </div>
    );
  }
  const start = new Date(term.startsOn).getTime();
  const end = new Date(term.endsOn).getTime();
  const elapsed = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
  const current = Math.max(0, termSteps.indexOf(term.status));
  return (
    <div className={cn('rounded-2xl p-5 sm:p-6', glass)}>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-400 ring-1 ring-amber-400/30">{humanize(term.status)}</span>
        <span className="font-mono text-xs text-white/60">{term.yearCode} · {term.code}</span>
      </div>
      <div className="mt-4 flex items-center gap-5">
        <Ring value={elapsed} size={104} stroke={10} className="text-amber-400" label={`${Math.round(elapsed * 100)}% of ${term.name} elapsed`}>
          <span className="font-display text-2xl font-extrabold text-white">{Math.round(elapsed * 100)}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70">elapsed</span>
        </Ring>
        <div>
          <p className="text-xl font-bold">{term.name}</p>
          <p className="mt-1 text-sm text-white/70">{formatDate(term.startsOn)} – {formatDate(term.endsOn)}</p>
        </div>
      </div>
      <ol className="mt-5 grid grid-cols-6 gap-1.5" aria-label="Term lifecycle">
        {termSteps.map((step, index) => (
          <li key={step} className="min-w-0">
            <span className={cn('block h-1.5 rounded-full', index < current ? 'bg-amber-400' : index === current ? 'bg-white' : 'bg-white/20')} />
            <span className={cn('mt-1.5 block truncate text-[10px] font-semibold', index === current ? 'text-white' : 'text-white/55')} aria-current={index === current ? 'step' : undefined}>{humanize(step)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LoopStrip({ data }) {
  const metric = {
    Structure: `${data.totals.faculties} faculties · ${data.totals.departments} departments · ${data.totals.programs} programmes`,
    Curriculum: `${formatNumber(data.totals.courses)} courses · ${data.totals.curriculaActive} active curricula`,
    'Term planning': `${data.terms.length} upcoming term${data.terms.length === 1 ? '' : 's'} · ${data.upcomingDates.length} dates ahead`,
    Scheduling: 'Offerings, sections, timetable and workload',
    'Registration & results': 'Registration and Examinations modules',
  };
  return (
    <ol className="grid gap-3 md:grid-cols-5">
      {loop.map((stage, index) => {
        const Icon = stage.icon;
        return (
          <li key={stage.key} className="group relative flex flex-col rounded-2xl border border-ink-200/70 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-raised">
            <div className="flex items-center gap-3">
              <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl text-white shadow-raised', stage.gradient)}><Icon className="size-5" aria-hidden="true" /></span>
              <span className="font-display text-xs font-extrabold text-ink-300">0{index + 1}</span>
            </div>
            <p className="mt-3 font-bold text-ink-900">{stage.key}</p>
            <p className="mt-1 text-[13px] leading-snug text-ink-500">{stage.text}</p>
            <p className="mt-auto pt-3 text-xs font-semibold text-ink-700">{metric[stage.key]}</p>
            {index < loop.length - 1 && <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-white p-0.5 text-ink-400 shadow-card md:block" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

function FacultyTable({ rows }) {
  const palette = vividPalette();
  const max = Math.max(1, ...rows.map((row) => row.courses));
  return (
    <Panel title="Faculties at a glance" description="Departments, programmes and courses each faculty owns" accent="indigo" bodyClassName="px-0 pb-2 pt-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <caption className="sr-only">Faculties with their departments, programmes and courses</caption>
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
              <th scope="col" className="px-5 pb-2">Faculty</th>
              <th scope="col" className="px-3 pb-2 text-right">Depts</th>
              <th scope="col" className="px-3 pb-2 text-right">Programmes</th>
              <th scope="col" className="w-[34%] px-5 pb-2">Courses</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((row, index) => (
              <tr key={row.code} className="transition hover:bg-ink-25">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold text-white" style={{ background: palette[index % palette.length] }}>{row.code}</span>
                    <span className="min-w-0"><span className="block truncate font-semibold text-ink-900">{row.name}</span><span className="block truncate text-xs text-ink-500">{row.deanName ? `Dean: ${row.deanName}` : 'Dean not set'}</span></span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-semibold tabular-nums">{row.departments}</td>
                <td className="px-3 py-3 text-right font-semibold tabular-nums">{row.programs}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full" style={{ width: `${(row.courses / max) * 100}%`, background: palette[index % palette.length] }} /></div>
                    <span className="w-9 text-right font-semibold tabular-nums">{row.courses}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Readiness({ data }) {
  const checks = [
    { label: 'Every active programme has an active curriculum', done: data.programsWithoutCurriculum.length === 0, detail: data.programsWithoutCurriculum.length ? `Missing: ${data.programsWithoutCurriculum.map((row) => row.code).join(', ')}` : `${data.totals.curriculaActive} curricula active` },
    { label: 'Next term is defined', done: data.terms.length > 0, detail: data.terms[0] ? `${data.terms[0].name}` : 'Add the next term' },
    { label: 'Academic calendar has upcoming dates', done: data.upcomingDates.length > 0, detail: `${data.upcomingDates.length} dates ahead` },
    { label: 'Course offerings created', pending: true, detail: 'Arrives with A-224 Course offerings' },
    { label: 'All sections have an instructor', pending: true, detail: 'Arrives with A-225 / A-227' },
    { label: 'Timetable published', pending: true, detail: 'Arrives with A-226 Timetable' },
  ];
  const done = checks.filter((check) => check.done).length;
  return (
    <section className="relative isolate flex h-full flex-col overflow-hidden rounded-2xl bg-ink-900 p-5 text-white shadow-raised">
      <span className="absolute -right-20 -top-20 -z-10 size-60 rounded-full bg-indigo-500/30 blur-3xl" aria-hidden="true" />
      <span className="absolute -bottom-24 -left-10 -z-10 size-56 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
      <div className="flex items-center gap-4">
        <Ring value={done / checks.length} size={64} stroke={7} className="text-emerald-400" trackClassName="text-white/15" label={`${done} of ${checks.length} readiness checks done`}>
          <span className="text-sm font-extrabold">{done}/{checks.length}</span>
        </Ring>
        <div><h2 className="text-[15px] font-bold text-white">Term readiness</h2><p className="text-[13px] text-white/60">What must be true before classes start</p></div>
      </div>
      <ul className="mt-5 space-y-3">
        {checks.map((check) => (
          <li key={check.label} className="flex gap-3">
            <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full', check.done ? 'bg-emerald-400 text-ink-900' : check.pending ? 'text-white/40' : 'bg-rose-500 text-white')}>
              {check.done ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : <CircleDashed className="size-5" aria-hidden="true" />}
            </span>
            <span>
              <span className={cn('block text-sm font-medium', check.pending ? 'text-white/60' : 'text-white')}>{check.label}<span className="sr-only">{check.done ? ' — done' : check.pending ? ' — not built yet' : ' — needs action'}</span></span>
              <span className="block text-xs text-white/50">{check.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LevelsAndTypes({ levels, types }) {
  const palette = vividPalette();
  const maxLevel = Math.max(1, ...levels.map((row) => row.programs));
  const totalCourses = types.reduce((sum, row) => sum + row.total, 0);
  return (
    <Panel title="Programmes & courses mix" description="Degree levels and course types" accent="violet">
      <ul className="space-y-3">
        {levels.map((row, index) => (
          <li key={row.code}>
            <div className="flex justify-between gap-3 text-sm"><span className="truncate font-medium text-ink-800">{row.name}</span><strong className="tabular-nums">{row.programs}</strong></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full" style={{ width: `${(row.programs / maxLevel) * 100}%`, background: `linear-gradient(90deg, ${palette[index % palette.length]}, ${palette[(index + 1) % palette.length]})` }} /></div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-ink-500">Course types</p>
      <div className="mt-2 flex h-3 overflow-hidden rounded-full" aria-hidden="true">
        {types.map((row, index) => <span key={row.courseType} style={{ width: `${(row.total / totalCourses) * 100}%`, background: palette[(index + 2) % palette.length] }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
        {types.map((row, index) => <li key={row.courseType} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: palette[(index + 2) % palette.length] }} aria-hidden="true" />{humanize(row.courseType)} <strong className="tabular-nums">{row.total}</strong></li>)}
      </ul>
    </Panel>
  );
}

const dateTones = ['bg-[image:var(--gradient-teal)]', 'bg-[image:var(--gradient-indigo)]', 'bg-[image:var(--gradient-sunset)]', 'bg-[image:var(--gradient-ocean)]', 'bg-[image:var(--gradient-violet)]', 'bg-[image:var(--gradient-gold)]'];

function KeyDates({ rows }) {
  return (
    <Panel title="Key academic dates" description="Next on the academic calendar" accent="teal" bodyClassName="pt-3">
      {rows.length === 0 ? <p className="py-8 text-center text-sm text-ink-500">No upcoming dates on the calendar.</p> : (
        <ul className="space-y-2">
          {rows.map((row, index) => {
            const date = new Date(row.startsOn);
            return (
              <li key={`${row.title}-${row.startsOn}`} className="flex items-center gap-4 rounded-xl p-1.5 transition hover:bg-ink-50">
                <span className={cn('flex w-14 shrink-0 flex-col items-center rounded-xl py-2 text-white shadow-raised', dateTones[index % dateTones.length])}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-white/90">{date.toLocaleDateString('en-GB', { month: 'short' })}</span>
                  <span className="font-display text-xl font-extrabold leading-none">{date.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-900">{row.title}</span>
                  <span className="block text-xs text-ink-500">{humanize(row.category)}{row.termCode ? ` · ${row.termCode}` : ''}{row.endsOn && row.endsOn !== row.startsOn ? ` · until ${formatDate(row.endsOn)}` : ''}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

const areaStyle = {
  Structure: ['indigo', Landmark, 'text-indigo-600 bg-indigo-500/10'],
  Curriculum: ['violet', BookOpen, 'text-violet-600 bg-violet-500/10'],
  'Term planning': ['teal', CalendarRange, 'text-teal-600 bg-emerald-400/15'],
  Scheduling: ['cyan', Layers, 'text-sky-600 bg-cyan-500/10'],
};

function WorkAreas({ me }) {
  const groups = useMemo(() => {
    const visible = (academicModule?.children ?? []).filter((child) => child.section && hasPermission(me, child.permission));
    return Object.entries(Object.groupBy ? Object.groupBy(visible, (child) => child.section) : visible.reduce((acc, child) => ({ ...acc, [child.section]: [...(acc[child.section] ?? []), child] }), {}));
  }, [me]);
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {groups.map(([section, pages], index) => {
        const [accent, Icon, tone] = areaStyle[section] ?? ['brand', ListChecks, 'text-brand-600 bg-brand-50'];
        return (
          <Reveal key={section} index={index}>
            <Panel title={section} accent={accent} action={<span className={cn('flex size-9 items-center justify-center rounded-xl', tone)}><Icon className="size-[18px]" aria-hidden="true" /></span>} bodyClassName="pt-2">
              <ul className="-mx-2 space-y-0.5">
                {pages.map((page) => (
                  <li key={page.id}>
                    <Link to={page.to} className="group flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition hover:bg-ink-50">
                      <span className="font-mono text-[11px] text-ink-400">{page.id}</span>
                      <span className="flex-1 font-medium text-ink-800">{page.label}</span>
                      <ArrowRight className="size-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </Reveal>
        );
      })}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading academics overview">
      <Skeleton className="h-72 rounded-3xl" />
      <div className="grid gap-3 md:grid-cols-5">{[1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-40 rounded-2xl" />)}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-40 rounded-2xl" />)}</div>
    </div>
  );
}

/** A-200 Academics overview — docs/13 §4. */
export default function AcademicOverviewPage() {
  useDocumentTitle('Academics · Admin');
  const { data: me } = useMe();
  const { data, isPending, isError, error, refetch } = useAcademicOverview();
  if (isPending) return <OverviewSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  const { totals } = data;

  return (
    <div className="space-y-6">
      <Reveal>
        <Hero>
          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div>
              <nav aria-label="Breadcrumb" className="text-xs font-semibold text-white/70"><Link to="/admin" className="hover:text-white">Dashboard</Link> <span aria-hidden="true">/</span> Academics</nav>
              <h1 className="mt-4 flex items-center gap-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                <span className={cn('flex size-12 items-center justify-center rounded-2xl', glass)}><GraduationCap className="size-6 text-amber-400" aria-hidden="true" /></span>
                Academics
              </h1>
              <p className="mt-3 max-w-xl text-[15px] text-white/80 sm:text-base">Plan and run the academic year the way the registrar does: structure, curriculum, term planning and scheduling, in that order.</p>
              <dl className="mt-6 grid max-w-lg grid-cols-3 gap-3">
                {[['Faculties', totals.faculties], ['Departments', totals.departments], ['Credit hours', totals.courseCreditHours]].map(([label, value]) => (
                  <div key={label} className={cn('rounded-xl px-4 py-3', glass)}><dt className="text-xs text-white/70">{label}</dt><dd className="font-display text-2xl font-extrabold"><CountUp value={value} /></dd></div>
                ))}
              </dl>
            </div>
            <TermCard term={data.terms[0]} />
          </div>
        </Hero>
      </Reveal>

      <Reveal index={1}><LoopStrip data={data} /></Reveal>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal index={2}><GradientTile gradient="indigo" label="Active programmes" value={totals.programs} icon={GraduationCap} footer={totals.programsInactive ? `${totals.programsInactive} draft or retired` : 'All programmes active'} visual={<MiniBars data={data.programsByLevel.map((row) => row.programs)} />} to="/admin/academic/programs" /></Reveal>
        <Reveal index={3}><GradientTile gradient="violet" label="Course catalogue" value={totals.courses} icon={BookOpen} footer={`${formatNumber(totals.courseCreditHours)} credit hours`} visual={<MiniBars data={data.faculties.map((row) => row.courses)} />} to="/admin/academic/courses" /></Reveal>
        <Reveal index={4}><GradientTile gradient="teal" label="Active curricula" value={totals.curriculaActive} icon={ClipboardList} footer={data.programsWithoutCurriculum.length ? `${data.programsWithoutCurriculum.length} programmes missing one` : 'Every programme covered'} to="/admin/academic/curricula" /></Reveal>
        <Reveal index={5}><GradientTile gradient="sunset" label="Learning outcomes" value={totals.learningOutcomes} icon={Target} footer={`≈ ${totals.programs ? Math.round(totals.learningOutcomes / totals.programs) : 0} PLOs per programme`} to="/admin/academic/programs" /></Reveal>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Reveal index={6} className="xl:col-span-2"><FacultyTable rows={data.faculties} /></Reveal>
        <Reveal index={7}><Readiness data={data} /></Reveal>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal index={8}><LevelsAndTypes levels={data.programsByLevel} types={data.coursesByType} /></Reveal>
        <Reveal index={9}><KeyDates rows={data.upcomingDates} /></Reveal>
      </div>

      <section aria-labelledby="work-areas">
        <h2 id="work-areas" className="mb-3 text-lg font-bold text-ink-900">Work areas</h2>
        <WorkAreas me={me} />
      </section>
    </div>
  );
}
