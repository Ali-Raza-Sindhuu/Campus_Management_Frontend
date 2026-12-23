import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Check } from 'lucide-react';
import { NewsLines } from '@/features/comms/NewsLines';
import { openClass, useTeacherDashboard, useTeacherMutation } from '@/features/teaching/api';
import { ResultStatusBadge, paperDay, paperTime } from '@/features/exams/components/ExamUi';
import { Section } from '@/features/hr/components/HrUi';
import { DayLine, Ring, attendanceTone, clock, dayLong, dayShort, nowInPakistan } from '@/portals/shared/kit';
import { Button, ErrorState } from '@/shared/ui';
import { PageSkeleton } from '@/shared/ui/Loader';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { daysUntil, formatDate } from '@/shared/lib/format';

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

/** T-01 — what today holds first, then what is waiting, then each section's state. */
export function TeacherDashboardPage() {
  useDocumentTitle('Teacher dashboard');
  const { data: d, error, refetch, isLoading } = useTeacherDashboard();
  const { start, pending } = useStartClass();
  const { date } = nowInPakistan();
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <PageSkeleton variant="dashboard" />;
  const k = d.kpis;
  const over = k.maxCredits && k.credits > k.maxCredits;
  const deadlines = d.term ? [['Final exams start', d.term.finalStart], ['Final exams end', d.term.finalEnd], ['Results published', d.term.resultPublishOn]].filter(([, on]) => on && String(on).slice(0, 10) >= date) : [];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-semibold tracking-tight">{dayLong(date)}</h1>
          <p className="mt-1 text-[14px] text-ink-600">{d.term ? `${d.term.name}: ${k.sections} sections, ${k.students} students, ${k.credits}${k.maxCredits ? ` of ${k.maxCredits}` : ''} credit hours` : 'No sections are assigned to you yet.'}{over && <span className="font-medium text-warning-700"> (above the limit)</span>}</p></div>
        <Button asChild variant="secondary"><Link to="/teacher/timetable">Week timetable</Link></Button>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Section title="Today's classes">
            <DayLine slots={d.today.map((slot) => ({ ...slot, hint: `${slot.batchCode ?? `Section ${slot.sectionCode}`}, ${slot.students} students`, to: `/teacher/sections/${slot.classSectionId}` }))} empty="No classes today."
              renderAside={(slot, state) => (['submitted', 'locked'].includes(slot.sessionStatus)
                ? <Button asChild size="sm" variant="ghost"><Link to={`/teacher/attendance/${slot.sessionId}`}><Check className="text-success-700" />Marked</Link></Button>
                : d.sections.some((row) => row.id === slot.classSectionId && (row.resultStatus ?? 'draft') !== 'draft') ? <span className="text-[12.5px] text-ink-500">Result submitted</span>
                : <Button size="sm" variant={state === 'next' ? 'secondary' : 'primary'} loading={pending?.sectionId === slot.classSectionId && pending?.startTime === slot.startTime} onClick={() => start(slot, date)}>{slot.sessionId ? 'Continue' : 'Mark attendance'}</Button>)} />
          </Section>
          <Section title="My sections" bodyClassName="p-0" action={<Link to="/teacher/sections" className="text-[13px] font-medium text-brand-700 hover:underline">All sections</Link>}>
            <ul className="divide-y divide-ink-100">
              {d.sections.map((row) => (
                <li key={row.id}>
                  <Link to={`/teacher/sections/${row.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 transition hover:bg-ink-25 sm:grid-cols-[auto_1fr_150px_170px]">
                    <Ring value={row.attendanceAverage} size={52} stroke={5} tone={attendanceTone(row.attendanceAverage)} label={`Average attendance ${row.attendanceAverage ?? 'not recorded'}`}><span className="text-[12px] font-semibold tabular-nums">{row.attendanceAverage === null ? '—' : `${Math.round(row.attendanceAverage)}%`}</span></Ring>
                    <span className="min-w-0"><span className="block truncate text-[14.5px] font-medium text-ink-900">{row.courseTitle}</span><span className="text-[12.5px] text-ink-500"><span className="font-mono">{row.courseCode}</span> · {row.batchCode ?? `Section ${row.sectionCode}`} · {row.students} students</span></span>
                    <span className="hidden sm:block"><span className="text-[12.5px] text-ink-600">{row.publishedComponents} of {row.componentCount} marks published</span><span className="mt-1.5 flex gap-1" aria-hidden="true">{Array.from({ length: row.componentCount || 1 }, (_, index) => <span key={index} className={`h-1.5 flex-1 rounded-full ${index < row.publishedComponents ? 'bg-brand-600' : 'bg-ink-100'}`} />)}</span></span>
                    <span className="justify-self-end"><ResultStatusBadge status={row.resultStatus ?? 'draft'} /></span>
                  </Link>
                </li>
              ))}
              {!d.sections.length && <li className="px-5 py-8 text-ink-500">Your department assigns sections in the course offering of each term.</li>}
            </ul>
          </Section>
        </div>
        <div className="space-y-6">
          <Section title="Waiting for you" bodyClassName="p-2">
            {d.tasks.length ? d.tasks.map((task) => (
              <Link key={task.key} to={task.to} className="group flex items-center gap-4 rounded-xl px-3 py-3 hover:bg-ink-50"><span className="min-w-8 text-center font-display text-[22px] font-semibold tabular-nums text-brand-700">{task.count}</span><span className="flex-1 text-[13.5px] text-ink-800">{task.label}</span><ArrowRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-700" /></Link>
            )) : <p className="px-3 py-4 text-ink-500">Nothing is waiting. Attendance, requests and results are up to date.</p>}
          </Section>
          <Section title="From the university" action={<Link to="/teacher/announcements" className="text-[13px] font-medium text-brand-700 hover:underline">All</Link>}><NewsLines portal="teacher" to="/teacher/announcements" /></Section>
          {d.unmarked.rows.length > 0 && (
            <Section title="Latest unmarked classes" bodyClassName="px-5 py-2">
              <ul className="divide-y divide-ink-100">{d.unmarked.rows.slice(0, 3).map((row) => (
                <li key={`${row.classSectionId}${row.date}${row.startTime}`} className="flex items-center justify-between gap-3 py-2.5"><span><span className="block text-[13.5px] font-medium text-ink-900">{row.courseCode}, {dayShort(row.date)}</span><span className="text-[12.5px] text-ink-500">{clock(row.startTime)}</span></span><Button size="sm" variant="soft" onClick={() => start(row, row.date)}>Mark</Button></li>
              ))}</ul>
            </Section>
          )}
          <Section title="Exam duties" bodyClassName="px-5 py-2">
            {d.duties.length ? <ul className="divide-y divide-ink-100">{d.duties.map((duty) => <li key={duty.id} className="py-3"><p className="font-medium text-ink-900">{paperDay(duty.startsAt)}</p><p className="text-[12.5px] text-ink-500">{paperTime(duty.startsAt, duty.durationMin)} · Room {duty.roomCode} · {duty.courseCode} · {duty.seats} students</p></li>)}</ul> : <p className="py-3 text-ink-500">No invigilation is assigned to you.</p>}
          </Section>
          {deadlines.length > 0 && <Section title="Coming up" bodyClassName="px-5 py-2"><ul className="divide-y divide-ink-100">{deadlines.map(([label, on]) => <li key={label} className="flex justify-between gap-3 py-2.5 text-[13.5px]"><span className="text-ink-700">{label}</span><span className="text-right"><span className="font-medium text-ink-900">{formatDate(on)}</span><span className="block text-[12px] text-ink-500">in {daysUntil(on)} days</span></span></li>)}</ul></Section>}
        </div>
      </div>
    </div>
  );
}
