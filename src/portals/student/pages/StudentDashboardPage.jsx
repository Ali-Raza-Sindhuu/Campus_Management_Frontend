import { useState } from 'react';
import { toast } from 'sonner';
import { BookOpen, CalendarDays, ClipboardList, FileText } from 'lucide-react';
import { useStudentDashboard, useStudentPrograms, useStudentSelfActions } from '@/features/students/queries';
import { useStudentTerms, useStudentTimetable } from '@/features/registration/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, PageHeader, StatusBadge, Select } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';

/** S-01 Student dashboard — identity and intake data sourced from SIS/Academic. */
export default function StudentDashboardPage() {
  useDocumentTitle('Student dashboard');
  const query = useStudentDashboard();
  const programs = useStudentPrograms();
  const terms = useStudentTerms();
  const activeTerm = terms.data?.[0]?.id;
  const timetable = useStudentTimetable(activeTerm);
  const actions = useStudentSelfActions();
  const [requestType, setRequestType] = useState('freeze_semester');
  const [reason, setReason] = useState('');
  const [toProgramId, setToProgramId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const data = query.data;
  const submit = async () => {
    try {
      await actions.statusRequest.mutateAsync({ requestType, reason });
      setReason('');
      toast.success('Request sent to Student Affairs');
    } catch (e) {
      toast.error(e.message);
    }
  };
  const submitTransfer = async () => {
    try {
      await actions.transfer.mutateAsync({ toProgramId: Number(toProgramId), reason: transferReason });
      setToProgramId('');
      setTransferReason('');
      toast.success('Programme transfer sent to the Registrar');
    } catch (e) {
      toast.error(e.message);
    }
  };
  if (query.isLoading) return <div className="p-8">Loading your student record…</div>;
  if (query.error)
    return (
      <div role="alert" className="rounded-xl border border-danger-200 bg-danger-50 p-5 text-danger-700">
        {query.error.message}
      </div>
    );
  const student = data.student;
  return (
    <div>
      <PageHeader
        title={`Welcome, ${student.fullName.split(' ')[0]}`}
        description={`${student.registrationNo} · ${student.programCode} ${student.programName} · ${student.batchCode ?? 'Batch assignment pending'}`}
      />
      {student.holds.length > 0 && (
        <div className="mt-5 rounded-xl border border-danger-200 bg-danger-50 p-4">
          <p className="font-semibold text-danger-800">Account hold active</p>
          {student.holds.map((hold, index) => (
            <p key={index} className="mt-1 text-sm text-danger-700">
              {hold.holdType}: {hold.reason} (blocks {hold.blocks.join(', ')})
            </p>
          ))}
        </div>
      )}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [BookOpen, 'CGPA', Number(data.kpis.cgpa).toFixed(2)],
          [ClipboardList, 'Credits earned', data.kpis.earnedCredits],
          [CalendarDays, 'Registered courses', data.kpis.registeredCourses],
          [FileText, 'Active holds', data.kpis.activeHolds],
        ].map(([Icon, label, value]) => (
          <article key={label} className="rounded-xl border border-ink-200 bg-white p-4">
            <Icon className="size-5 text-brand-600" />
            <p className="mt-3 text-sm text-ink-500">{label}</p>
            <p className="font-display text-[22px] font-semibold">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Academic intake</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-ink-500">Programme</dt>
              <dd className="font-semibold">
                {student.programCode} · {student.programName}
              </dd>
            </div>
            <div>
              <dt className="text-ink-500">Batch</dt>
              <dd className="font-semibold">{student.batchCode ?? 'Not assigned'}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Admission term</dt>
              <dd className="font-semibold">{data.term?.code ?? student.admissionTermCode}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Status</dt>
              <dd>
                <StatusBadge status={student.status} />
              </dd>
            </div>
          </dl>
          <h3 className="mt-5 font-semibold">Request a programme transfer</h3>
          <p className="mt-1 text-sm text-ink-500">
            The Registrar reviews requests. An approved transfer updates your Academic programme and matching intake batch.
          </p>
          <Select
            className="mt-3 w-full"
            value={toProgramId}
            onChange={(e) => setToProgramId(e.target.value)}
          >
            <option value="">Choose a programme…</option>
            {(programs.data ?? [])
              .filter((p) => p.id !== student.programId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
          </Select>
          <textarea
            className="mt-3 min-h-20 w-full rounded-md border border-ink-300 p-3 text-sm"
            value={transferReason}
            onChange={(e) => setTransferReason(e.target.value)}
            placeholder="Explain why you are requesting a transfer"
          />
          <div className="mt-3 flex justify-end">
            <Button
              disabled={!toProgramId || transferReason.trim().length < 10}
              loading={actions.transfer.isPending}
              onClick={submitTransfer}
            >
              Submit transfer request
            </Button>
          </div>
        </section>
        <section className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Request a status change</h2>
          <p className="mt-1 text-sm text-ink-500">
            Requests are reviewed by the Registrar before affecting your student record.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Select
              className="w-auto min-w-48"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value)}
            >
              <option value="freeze_semester">Freeze semester</option>
              <option value="withdraw">Withdraw</option>
              <option value="readmit">Readmission</option>
              <option value="rusticate">Rustication review</option>
            </Select>
          </div>
          <textarea
            className="mt-3 min-h-24 w-full rounded-md border border-ink-300 p-3 text-sm"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain your request"
          />
          <div className="mt-3 flex justify-end">
            <Button disabled={reason.trim().length < 5} loading={actions.statusRequest.isPending} onClick={submit}>
              <FileText className="size-4" />
              Submit request
            </Button>
          </div>
        </section>
      </div>
      <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold">Today’s classes</h2>
        <p className="mt-1 text-sm text-ink-500">{terms.data?.[0]?.code ?? 'Current term'}</p>
        {timetable.isLoading ? (
          <p className="mt-2 text-sm text-ink-500">Loading your schedule…</p>
        ) : (timetable.data ?? []).filter((slot) => Number(slot.dayOfWeek) === (new Date().getDay() || 7)).length ? (
          <div className="mt-3 space-y-2">
            {timetable.data
              .filter((slot) => Number(slot.dayOfWeek) === (new Date().getDay() || 7))
              .map((slot, index) => (
                <div
                  key={`${slot.classSectionId}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink-50 p-3"
                >
                  <span className="font-semibold">
                    {slot.courseCode} · {slot.courseTitle}
                  </span>
                  <span className="text-sm text-ink-600">
                    {slot.startTime}–{slot.endTime} · {slot.roomCode ?? 'Room TBA'}
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-ink-500">No registered classes are scheduled for today.</p>
        )}
      </section>
    </div>
  );
}
