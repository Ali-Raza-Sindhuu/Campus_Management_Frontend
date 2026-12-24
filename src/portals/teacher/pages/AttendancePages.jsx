import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCheck, LockOpen } from 'lucide-react';
import { discardClass, reopenClass, reviewStudentLeave, saveClass, teacherPhotoUrl, useClassSheet, useStudentLeave, useTeacherMutation, useUnmarked } from '@/features/teaching/api';
import { PersonPhoto, clock, dayLong, dayShort } from '@/portals/shared/kit';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Input, PageHeader, SegmentedControl, Skeleton, usePrompt } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { useStartClass } from './TeacherDashboardPage';

const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);

/** Attendance home: classes still without a sheet, grouped by day, and the leave requests of students (TR5). */
export function AttendancePage() {
  useDocumentTitle('Attendance');
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'leave' ? 'leave' : 'mark';
  const unmarked = useUnmarked();
  const leave = useStudentLeave();
  const pending = (leave.data ?? []).filter((row) => row.status === 'pending').length;
  return (
    <>
      <PageHeader title="Attendance" description="Classes on your timetable that have no attendance yet, and leave requests from your students."
        actions={<SegmentedControl label="View" value={view} onChange={(value) => setParams(value === 'leave' ? { view: 'leave' } : {}, { replace: true })} items={[{ value: 'mark', label: `To mark${unmarked.data ? ` (${unmarked.data.length})` : ''}` }, { value: 'leave', label: `Student leave${pending ? ` (${pending})` : ''}` }]} />} />
      {view === 'mark' ? <ToMark query={unmarked} /> : <LeaveQueue query={leave} />}
    </>
  );
}

function ToMark({ query }) {
  const { start, pending } = useStartClass();
  const days = useMemo(() => { const map = new Map(); for (const row of query.data ?? []) map.set(row.date, [...(map.get(row.date) ?? []), row]); return [...map]; }, [query.data]);
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (query.isLoading) return <Skeleton className="h-64 rounded-2xl" />;
  if (!days.length) return <EmptyState icon={CheckCheck} title="Every class is marked" description="A class appears here once its time has started and no attendance has been submitted." />;
  return (
    <div className="space-y-5">
      {days.map(([date, rows]) => (
        <section key={date} className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-2 md:grid-cols-[180px_minmax(0,1fr)]">
          <h2 className="pt-3 text-[14px] font-semibold text-ink-700">{dayShort(date)}</h2>
          <ul className="divide-y divide-ink-100 rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
            {rows.map((row) => (
              <li key={`${row.classSectionId}${row.startTime}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                <span className="w-20 shrink-0 text-[13px] tabular-nums text-ink-600">{clock(row.startTime)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink-900">{row.courseTitle}</span><span className="text-[12.5px] text-ink-500"><span className="font-mono">{row.courseCode}</span> · Section {row.sectionCode} · Room {row.roomCode ?? 'not set'}</span></span>
                {row.sessionId && <Badge intent="warning">Not submitted</Badge>}
                <Button size="sm" variant="soft" loading={pending?.sectionId === row.classSectionId && pending?.sessionDate === row.date && pending?.startTime === row.startTime} onClick={() => start(row, row.date)}>{row.sessionId ? 'Continue' : 'Mark attendance'}</Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function LeaveQueue({ query }) {
  const review = useTeacherMutation(reviewStudentLeave);
  const [ask, dialog] = usePrompt();
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (query.isLoading) return <Skeleton className="h-64 rounded-2xl" />;
  if (!query.data.length) return <EmptyState title="No leave requests" description="Requests from students of your sections appear here." />;
  const decide = (row, decision, note) => review.mutate({ id: row.id, decision, note }, { onSuccess: () => toast.success(decision === 'approved' ? 'Leave approved. The absence now counts as leave.' : 'Leave rejected'), onError: fail });
  const reject = async (row) => { const values = await ask({ title: `Reject leave of ${row.fullName}?`, description: 'The absence stays in the attendance percentage. The student sees your reason.', submitLabel: 'Reject leave', fields: [{ name: 'note', label: 'Reason', type: 'textarea', required: true }] }); if (values?.note?.trim()) decide(row, 'rejected', values.note.trim()); };
  return (
    <ul className="space-y-3">
      {query.data.map((row) => (
        <li key={row.id} className="flex flex-wrap items-start gap-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200">
          <PersonPhoto name={row.fullName} src={teacherPhotoUrl(row.studentId, row.photoVersion)} size={44} />
          <div className="min-w-0 flex-1 basis-64">
            <p className="font-medium text-ink-900">{row.fullName} <span className="ml-1 font-mono text-[12px] font-normal text-ink-500">{row.registrationNo}</span></p>
            <p className="mt-0.5 text-[13px] text-ink-600">{formatDate(row.fromDate)}{row.toDate !== row.fromDate ? ` to ${formatDate(row.toDate)}` : ''} · {row.courseCode} section {row.sectionCode} · {row.sessionsInRange} {row.sessionsInRange === 1 ? 'class' : 'classes'}</p>
            <p className="mt-2 max-w-prose text-[14px] text-ink-800">{row.reason}</p>
            {row.reviewNote && <p className="mt-1.5 text-[13px] text-ink-500">Your note: {row.reviewNote}</p>}
          </div>
          {row.status === 'pending' ? <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => reject(row)}>Reject</Button><Button size="sm" loading={review.isPending && review.variables.id === row.id} onClick={() => decide(row, 'approved')}>Approve</Button></div>
            : <Badge intent={row.status === 'approved' ? 'success' : 'danger'}>{row.status === 'approved' ? 'Approved' : 'Rejected'}</Badge>}
        </li>
      ))}
      {dialog}
    </ul>
  );
}

const MARKS = [
  { value: 'present', key: 'P', label: 'Present', on: 'bg-success-700 text-white' }, { value: 'late', key: 'L', label: 'Late', on: 'bg-gold-500 text-ink-950' },
  { value: 'absent', key: 'A', label: 'Absent', on: 'bg-danger-700 text-white' }, { value: 'leave', key: 'E', label: 'On leave', on: 'bg-ink-700 text-white' },
];
/** T-04 — one sheet per class. Big touch targets on a phone; P, L, A and E plus ↓ ↑ on a keyboard. */
export function MarkAttendancePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: d, error, refetch, isLoading } = useClassSheet(id);
  const save = useTeacherMutation(saveClass);
  const reopen = useTeacherMutation(reopenClass);
  const discard = useTeacherMutation(discardClass);
  const [marks, setMarks] = useState({});
  const [topic, setTopic] = useState('');
  const [dialog, setDialog] = useState(null);
  const [touched, setTouched] = useState(false);
  useDocumentTitle(d ? `${d.section.courseCode} attendance` : 'Attendance');
  useEffect(() => { if (d) { setMarks(Object.fromEntries(d.marks.map((row) => [row.enrollmentId, row.status ?? 'present']))); setTopic(d.topic ?? ''); setTouched(false); } }, [d]);
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  const locked = d.status !== 'open' && d.status !== 'draft';
  const statusOf = (row) => marks[row.enrollmentId] ?? row.status ?? 'present';
  const count = (status) => d.marks.filter((row) => statusOf(row) === status).length;
  const set = (enrollmentId, status) => { setMarks((current) => ({ ...current, [enrollmentId]: status })); setTouched(true); };
  const onKeyDown = (event, row, index) => {
    const picked = MARKS.find((mark) => mark.key === event.key.toUpperCase());
    const go = (to) => document.querySelector(`[data-student="${to}"]`)?.focus();
    if (picked && !locked) { event.preventDefault(); set(row.enrollmentId, picked.value); go(index + 1); }
    if (event.key === 'ArrowDown') { event.preventDefault(); go(index + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); go(index - 1); }
  };
  const store = (submit) => save.mutate({ id: d.id, topic: topic.trim() || undefined, submit, marks: d.marks.map((row) => ({ enrollmentId: Number(row.enrollmentId), status: statusOf(row) })) }, { onSuccess: () => { setDialog(null); toast.success(submit ? `Attendance submitted: ${count('present') + count('late')} of ${d.marks.length} attended` : 'Saved. Submit it when you are done.'); if (submit) navigate(`/teacher/sections/${d.classSectionId}?tab=attendance`); }, onError: fail });
  return (
    <div className="mx-auto max-w-[860px] pb-24">
      <PageHeader title={`${d.section.courseCode} ${d.section.courseTitle}`} breadcrumbs={[{ label: 'My sections', to: '/teacher/sections' }, { label: `${d.section.courseCode} ${d.section.batchCode ?? d.section.sectionCode}`, to: `/teacher/sections/${d.classSectionId}?tab=attendance` }, { label: 'Attendance' }]}
        description={`${dayLong(d.sessionDate)}, ${clock(d.startTime)} to ${clock(d.endTime)}`} badge={locked ? <Badge intent="success" dot>Submitted</Badge> : <Badge intent="warning" dot>Not submitted</Badge>}
        actions={locked ? d.canReopen && <Button variant="secondary" loading={reopen.isPending} onClick={() => reopen.mutate(d.id, { onSuccess: () => toast.success('Open for correction'), onError: fail })}><LockOpen />Correct attendance</Button>
          : <>{!d.submittedAt && <Button variant="ghost" onClick={() => setDialog('discard')}>Discard</Button>}<Button variant="secondary" onClick={() => { setMarks(Object.fromEntries(d.marks.map((row) => [row.enrollmentId, statusOf(row) === 'leave' ? 'leave' : 'present']))); setTouched(true); }}><CheckCheck />All present</Button></>} />
      {locked && <p className="mb-4 text-[13px] text-ink-600">Submitted {formatDateTime(d.submittedAt)}. {d.canReopen ? `It can be corrected within ${d.correctionHours} hours of submission.` : 'The correction time has passed. Ask the academic office to change it.'}</p>}
      <label className="mb-4 block"><span className="mb-1.5 block text-[13px] font-medium text-ink-800">Topic taught</span><Input value={topic} disabled={locked} maxLength={255} placeholder="For example: Binary search trees, insertion and deletion" onChange={(event) => { setTopic(event.target.value); setTouched(true); }} /></label>
      <ul className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
        {d.marks.map((row, index) => (
          <li key={row.enrollmentId} tabIndex={0} data-student={index} onKeyDown={(event) => onKeyDown(event, row, index)} className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-ink-100 px-4 py-3 first:border-t-0 focus-visible:bg-brand-50/60 focus-visible:outline-none sm:px-5', statusOf(row) === 'absent' && 'bg-danger-50/60')}>
            <span className="w-5 text-right text-[12px] tabular-nums text-ink-500">{index + 1}</span>
            <PersonPhoto name={row.fullName} src={teacherPhotoUrl(row.studentId, row.photoVersion)} size={40} />
            <span className="min-w-0 flex-1 basis-40"><span className="block truncate text-[14.5px] font-medium text-ink-900">{row.fullName}</span><span className="text-[12px] text-ink-500"><span className="font-mono">{row.registrationNo}</span>{row.attendancePercent !== null && <span className={cn('ml-2', row.risk !== 'ok' && 'font-semibold text-danger-700')}>{row.attendancePercent}% so far</span>}</span></span>
            <span role="radiogroup" aria-label={`Attendance of ${row.fullName}`} className="grid w-full grid-cols-4 gap-1 rounded-xl bg-ink-100 p-1 sm:w-auto">
              {MARKS.map((mark) => <button key={mark.value} type="button" role="radio" tabIndex={-1} aria-checked={statusOf(row) === mark.value} disabled={locked} onClick={() => set(row.enrollmentId, mark.value)} className={cn('h-10 rounded-lg px-3 text-[13px] font-semibold transition disabled:cursor-default sm:h-9', statusOf(row) === mark.value ? mark.on : 'text-ink-600 hover:bg-white')}>{mark.label}</button>)}
            </span>
          </li>
        ))}
      </ul>
      <div className="fixed inset-x-0 bottom-14 z-20 border-t border-ink-200 bg-white/95 backdrop-blur lg:bottom-0 lg:left-[248px]">
        <div className="mx-auto flex max-w-[892px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="flex gap-4 text-[13px] tabular-nums text-ink-700" aria-live="polite">{MARKS.map((mark) => <span key={mark.value}><b className="font-semibold text-ink-900">{count(mark.value)}</b> {mark.label.toLowerCase()}</span>)}</p>
          {!locked && <div className="flex gap-2"><Button variant="secondary" disabled={!touched} loading={save.isPending && !save.variables.submit} onClick={() => store(false)}>Save for later</Button><Button loading={save.isPending && save.variables.submit} onClick={() => store(true)}>Submit attendance</Button></div>}
          {locked && <Button asChild variant="secondary"><Link to={`/teacher/sections/${d.classSectionId}?tab=attendance`}>Back to section</Link></Button>}
        </div>
      </div>
      <ConfirmDialog open={dialog === 'discard'} onOpenChange={() => setDialog(null)} title="Discard this class?" description="Use this when the class was not held. The sheet is removed and nothing counts towards attendance." confirmLabel="Discard class" loading={discard.isPending} onConfirm={() => discard.mutate(d.id, { onSuccess: () => { toast.success('Class discarded'); navigate(`/teacher/sections/${d.classSectionId}?tab=attendance`); }, onError: fail })} />
    </div>
  );
}
