import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import { useMySections, useTeacherTerms, useTeacherTimetable } from '@/features/teaching/api';
import { ExamTermSelect, ResultStatusBadge, paperDay, paperTime } from '@/features/exams/components/ExamUi';
import { Section } from '@/features/hr/components/HrUi';
import { DAYS, Ring, WeekTimetable, attendanceTone, clock, nowInPakistan } from '@/portals/shared/kit';
import { downloadCalendar } from '@/portals/shared/ics';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const slotLine = (slots) => slots.map((slot) => `${DAYS[slot.dayOfWeek - 1].slice(0, 3)} ${clock(slot.startTime)}`).join(', ');

/** TR14 — opens on the term that contains today, else the latest one that has started. */
export function termOfToday(terms = [], date = nowInPakistan().date) {
  const on = (value) => String(value).slice(0, 10);
  return terms.find((term) => on(term.startsOn) <= date && on(term.endsOn) >= date) ?? terms.find((term) => on(term.startsOn) <= date) ?? terms[0];
}

function useTermPick() {
  const terms = useTeacherTerms();
  const [picked, setPicked] = useState('');
  const termId = picked || String(termOfToday(terms.data)?.id ?? '');
  return { termId, control: (terms.data?.length ?? 0) > 1 ? <ExamTermSelect terms={terms.data} value={termId} onChange={setPicked} /> : null };
}

/** T-02 */
export function SectionsPage() {
  useDocumentTitle('My sections');
  const { termId, control } = useTermPick();
  const { data, error, refetch, isLoading } = useMySections(termId);
  return (
    <>
      <PageHeader title="My sections" description={data?.term ? `${data.term.name}. Open a section for its students, attendance, marks and materials.` : undefined} actions={control} />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && <Skeleton className="h-64 rounded-2xl" />}
      {data && !data.sections.length && <EmptyState title="No sections in this term" description="Your department assigns sections in the course offering of each term." />}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {data?.sections.map((row) => (
          <Link key={row.id} to={`/teacher/sections/${row.id}`} className="group flex flex-col rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200 transition hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none">
            <span className="flex items-start justify-between gap-4">
              <span className="min-w-0"><span className="font-mono text-[12.5px] font-semibold text-brand-700">{row.courseCode}</span><span className="mt-1 block text-balance text-[17px] font-semibold leading-snug text-ink-900 group-hover:text-brand-700">{row.courseTitle}</span><span className="mt-1 block text-[13px] text-ink-500">{row.batchCode ? `${row.batchCode}, ` : ''}section {row.sectionCode}</span></span>
              <Ring value={row.attendanceAverage} size={64} stroke={6} tone={attendanceTone(row.attendanceAverage, data.minPercent)} label="Average attendance"><span className="text-[14px] font-semibold tabular-nums">{row.attendanceAverage === null ? '—' : `${Math.round(row.attendanceAverage)}%`}</span></Ring>
            </span>
            <span className="mt-4 text-[13px] text-ink-600">{row.slots.length ? slotLine(row.slots) : 'No weekly slot yet'}</span>
            <span className="mt-4 flex items-center justify-between gap-3 border-t border-ink-100 pt-4 text-[13px] text-ink-600"><span>{row.students} students · {row.sessionsHeld} classes held</span><ResultStatusBadge status={row.resultStatus ?? 'draft'} /></span>
          </Link>
        ))}
      </div>
    </>
  );
}

/** T-05 */
export function TimetablePage() {
  useDocumentTitle('Timetable');
  const navigate = useNavigate();
  const { termId, control } = useTermPick();
  const { data, error, refetch, isLoading } = useTeacherTimetable(termId);
  return (
    <>
      <PageHeader title="Timetable" description={data?.term ? `${data.term.name}, ${data.slots.length} classes a week.` : undefined}
        actions={<>{control}{data?.slots.length > 0 && <Button variant="secondary" onClick={() => downloadCalendar(data.slots, data.term, 'my-timetable.ics')}><CalendarPlus />Add to calendar</Button>}</>} />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && <Skeleton className="h-[480px] rounded-2xl" />}
      {data && (data.slots.length ? <WeekTimetable slots={data.slots} onPick={(slot) => navigate(`/teacher/sections/${slot.classSectionId}`)} /> : <EmptyState title="No classes on the timetable" description="Classes appear here when the academic office publishes the timetable of the term." />)}
      {data?.duties.length > 0 && <Section title="Exam duties" className="mt-6" bodyClassName="px-5 py-2"><ul className="divide-y divide-ink-100">{data.duties.map((duty) => <li key={duty.id} className="flex flex-wrap justify-between gap-2 py-3 text-[13.5px]"><span className="font-medium text-ink-900">{paperDay(duty.startsAt)}, {paperTime(duty.startsAt, duty.durationMin)}</span><span className="text-ink-600">Room {duty.roomCode} · {duty.courseCode} {duty.courseTitle}</span></li>)}</ul></Section>}
    </>
  );
}

const NEXT = { draft: 'Finish the marks and submit', submitted: 'With the HOD', hod_approved: 'With the Controller', controller_approved: 'About to be published', published: 'Visible to students', locked: 'Closed' };
/** T-06 */
export function ResultsPage() {
  useDocumentTitle('Results');
  const { termId, control } = useTermPick();
  const { data, error, refetch, isLoading } = useMySections(termId);
  const rows = (data?.sections ?? []).filter((row) => row.students > 0);
  const STEPS = ['draft', 'submitted', 'hod_approved', 'controller_approved', 'published'];
  return (
    <>
      <PageHeader title="Results" description="Publish every component, then submit the section. The HOD and the Controller approve it before students see grades." actions={control} />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && <Skeleton className="h-64 rounded-2xl" />}
      {data && !rows.length && <EmptyState title="No results to enter" description="Sections with registered students appear here." />}
      <ul className="space-y-4">
        {rows.map((row) => {
          const at = row.resultStatus === 'locked' ? 4 : Math.max(0, STEPS.indexOf(row.resultStatus ?? 'draft'));
          return (
            <li key={row.id} className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><p className="text-[16px] font-semibold text-ink-900">{row.courseTitle}</p><p className="text-[13px] text-ink-500"><span className="font-mono">{row.courseCode}</span> · {row.batchCode ?? `Section ${row.sectionCode}`} · {row.students} students · {row.publishedComponents} of {row.componentCount} components published</p></div>
                <Button asChild variant={at === 0 ? 'primary' : 'secondary'}><Link to={`/teacher/sections/${row.id}?tab=marks`}>{at === 0 ? 'Enter marks' : 'View marks'}</Link></Button>
              </div>
              {row.returnNote && at === 0 && <p className="mt-3 rounded-lg bg-warning-50 px-4 py-2.5 text-[13px] text-warning-700"><b>Returned for correction:</b> {row.returnNote}</p>}
              <ol className="mt-5 grid grid-cols-5 gap-1.5" aria-label="Result progress">
                {['Marks', 'HOD', 'Controller', 'Ready', 'Published'].map((step, index) => <li key={step}><span className={`block h-1.5 rounded-full ${index < at || at === 4 ? 'bg-success-700' : index === at ? 'bg-brand-600' : 'bg-ink-100'}`} /><span className={`mt-1.5 block text-[12px] ${index === at ? 'font-semibold text-ink-900' : 'text-ink-500'}`}>{step}</span></li>)}
              </ol>
              <p className="mt-2 text-[12.5px] text-ink-500">{NEXT[row.resultStatus ?? 'draft']}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
