import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarDays, CalendarRange, Check, CircleDashed, ClipboardList, GraduationCap, Landmark, Layers, ListChecks,
  ScrollText, Target,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useAcademicOverview } from '@/features/academic/queries';
import { hasPermission, useMe } from '@/features/identity/queries';
import { ErrorState, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { CountUp, Panel, Reveal, Ring } from '../components/Vivid';
import { adminNav } from '../nav';

const termSteps = ['planned', 'registration', 'in_progress', 'exams', 'result_pending', 'closed'];

const academicModule = adminNav.flatMap((section) => section.items).find((entry) => entry.key === 'academics');

function TermCard({ term }) {
  if (!term) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-ink-200/80 bg-ink-25 p-6 text-center">
        <CalendarDays className="size-7 text-ink-400" aria-hidden="true" />
        <p className="mt-3 text-base font-semibold text-ink-900">No upcoming term</p>
        <p className="mt-1 text-sm text-ink-500">Add the next academic year and its terms.</p>
      </div>
    );
  }
  const start = new Date(term.startsOn).getTime();
  const end = new Date(term.endsOn).getTime();
  const elapsed = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
  const current = Math.max(0, termSteps.indexOf(term.status));
  return (
    <div className="rounded-xl border border-ink-200/80 bg-ink-25/70 p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-200/70">
          {humanize(term.status)}
        </span>
        <span className="font-mono text-xs text-ink-500">{term.yearCode} · {term.code}</span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Ring
          value={elapsed}
          size={88}
          stroke={8}
          className="text-brand-600"
          trackClassName="text-ink-200"
          label={`${Math.round(elapsed * 100)}% of ${term.name} elapsed`}
        >
          <span className="font-display text-xl font-semibold text-ink-900">{Math.round(elapsed * 100)}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">elapsed</span>
        </Ring>
        <div className="min-w-0">
          <p className="text-lg font-semibold text-ink-900">{term.name}</p>
          <p className="mt-0.5 text-sm text-ink-500">{formatDate(term.startsOn)} – {formatDate(term.endsOn)}</p>
        </div>
      </div>
      <ol className="mt-5 grid grid-cols-6 gap-1.5" aria-label="Term lifecycle">
        {termSteps.map((step, index) => (
          <li key={step} className="min-w-0">
            <span
              className={cn(
                'block h-1.5 rounded-full',
                index < current ? 'bg-brand-600' : index === current ? 'bg-brand-700' : 'bg-ink-200',
              )}
            />
            <span
              className={cn(
                'mt-1.5 block truncate text-[10px] font-semibold',
                index === current ? 'text-ink-900' : 'text-ink-400',
              )}
              aria-current={index === current ? 'step' : undefined}
            >
              {humanize(step)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const CHART_COLORS = ['#b01030', '#343a48', '#e4637f', '#6b7385', '#cdd2da'];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs shadow-raised">
      {label ? <p className="mb-1 font-semibold text-ink-900">{label}</p> : null}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 text-ink-700">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: entry.color }} />
            {entry.name}
          </span>
          <strong className="font-semibold tabular-nums text-ink-900">{formatNumber(entry.value)}</strong>
        </div>
      ))}
    </div>
  );
}

function FacultyTable({ rows }) {
  const chartData = rows.map((row) => ({
    code: row.code,
    name: row.name,
    Courses: row.courses,
    Programmes: row.programs,
    Departments: row.departments,
  }));

  return (
    <Panel title="Faculties at a glance" description="Courses, programmes and departments across faculties" accent="brand" bodyClassName="space-y-5 px-5 pb-5 pt-3">
      {chartData.length > 0 ? (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="Courses" fill="#b01030" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Programmes" fill="#cdd2da" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : null}

      <div className="overflow-x-auto border-t border-ink-100 pt-3">
        <table className="w-full min-w-[520px] text-sm">
          <caption className="sr-only">Faculties with their departments, programmes and courses</caption>
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
              <th scope="col" className="pb-2">Faculty</th>
              <th scope="col" className="px-3 pb-2 text-right">Depts</th>
              <th scope="col" className="px-3 pb-2 text-right">Programmes</th>
              <th scope="col" className="pl-3 pb-2 text-right">Courses</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((row) => (
              <tr key={row.code} className="transition hover:bg-ink-25">
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-[11px] font-semibold text-ink-700">{row.code}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink-900">{row.name}</span>
                      <span className="block truncate text-xs text-ink-500">{row.deanName ? `Dean: ${row.deanName}` : 'Dean not set'}</span>
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-ink-700">{row.departments}</td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-ink-700">{row.programs}</td>
                <td className="pl-3 py-2.5 text-right font-semibold tabular-nums text-ink-900">{row.courses}</td>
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
    <Panel title="Term readiness" description="What must be true before classes start" accent="teal">
      <div className="flex items-center gap-4 rounded-xl border border-ink-100 bg-ink-25/70 p-3.5">
        <Ring value={done / checks.length} size={60} stroke={6} className="text-success-700" trackClassName="text-ink-200" label={`${done} of ${checks.length} readiness checks done`}>
          <span className="text-sm font-semibold text-ink-900">{done}/{checks.length}</span>
        </Ring>
        <div>
          <p className="text-sm font-semibold text-ink-900">{Math.round((done / checks.length) * 100)}% ready</p>
          <p className="text-xs text-ink-500">{checks.length - done} items remaining</p>
        </div>
      </div>
      <ul className="mt-4 space-y-3">
        {checks.map((check) => (
          <li key={check.label} className="flex gap-3">
            <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full', check.done ? 'bg-success-50 text-success-700 ring-1 ring-success-200' : check.pending ? 'text-ink-300' : 'bg-danger-50 text-danger-700 ring-1 ring-danger-200')}>
              {check.done ? <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" /> : <CircleDashed className="size-4" aria-hidden="true" />}
            </span>
            <span>
              <span className={cn('block text-sm font-medium', check.pending ? 'text-ink-500' : 'text-ink-900')}>
                {check.label}
                <span className="sr-only">{check.done ? ' — done' : check.pending ? ' — not built yet' : ' — needs action'}</span>
              </span>
              <span className="block text-xs text-ink-500">{check.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function LevelsAndTypes({ levels, types }) {
  const totalCourses = Math.max(1, types.reduce((sum, row) => sum + row.total, 0));
  const levelChartData = levels.map((row) => ({
    name: row.name,
    Programmes: row.programs,
  }));
  const typeChartData = types.map((row, index) => ({
    name: humanize(row.courseType),
    value: row.total,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));

  return (
    <Panel title="Programmes & courses mix" description="Degree levels and course types" accent="indigo" bodyClassName="space-y-6">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Programmes by degree level</p>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={levelChartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={175} tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="Programmes" fill="#b01030" radius={[0, 6, 6, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border-t border-ink-100 pt-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Course types distribution</p>
        <div className="grid items-center gap-4 sm:grid-cols-[160px_1fr]">
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={typeChartData} dataKey="value" nameKey="name" innerRadius={38} outerRadius={58} paddingAngle={3} stroke="none">
                  {typeChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2 text-sm">
            {typeChartData.map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-ink-700">
                  <span className="size-2.5 rounded-full" style={{ background: item.color }} aria-hidden="true" />
                  {item.name}
                </span>
                <span className="font-semibold tabular-nums text-ink-900">
                  {item.value} <span className="text-xs font-normal text-ink-500">({Math.round((item.value / totalCourses) * 100)}%)</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

function KeyDates({ rows }) {
  return (
    <Panel title="Key academic dates" description="Next on the academic calendar" accent="teal" bodyClassName="pt-3">
      {rows.length === 0 ? <p className="py-8 text-center text-sm text-ink-500">No upcoming dates on the calendar.</p> : (
        <ul className="space-y-2.5">
          {rows.map((row) => {
            const date = new Date(row.startsOn);
            return (
              <li key={`${row.title}-${row.startsOn}`} className="flex items-center gap-3.5 rounded-xl border border-transparent p-1.5 transition hover:border-ink-200/70 hover:bg-ink-25">
                <span className="flex w-13 shrink-0 flex-col overflow-hidden rounded-xl border border-ink-200 bg-white text-center">
                  <span className="bg-brand-50 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-700">
                    {date.toLocaleDateString('en-GB', { month: 'short' })}
                  </span>
                  <span className="py-1 font-display text-lg font-semibold leading-none text-ink-900">{date.getDate()}</span>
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
  Structure: ['brand', Landmark, 'text-brand-700 bg-brand-50'],
  Curriculum: ['brand', BookOpen, 'text-brand-700 bg-brand-50'],
  'Term planning': ['brand', CalendarRange, 'text-brand-700 bg-brand-50'],
  Scheduling: ['brand', Layers, 'text-brand-700 bg-brand-50'],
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

function NeutralMiniBars({ data }) {
  if (!data?.length) return null;
  const max = Math.max(1, ...data);
  return (
    <div className="flex h-10 w-20 items-end justify-end gap-1" aria-hidden="true">
      {data.map((value, index) => (
        <span
          key={index}
          className="w-2 rounded-t-[3px] bg-ink-200"
          style={{ height: `${Math.max(12, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, footer, visual, to }) {
  return (
    <Link
      to={to}
      className="group flex h-full flex-col rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card transition hover:border-ink-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-ink-50 text-ink-700 transition group-hover:bg-brand-50 group-hover:text-brand-700">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        {visual}
      </div>
      <p className="mt-4 text-sm font-medium text-ink-500">{label}</p>
      <p className="mt-1 font-display text-[26px] font-semibold leading-none tracking-tight text-ink-900">
        {typeof value === 'number' ? <CountUp value={value} /> : value}
      </p>
      <p className="mt-auto pt-3 text-xs font-medium text-ink-500">{footer}</p>
    </Link>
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
        <section className="rounded-2xl border border-ink-200/80 bg-white p-6 shadow-card sm:p-7">
          <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div>
              <nav aria-label="Breadcrumb" className="text-xs font-medium text-ink-500">
                <Link to="/admin" className="hover:text-ink-900">Dashboard</Link> <span aria-hidden="true">/</span> Academics
              </nav>
              <h1 className="mt-3 flex items-center gap-3 font-display text-[22px] font-semibold tracking-tight text-ink-900">
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <GraduationCap className="size-5" aria-hidden="true" />
                </span>
                Academics
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-600">
                Plan and run the academic year the way the registrar does: structure, curriculum, term planning and scheduling, in that order.
              </p>
              <dl className="mt-5 grid max-w-lg grid-cols-3 gap-3">
                {[['Faculties', totals.faculties], ['Departments', totals.departments], ['Credit hours', totals.courseCreditHours]].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-ink-200/70 bg-ink-25 px-4 py-3">
                    <dt className="text-xs font-medium text-ink-500">{label}</dt>
                    <dd className="mt-1 font-display text-xl font-semibold text-ink-900"><CountUp value={value} /></dd>
                  </div>
                ))}
              </dl>
            </div>
            <TermCard term={data.terms[0]} />
          </div>
        </section>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal index={2}><MetricCard label="Active programmes" value={totals.programs} icon={GraduationCap} footer={totals.programsInactive ? `${totals.programsInactive} draft or retired` : 'All programmes active'} visual={<NeutralMiniBars data={data.programsByLevel.map((row) => row.programs)} />} to="/admin/academic/programs" /></Reveal>
        <Reveal index={3}><MetricCard label="Course catalogue" value={totals.courses} icon={BookOpen} footer={`${formatNumber(totals.courseCreditHours)} credit hours`} visual={<NeutralMiniBars data={data.faculties.map((row) => row.courses)} />} to="/admin/academic/courses" /></Reveal>
        <Reveal index={4}><MetricCard label="Active curricula" value={totals.curriculaActive} icon={ClipboardList} footer={data.programsWithoutCurriculum.length ? `${data.programsWithoutCurriculum.length} programmes missing one` : 'Every programme covered'} to="/admin/academic/curricula" /></Reveal>
        <Reveal index={5}><MetricCard label="Learning outcomes" value={totals.learningOutcomes} icon={Target} footer={`≈ ${totals.programs ? Math.round(totals.learningOutcomes / totals.programs) : 0} PLOs per programme`} to="/admin/academic/programs" /></Reveal>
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
        <h2 id="work-areas" className="mb-3 text-lg font-semibold text-ink-900">Work areas</h2>
        <WorkAreas me={me} />
      </section>
    </div>
  );
}
