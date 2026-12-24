import { Suspense, lazy } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, CalendarCheck, Check, ClipboardCheck, GraduationCap } from 'lucide-react';
import { NewsLines } from '@/features/comms/NewsLines';
import { openClass, useTeacherDashboard, useTeacherMutation } from '@/features/teaching/api';
import { paperDay, paperTime } from '@/features/exams/components/ExamUi';
import { Section } from '@/features/hr/components/HrUi';
import { CardTable, DaySchedule, FigureCard, MoreLink, changeFrom } from '@/portals/shared/HomeParts';
import { nowInPakistan } from '@/portals/shared/kit';
import { Button, ErrorState, Skeleton, StatusBadge } from '@/shared/ui';
import { PageSkeleton } from '@/shared/ui/Loader';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const TrendChart = lazy(() => import('@/portals/shared/TrendChart'));
const percent = (value) => (value === null || value === undefined ? '—' : `${Math.round(value)}%`);

/** Where a result stands, in the teacher's words. */
const RESULT = { draft: 'Not submitted', submitted: 'With the HOD', hod_approved: 'With the Controller', controller_approved: 'Approved', published: 'Published', locked: 'Closed' };

/** Opens the attendance sheet of a timetabled class, creating it when it has not been opened yet. */
export function useStartClass() {
  const navigate = useNavigate();
  const open = useTeacherMutation(openClass);
  return {
    pending: open.isPending ? open.variables : null,
    start: (slot, date) => (slot.sessionId ? navigate(`/teacher/attendance/${slot.sessionId}`)
      : open.mutate({ sectionId: slot.classSectionId, sessionDate: date, startTime: slot.startTime, endTime: slot.endTime }, { onSuccess: (response) => navigate(`/teacher/attendance/${response.data.id}`), onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) })),
  };
}

/** T-01 — three figures, attendance over the weeks, the sections, and the day beside them. */
export function TeacherDashboardPage() {
  useDocumentTitle('Teacher dashboard');
  const { data: d, error, refetch, isLoading } = useTeacherDashboard();
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <PageSkeleton variant="dashboard" />;
  const k = d.kpis;
  const thisWeek = d.weekly.at(-1)?.percent ?? null; const lastWeek = d.weekly.at(-2)?.percent ?? null;
  const left = k.classesHeld - k.classesMarked;
  const over = k.maxCredits && k.credits > k.maxCredits;
  return (
    <div className="space-y-6">
      <h1 className="sr-only">Teacher dashboard</h1>
      <div className="grid gap-5 md:grid-cols-3">
        <FigureCard icon={ClipboardCheck} label="Classes marked" to="/teacher/attendance" value={k.classesMarked} total={k.classesHeld || null} note={!k.classesHeld ? 'No class held yet' : left ? `${left} still to mark` : 'Every class is marked'} />
        <FigureCard icon={CalendarCheck} label="Average attendance" to="/teacher/sections" value={percent(k.attendanceAverage)} change={changeFrom(thisWeek, lastWeek, { unit: '%' })} note={thisWeek === null ? 'After the first marked class' : `Last marked week ${percent(thisWeek)}`} />
        <FigureCard icon={GraduationCap} label="Results submitted" to="/teacher/results" value={k.resultsSubmitted} total={k.resultsTotal || null} note={!k.resultsTotal ? 'No section with students' : k.resultsSubmitted === k.resultsTotal ? 'All with the HOD' : d.term?.resultPublishOn ? `Results are published on ${formatDate(d.term.resultPublishOn)}` : 'Publish the marks, then submit'} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <AttendanceTrend weekly={d.weekly} min={d.minPercent} />
          <Section title="My sections" description={d.term ? `${d.term.name}, ${k.students} students, ${k.credits}${k.maxCredits ? ` of ${k.maxCredits}` : ''} credit hours${over ? ' (above the limit)' : ''}` : undefined} bodyClassName={d.sections.length ? 'p-0' : undefined} action={<MoreLink to="/teacher/sections">All sections</MoreLink>}>
            {d.sections.length ? <SectionTable rows={d.sections} min={d.minPercent} /> : <p className="py-2 text-[13.5px] text-ink-500">Your department assigns sections in the course offering of each term.</p>}
          </Section>
        </div>
        {/* Below the wide layout the day comes first: today's classes are what a phone is opened for. */}
        <div className="space-y-6 max-xl:order-first">
          <Section title="Class schedule" action={<MoreLink to="/teacher/timetable">Full week</MoreLink>}><Schedule d={d} /></Section>
          <Section title="Waiting for you" bodyClassName="p-2">
            {d.tasks.length ? d.tasks.map((task) => (
              <Link key={task.key} to={task.to} className="group flex items-center gap-4 rounded-xl px-3 py-3 hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none"><span className="min-w-8 text-center font-display text-[22px] font-semibold tabular-nums text-brand-700">{task.count}</span><span className="flex-1 text-[13.5px] text-ink-800">{task.label}</span><ArrowRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-700" aria-hidden="true" /></Link>
            )) : <p className="px-3 py-4 text-[13.5px] text-ink-500">Nothing is waiting. Attendance, requests and results are up to date.</p>}
          </Section>
          {d.duties.length > 0 && <Section title="Exam duties" bodyClassName="px-5 py-2"><ul className="divide-y divide-ink-100">{d.duties.map((duty) => <li key={duty.id} className="py-3"><p className="font-medium text-ink-900">{paperDay(duty.startsAt)}</p><p className="text-[12.5px] text-ink-500">{paperTime(duty.startsAt, duty.durationMin)}, room {duty.roomCode}, {duty.courseCode}, {duty.seats} students</p></li>)}</ul></Section>}
          <Section title="University news" action={<MoreLink to="/teacher/announcements">All</MoreLink>}><NewsLines portal="teacher" to="/teacher/announcements" /></Section>
        </div>
      </div>
    </div>
  );
}

function AttendanceTrend({ weekly, min }) {
  const rows = weekly.map((row) => ({ label: formatDate(row.weekStart).slice(0, 6), title: `Week of ${formatDate(row.weekStart)}`, own: row.percent, other: min, note: `${row.classes} ${row.classes === 1 ? 'class' : 'classes'}` }));
  const low = Math.min(min, ...rows.map((row) => row.own ?? 100));
  const from = low >= 60 ? 50 : 0;
  return (
    <Section title="Attendance of your sections by week">
      {rows.length ? <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}><TrendChart data={rows} ownLabel="Average attendance" otherLabel={`Minimum ${min}%`} ticks={from ? [50, 60, 70, 80, 90, 100] : [0, 25, 50, 75, 100]} format={percent} /></Suspense>
        : <p className="py-6 text-center text-[13.5px] text-ink-500">The weeks appear here once you submit attendance.</p>}
    </Section>
  );
}

function SectionTable({ rows, min }) {
  return (
    <CardTable>
      <thead><tr><th className="text-left">Section</th><th className="text-right">Attendance</th><th className="hidden text-left md:table-cell">Marks published</th><th className="text-left">Result</th></tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td><Link to={`/teacher/sections/${row.id}`} className="font-medium text-ink-900 hover:text-brand-700">{row.courseTitle}</Link><span className="block text-[12.5px] text-ink-500"><span className="font-mono">{row.courseCode}</span>, {row.batchCode ?? `section ${row.sectionCode}`}, {row.students} students</span></td>
            <td className={`text-right font-medium tabular-nums ${row.attendanceAverage !== null && row.attendanceAverage < min ? 'text-danger-700' : ''}`}>{percent(row.attendanceAverage)}</td>
            <td className="hidden md:table-cell">{row.componentCount ? `${row.publishedComponents} of ${row.componentCount}` : 'No plan yet'}</td>
            <td className="whitespace-nowrap"><StatusBadge status={row.resultStatus ?? 'draft'} label={RESULT[row.resultStatus ?? 'draft']} /></td>
          </tr>
        ))}
      </tbody>
    </CardTable>
  );
}

function Schedule({ d }) {
  const { start, pending } = useStartClass();
  const { date, weekday } = nowInPakistan();
  const line = (slot) => ({ ...slot, detail: `${slot.batchCode ?? `Section ${slot.sectionCode}`}, ${slot.students} students`, to: `/teacher/sections/${slot.classSectionId}` });
  // Today comes with the attendance state of each class, the other days are the plain week.
  const slots = [...d.today, ...d.slots.filter((slot) => slot.dayOfWeek !== weekday)].map(line);
  const teaching = d.term && !d.inClasses ? (date < d.term.startDate ? `Classes of ${d.term.name} start on ${formatDate(d.term.startDate)}.` : `Classes of ${d.term.name} ended on ${formatDate(d.term.endDate)}.`) : null;
  const action = (slot, state) => {
    if (['submitted', 'locked'].includes(slot.sessionStatus)) return <Button asChild size="sm" variant="ghost"><Link to={`/teacher/attendance/${slot.sessionId}`}><Check className="text-success-700" aria-hidden="true" />Attendance marked</Link></Button>;
    if (d.sections.some((row) => row.id === slot.classSectionId && (row.resultStatus ?? 'draft') !== 'draft')) return <span className="text-[12.5px] text-ink-500">Result submitted</span>;
    return <Button size="sm" variant={state === 'next' ? 'secondary' : 'primary'} loading={pending?.sectionId === slot.classSectionId && pending?.startTime === slot.startTime} onClick={() => start(slot, date)}>{slot.sessionId ? 'Continue attendance' : 'Mark attendance'}</Button>;
  };
  return <DaySchedule slots={slots} todayNote={teaching} renderAction={action} />;
}
