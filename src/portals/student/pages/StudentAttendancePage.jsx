import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { submitLeave } from '@/features/registration/api';
import { useStudentAttendance, useStudentRegistrationMutation } from '@/features/registration/queries';
import { EligibilityBadge, TermSelect } from '@/features/registration/components/RegistrationUi';
import { roomText, useAttendanceMarks, useOwnLeave } from '@/features/teaching/studentApi';
import { ActionDialog, Section } from '@/features/hr/components/HrUi';
import { AttendanceDots, AttendanceKey, Ring, attendanceTone } from '@/portals/shared/kit';
import { Button, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';
import { useCurrentTerm } from '../components';

/** S-05 — the percentage translated into classes, with one mark per class held (docs/13 RG13–RG14). */
export default function StudentAttendancePage() {
  useDocumentTitle('Attendance');
  const current = useCurrentTerm();
  const [picked, setPicked] = useState('');
  const termId = picked || current.termId;
  const { data, error, refetch, isLoading } = useStudentAttendance(termId);
  const rows = data?.rows ?? [];
  const min = data?.rules?.minPercent ?? 75;
  const marks = useAttendanceMarks(rows.map((row) => row.classSectionId));
  const leave = useOwnLeave();
  const send = useStudentRegistrationMutation(submitLeave);
  const [form, setForm] = useState(null);
  const set = (patch) => setForm((value) => ({ ...value, ...patch }));
  const submit = (event) => { event.preventDefault(); send.mutate({ ...form, classSectionId: Number(form.classSectionId), reason: form.reason.trim() }, { onSuccess: () => { setForm(null); leave.refetch(); toast.success('Leave request sent to your teacher'); }, onError: (failure) => toast.error(failure.errors?.[0]?.message ?? failure.message) }); };
  return (
    <>
      <PageHeader title="Attendance" description={`You need ${min}% in a course to sit its final exam. Approved leave does not count against you.`}
        actions={<><TermSelect terms={current.terms.data ?? []} value={termId} onChange={setPicked} />{rows.length > 0 && <Button onClick={() => setForm({ classSectionId: rows[0].classSectionId, fromDate: '', toDate: '', reason: '' })}><Plus />Ask for leave</Button>}</>} />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && <Skeleton className="h-96 rounded-2xl" />}
      {data && !rows.length && <EmptyState title="No attendance in this term" description="Classes are counted once your teacher submits attendance." />}
      {rows.length > 0 && (
        <>
          <ul className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
            {rows.map((row) => (
              <li key={row.classSectionId} className="border-t border-ink-100 first:border-t-0">
                <Link to={`/student/courses/${row.classSectionId}?tab=attendance&term=${termId}`} className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-3 px-5 py-4 transition hover:bg-ink-25 lg:grid-cols-[auto_minmax(220px,1fr)_minmax(260px,1.1fr)_120px]">
                  <Ring value={row.attendancePercent} size={68} stroke={7} tone={attendanceTone(row.attendancePercent, min)} label="Attendance"><span className="text-[15px] font-semibold tabular-nums">{row.attendancePercent === null ? '—' : `${Math.round(row.attendancePercent)}%`}</span></Ring>
                  <span className="min-w-0"><span className="block text-[15px] font-semibold text-ink-900">{row.courseTitle}</span><span className="block text-[13px] text-ink-600">{roomText(row, min)}</span></span>
                  <span className="col-span-2 lg:col-span-1"><AttendanceDots marks={marks.get(row.classSectionId) ?? []} /><span className="mt-1.5 block text-[12.5px] text-ink-500">{row.sessionsHeld} classes, {row.absent} absent{Number(row.late) > 0 && `, ${row.late} late`}{Number(row.leaveCount) > 0 && `, ${row.leaveCount} on leave`}</span></span>
                  <span className="col-span-2 lg:col-span-1 lg:justify-self-end"><EligibilityBadge value={row.eligibility} /></span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3"><AttendanceKey /></div>
        </>
      )}
      {leave.data?.length > 0 && <Section title="Leave requests" className="mt-6" bodyClassName="p-0"><ul className="divide-y divide-ink-100">{leave.data.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"><span className="min-w-0"><span className="block font-medium text-ink-900">{row.courseTitle}, {formatDate(row.fromDate)}{row.toDate !== row.fromDate && ` to ${formatDate(row.toDate)}`}</span><span className="text-[13px] text-ink-600">{row.reason}</span>{row.reviewNote && <span className="block text-[13px] text-ink-500">Teacher: {row.reviewNote}</span>}</span><StatusBadge status={row.status} /></li>)}</ul></Section>}
      <ActionDialog open={Boolean(form)} onOpenChange={(next) => !next && setForm(null)} title="Ask for leave" description="Your teacher decides. If it is approved, absences on these days count as leave." className="max-w-md">
        {form && <form onSubmit={submit} className="space-y-4">
          <Field label="Course" required>{(field) => <Select id={field.id} value={form.classSectionId} onChange={(event) => set({ classSectionId: event.target.value })}>{rows.map((row) => <option key={row.classSectionId} value={row.classSectionId}>{row.courseCode} {row.courseTitle}</option>)}</Select>}</Field>
          <div className="grid grid-cols-2 gap-3"><Field label="From" required>{(field) => <Input id={field.id} type="date" required value={form.fromDate} onChange={(event) => set({ fromDate: event.target.value, toDate: form.toDate && form.toDate >= event.target.value ? form.toDate : event.target.value })} />}</Field><Field label="To" required>{(field) => <Input id={field.id} type="date" required min={form.fromDate} value={form.toDate} onChange={(event) => set({ toDate: event.target.value })} />}</Field></div>
          <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} required minLength={5} value={form.reason} onChange={(event) => set({ reason: event.target.value })} />}</Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={send.isPending}>Send request</Button></div>
        </form>}
      </ActionDialog>
    </>
  );
}
