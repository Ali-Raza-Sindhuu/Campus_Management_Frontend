import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { submitLeave } from '@/features/registration/api';
import { useStudentAttendance, useStudentAttendanceDetail, useStudentEnrollments, useStudentRegistrationMutation, useStudentTerms, useStudentTimetable } from '@/features/registration/queries';
import { EligibilityBadge, TermSelect, TypeBadge, defaultTerm } from '@/features/registration/components/RegistrationUi';
import { Button, EmptyState, PageHeader, StatusBadge } from '@/shared/ui';
import { Field, Input, Select, Textarea } from '@/shared/ui/Field';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const Panel = ({ title, description, children }) => (
  <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
    <h2 className="font-display text-lg font-semibold">{title}</h2>
    {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
    {children}
  </section>
);
const DAY = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEANING = { eligible: 'You may sit the final exam.', condonable: 'Below the line — the Registrar may condone once with a valid reason (e.g. medical certificate).', short: 'Short attendance: you may not sit the final exam in this course.', condoned: 'Condoned by the Registrar — you may sit the final exam.' };

/** S-02 My courses · S-03 Timetable · S-05 Attendance (docs/14; attendance rules docs/13 RG13–RG14). Registration is S-04. */
export default function StudentAcademicPages() {
  const path = useLocation().pathname;
  const page = path.endsWith('/timetable') ? 'timetable' : path.endsWith('/attendance') ? 'attendance' : 'courses';
  const terms = useStudentTerms();
  const [picked, setPicked] = useState('');
  const termId = picked || defaultTerm(terms.data ?? [], 'current');
  const courses = useStudentEnrollments(termId);
  const timetable = useStudentTimetable(termId);
  const attendance = useStudentAttendance(termId);
  const [detail, setDetail] = useState(null);
  const sessions = useStudentAttendanceDetail(detail?.classSectionId);
  const leaveMutation = useStudentRegistrationMutation(submitLeave);
  const [leave, setLeave] = useState({ classSectionId: '', fromDate: '', toDate: '', reason: '' });
  const enrolled = (courses.data ?? []).filter((row) => row.status === 'registered' || row.status === 'completed');
  const rules = attendance.data?.rules ?? { minPercent: 75 };
  const title = { courses: 'My courses', timetable: 'Timetable', attendance: 'Attendance' }[page];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={title} description={page === 'attendance' ? `At least ${rules.minPercent}% attendance is needed to sit each final exam.` : 'Your registered course sections for the selected term.'}
        actions={<TermSelect terms={terms.data ?? []} value={termId} onChange={setPicked} />} />
      {page === 'courses' && (
        <Panel title="Registered courses">
          {courses.isLoading ? <p className="mt-3 text-sm text-ink-500">Loading courses…</p> : courses.error ? <p role="alert" className="mt-3 text-danger-700">{courses.error.message}</p> : enrolled.length ? (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {enrolled.map((row) => (
                <article key={row.id} className="rounded-lg border border-ink-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-mono text-sm font-semibold">{row.courseCode} · Sec {row.sectionCode}</p><h3 className="mt-1 font-semibold">{row.courseTitle}</h3></div>
                    <TypeBadge type={row.enrollmentType} />
                  </div>
                  <p className="mt-2 text-sm text-ink-500">{row.credits} credits · {row.instructorName ?? 'Instructor TBA'}</p>
                  <button type="button" className="mt-3 text-sm font-semibold text-brand-700 hover:underline" onClick={() => setDetail(row)}>Attendance sessions</button>
                </article>
              ))}
            </div>
          ) : <EmptyState title="No courses registered" description="Register from Course registration when the window is open." />}
        </Panel>
      )}
      {page === 'timetable' && (
        <Panel title="Weekly timetable">
          {timetable.isLoading ? <p className="mt-3">Loading timetable…</p> : timetable.data?.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead><tr className="border-b border-ink-200 text-ink-500"><th className="py-2">Day</th><th>Time</th><th>Course</th><th>Section</th><th>Room</th></tr></thead>
                <tbody>
                  {timetable.data.map((slot, index) => (
                    <tr className="border-b border-ink-100" key={`${slot.classSectionId}-${slot.dayOfWeek}-${index}`}>
                      <td className="py-3">{DAY[slot.dayOfWeek]}</td><td className="tabular-nums">{String(slot.startTime).slice(0, 5)}–{String(slot.endTime).slice(0, 5)}</td>
                      <td>{slot.courseCode} · {slot.courseTitle}</td><td>{slot.sectionCode}</td><td>{slot.roomCode ?? 'TBA'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="Timetable not available" description="Your timetable appears once you are registered in timetabled sections." />}
        </Panel>
      )}
      {page === 'attendance' && (
        <>
          <Panel title="Attendance by course">
            {attendance.isLoading ? <p className="mt-3 text-sm text-ink-500">Loading…</p> : attendance.data?.rows?.length ? (
              <div className="mt-3 space-y-3">
                {attendance.data.rows.map((row) => (
                  <article key={row.classSectionId} className="rounded-lg border border-ink-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{row.courseCode} · {row.courseTitle}</p>
                        <p className="text-sm text-ink-500">{row.present} present · {row.late} late · {row.absent} absent · {row.leaveCount} leave · {row.sessionsHeld} sessions</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <strong className={cn('tabular-nums', row.eligibility === 'short' ? 'text-danger-700' : row.eligibility === 'condonable' ? 'text-warning-700' : 'text-success-700')}>{row.attendancePercent ?? '—'}%</strong>
                        <EligibilityBadge value={row.eligibility} />
                        <Button size="sm" variant="secondary" onClick={() => setDetail(row)}>Sessions</Button>
                      </div>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100"><div className={cn('h-full rounded-full', row.eligibility === 'short' ? 'bg-danger-700' : row.eligibility === 'condonable' ? 'bg-warning-700' : 'bg-success-700')} style={{ width: `${Math.min(100, Number(row.attendancePercent ?? 0))}%` }} /></div>
                    <p className="mt-2 text-[12.5px] text-ink-600">{MEANING[row.eligibility]}</p>
                  </article>
                ))}
              </div>
            ) : <EmptyState title="No attendance recorded" description="Attendance appears after your instructor submits a class session." />}
          </Panel>
          <Panel title="Apply for attendance leave" description="Approved leave is not counted against your attendance.">
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
              event.preventDefault();
              leaveMutation.mutate({ ...leave, classSectionId: Number(leave.classSectionId) }, { onSuccess: () => { toast.success('Leave request submitted'); setLeave({ classSectionId: '', fromDate: '', toDate: '', reason: '' }); }, onError: (error) => toast.error(error.message) });
            }}>
              <Field label="Course" required>{(field) => <Select id={field.id} value={leave.classSectionId} onChange={(event) => setLeave({ ...leave, classSectionId: event.target.value })}><option value="">Choose a registered course</option>{(attendance.data?.rows ?? []).map((row) => <option key={row.classSectionId} value={row.classSectionId}>{row.courseCode} · {row.sectionCode}</option>)}</Select>}</Field>
              <Field label="From" required>{(field) => <Input id={field.id} type="date" required value={leave.fromDate} onChange={(event) => setLeave({ ...leave, fromDate: event.target.value })} />}</Field>
              <Field label="To" required>{(field) => <Input id={field.id} type="date" required value={leave.toDate} onChange={(event) => setLeave({ ...leave, toDate: event.target.value })} />}</Field>
              <Field label="Reason" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={leave.reason} onChange={(event) => setLeave({ ...leave, reason: event.target.value })} />}</Field>
              <div className="sm:col-span-2"><Button type="submit" disabled={!leave.classSectionId || !leave.fromDate || !leave.toDate || leave.reason.trim().length < 5} loading={leaveMutation.isPending}><Plus className="size-4" />Submit leave request</Button></div>
            </form>
          </Panel>
        </>
      )}
      {detail && (
        <Panel title={`Attendance sessions · ${detail.courseCode}`}>
          <div className="flex justify-end"><Button size="sm" variant="secondary" onClick={() => setDetail(null)}>Close</Button></div>
          {sessions.isLoading ? <p>Loading sessions…</p> : sessions.data?.length ? (
            <div className="mt-2 space-y-1">
              {sessions.data.map((session) => (
                <div key={session.id} className="flex justify-between border-b border-ink-100 py-2 text-sm">
                  <span>{formatDate(session.sessionDate)} · {session.topic ?? 'Class session'}</span>
                  <StatusBadge status={session.attendanceStatus === 'present' ? 'active' : session.attendanceStatus === 'absent' ? 'rejected' : 'pending'} label={session.attendanceStatus ?? session.status} />
                </div>
              ))}
            </div>
          ) : <p className="mt-2 text-sm text-ink-500">No submitted attendance sessions yet.</p>}
        </Panel>
      )}
    </div>
  );
}
