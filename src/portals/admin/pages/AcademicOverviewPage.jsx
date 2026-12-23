import { useQuery } from '@tanstack/react-query';
import { CalendarDays, BookOpen, ClipboardList, GraduationCap, Target } from 'lucide-react';
import { getAdminTerm } from '@/features/academic/api';
import { useAcademicOverview } from '@/features/academic/queries';
import { ErrorState } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Ring } from '../components/Vivid';
import {
  Checklist, FocusCard, Masthead, MetricRow, MixBar, OverviewGrid, OverviewPage, OverviewPanel,
  OverviewSkeleton, Primary, RankedPanel, Support,
} from '../components/ModuleOverview';

const termSteps = ['planned', 'registration', 'in_progress', 'exams', 'result_pending', 'closed'];
/** "1 department" / "2 departments" — an overview never shows "1 departments". */
const count = (value, noun) => `${value} ${noun}${value === 1 ? '' : 's'}`;

/** The focus of the academics overview: where the current term has got to. */
function TermFocus({ term }) {
  if (!term) {
    return (
      <FocusCard className="flex flex-col items-center justify-center text-center">
        <CalendarDays className="size-7 text-ink-400" aria-hidden="true" />
        <p className="mt-3 text-base font-semibold text-ink-900">No upcoming term</p>
        <p className="mt-1 text-sm text-ink-500">Add the next academic year and its terms.</p>
      </FocusCard>
    );
  }
  const start = new Date(term.startsOn).getTime();
  const end = new Date(term.endsOn).getTime();
  const elapsed = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
  const current = Math.max(0, termSteps.indexOf(term.status));
  return (
    <FocusCard>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{humanize(term.status)}</span>
        <span className="font-mono text-xs text-ink-500">{term.yearCode} · {term.code}</span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Ring value={elapsed} size={88} stroke={8} className="text-brand-600" trackClassName="text-ink-200"
          label={`${Math.round(elapsed * 100)}% of ${term.name} elapsed`}>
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
            <span className={cn('block h-1.5 rounded-full', index <= current ? 'bg-brand-600' : 'bg-ink-200')} />
            <span className={cn('mt-1.5 block truncate text-[10px] font-semibold', index === current ? 'text-ink-900' : 'text-ink-400')}
              aria-current={index === current ? 'step' : undefined}>
              {humanize(step)}
            </span>
          </li>
        ))}
      </ol>
    </FocusCard>
  );
}

const readinessChecks = (data, term) => [
  { label: 'Every active programme has an active curriculum', done: data.programsWithoutCurriculum.length === 0, detail: data.programsWithoutCurriculum.length ? `Missing: ${data.programsWithoutCurriculum.map((row) => row.code).join(', ')}` : `${data.totals.curriculaActive} curricula active` },
  { label: 'Next term is defined', done: data.terms.length > 0, detail: data.terms[0]?.name ?? 'Add the next term' },
  { label: 'Academic calendar has upcoming dates', done: data.upcomingDates.length > 0, detail: `${data.upcomingDates.length} dates ahead` },
  // The rest comes from the term itself (docs/13 §5.0), so this list and the term page always agree.
  ...(term ? [['offerings', 'Course offerings created'], ['staffed', 'All sections have an instructor']].map(([key, label]) => { const item = term.readiness.find((row) => row.key === key); return { label, done: Boolean(item?.done), detail: item?.label }; }) : []),
];

/** A-200 Academics overview — docs/13 §2 (common module overview), §4. */
export default function AcademicOverviewPage() {
  useDocumentTitle('Academics · Admin');
  const { data, isPending, isError, error, refetch } = useAcademicOverview();
  const termId = data?.terms[0]?.id;
  const { data: term } = useQuery({ queryKey: ['academic', 'terms', 'overview', termId], queryFn: ({ signal }) => getAdminTerm(termId, signal), enabled: Boolean(termId) });
  if (isPending) return <OverviewSkeleton label="Loading academics overview" />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { totals } = data;
  const checks = readinessChecks(data, term);
  const ready = checks.filter((check) => check.done).length;

  return (
    <OverviewPage>
      <Masthead
        icon={GraduationCap}
        title="Academics"
        lede="Plan and run the academic year the way the registrar does: structure, curriculum, term planning and scheduling, in that order."
        facts={[
          { label: 'Faculties', value: totals.faculties },
          { label: 'Departments', value: totals.departments },
          { label: 'Credit hours', value: totals.courseCreditHours },
        ]}
        aside={<TermFocus term={data.terms[0]} />}
      />

      <MetricRow items={[
        { label: 'Active programmes', value: totals.programs, icon: GraduationCap, to: '/admin/academic/programs', footer: totals.programsInactive ? `${totals.programsInactive} draft or retired` : 'All programmes active' },
        { label: 'Course catalogue', value: totals.courses, icon: BookOpen, to: '/admin/academic/courses', footer: `${formatNumber(totals.courseCreditHours)} credit hours` },
        { label: 'Active curricula', value: totals.curriculaActive, icon: ClipboardList, to: '/admin/academic/curricula', footer: data.programsWithoutCurriculum.length ? `${data.programsWithoutCurriculum.length} programmes missing one` : 'Every programme covered' },
        { label: 'Learning outcomes', value: totals.learningOutcomes, icon: Target, to: '/admin/academic/programs', footer: `≈ ${totals.programs ? Math.round(totals.learningOutcomes / totals.programs) : 0} PLOs per programme` },
      ]} />

      <OverviewGrid>
        <Primary>
          <RankedPanel
            title="Faculties"
            description="Ranked by the measure you pick"
            empty="No faculties yet."
            measures={[
              { value: 'courses', label: 'Courses', valueLabel: 'courses', rows: () => data.faculties.map((row) => ({ label: row.name, value: row.courses, hint: `${count(row.departments, 'department')} · ${count(row.programs, 'programme')}${row.deanName ? ` · Dean: ${row.deanName}` : ''}` })) },
              { value: 'programmes', label: 'Programmes', valueLabel: 'programmes', rows: () => data.faculties.map((row) => ({ label: row.name, value: row.programs, hint: `${count(row.departments, 'department')} · ${count(row.courses, 'course')}` })) },
              { value: 'departments', label: 'Departments', valueLabel: 'departments', rows: () => data.faculties.map((row) => ({ label: row.name, value: row.departments, hint: row.deanName ? `Dean: ${row.deanName}` : 'Dean not set' })) },
            ]}
          />
        </Primary>
        <Support>
          <OverviewPanel title="Readiness" description="What must be true before classes start">
            <div className="flex items-center gap-4 rounded-xl bg-ink-50 p-3.5">
              <Ring value={ready / checks.length} size={60} stroke={6} className="text-success-700" trackClassName="text-ink-200" label={`${ready} of ${checks.length} readiness checks done`}>
                <span className="text-sm font-semibold text-ink-900">{ready}/{checks.length}</span>
              </Ring>
              <div>
                <p className="text-sm font-semibold text-ink-900">{Math.round((ready / checks.length) * 100)}% ready</p>
                <p className="text-xs text-ink-500">{checks.length - ready} items remaining</p>
              </div>
            </div>
            <div className="mt-4"><Checklist items={checks} /></div>
          </OverviewPanel>
        </Support>
      </OverviewGrid>

      <OverviewGrid split>
        <OverviewPanel title="Programme mix" description="Programmes by award level">
          <MixBar parts={data.programsByLevel.map((row) => ({ label: row.name, value: row.programs }))} unit="programmes" />
        </OverviewPanel>
        <OverviewPanel title="Course mix" description="The catalogue by course type">
          <MixBar parts={data.coursesByType.map((row) => ({ label: humanize(row.courseType), value: row.total }))} unit="courses" />
        </OverviewPanel>
      </OverviewGrid>

      <OverviewPanel title="Key dates" description="Next on the academic calendar">
        {data.upcomingDates.length === 0 ? <p className="py-8 text-center text-sm text-ink-500">No upcoming dates on the calendar.</p> : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {data.upcomingDates.map((row) => {
              const date = new Date(row.startsOn);
              return (
                <li key={`${row.title}-${row.startsOn}`} className="flex items-center gap-3.5 rounded-xl p-1.5 transition hover:bg-ink-50">
                  <span className="flex w-12 shrink-0 flex-col overflow-hidden rounded-xl border border-ink-200 text-center">
                    <span className="bg-brand-50 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-700">{date.toLocaleDateString('en-GB', { month: 'short' })}</span>
                    <span className="py-1 font-display text-lg font-semibold leading-none text-ink-900">{date.getDate()}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">{row.title}</span>
                    <span className="block text-xs text-ink-500">{humanize(row.category)}{row.termCode ? ` · ${row.termCode}` : ''}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </OverviewPanel>

    </OverviewPage>
  );
}
