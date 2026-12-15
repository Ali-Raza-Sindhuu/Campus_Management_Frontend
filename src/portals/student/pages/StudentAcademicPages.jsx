import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarDays, Check, Clock3, Plus, BookOpen } from 'lucide-react';
import {
  useRegistrationActions,
  useStudentAddDropRequests,
  useStudentAttendance,
  useStudentAttendanceDetail,
  useStudentEnrollments,
  useStudentOfferings,
  useStudentTerms,
  useStudentTimetable,
} from '@/features/registration/queries';
import { Button, EmptyState, PageHeader, StatusBadge } from '@/shared/ui';
import { Field, Input, Select, Textarea } from '@/shared/ui/Field';

const Panel = ({ title, children }) => (
  <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
    <h2 className="font-display text-lg font-semibold">{title}</h2>
    {children}
  </section>
);
function TermPicker({ termId, onChange, terms }) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink-600">
      Term
      <Select
        className="w-auto min-w-48"
        value={termId}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Choose term</option>
        {(terms ?? []).map((t) => (
          <option key={t.id} value={t.id}>
            {t.code} · {t.name}
          </option>
        ))}
      </Select>
    </label>
  );
}
export default function StudentAcademicPages() {
  const path = useLocation().pathname;
  const page = path.endsWith('/registration')
    ? 'registration'
    : path.endsWith('/timetable')
      ? 'timetable'
      : path.endsWith('/attendance')
        ? 'attendance'
        : 'courses';
  const termsQuery = useStudentTerms();
  const terms = termsQuery.data ?? [];
  const [termId, setTermId] = useState('');
  const selectedTerm = termId || String(terms[0]?.id ?? '');
  const actions = useRegistrationActions();
  const courses = useStudentEnrollments(selectedTerm);
  const offerings = useStudentOfferings(selectedTerm);
  const timetable = useStudentTimetable(selectedTerm);
  const attendance = useStudentAttendance(selectedTerm);
  const [cart, setCart] = useState([]);
  const [leave, setLeave] = useState({ classSectionId: '', fromDate: '', toDate: '', reason: '' });
  const [detail, setDetail] = useState(null);
  const enrolled = courses.data ?? [];
  const available = offerings.data?.offerings ?? [];
  const attendanceDetail = useStudentAttendanceDetail(detail);
  const requests = useStudentAddDropRequests();
  const clashes = useMemo(() => {
    const slots = [];
    for (const item of available.filter((s) => cart.includes(String(s.classSectionId))))
      for (const slot of (item.schedule ?? '').split(',').filter(Boolean)) {
        const match = slot.match(/^(\d+):(\d{2}:\d{2})-(\d{2}:\d{2})$/);
        if (!match) continue;
        const candidate = { day: Number(match[1]), start: match[2], end: match[3] };
        if (slots.some((x) => x.day === candidate.day && x.start < candidate.end && x.end > candidate.start)) return true;
        slots.push(candidate);
      }
    return false;
  }, [available, cart]);
  const run = async (mutation, success) => {
    try {
      await mutation;
      toast.success(success);
    } catch (e) {
      toast.error(e.message);
    }
  };
  const title = { courses: 'My courses', timetable: 'Timetable', registration: 'Course registration', attendance: 'Attendance' }[
    page
  ];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={title}
        description="Academic services connected to your student record and current course sections."
        actions={<TermPicker termId={selectedTerm} onChange={setTermId} terms={terms} />}
      />
      {page === 'courses' && (
        <Panel title="Enrolled courses">
          {courses.isLoading ? (
            <p className="text-sm text-ink-500">Loading courses…</p>
          ) : courses.error ? (
            <p role="alert" className="text-danger-700">
              {courses.error.message}
            </p>
          ) : enrolled.length ? (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {enrolled.map((row) => (
                <article key={row.enrollmentId} className="rounded-lg border border-ink-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm font-semibold">
                        {row.courseCode} · {row.sectionCode}
                      </p>
                      <h3 className="mt-1 font-semibold">{row.courseTitle}</h3>
                    </div>
                    <StatusBadge status={row.enrollmentStatus} />
                  </div>
                  <p className="mt-2 text-sm text-ink-500">
                    {row.creditHours} credits · {row.departmentName}
                  </p>
                  <button
                    className="mt-3 text-sm font-semibold text-brand-700 hover:underline"
                    onClick={() => setDetail(row.classSectionId)}
                  >
                    View attendance sessions
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No courses registered" description="Your enrolled sections for this term will appear here." />
          )}
        </Panel>
      )}
      {page === 'registration' && (
        <>
          <Panel title="Registration window">
            {offerings.data?.window ? (
              <p className="text-sm">
                Window {offerings.data.window.status} · closes {new Date(offerings.data.window.closesAt).toLocaleString()}
              </p>
            ) : (
              <p className="text-sm text-ink-500">There is no active regular registration window for this term.</p>
            )}
            {(offerings.data?.holds ?? []).map((h) => (
              <p key={h.id} className="mt-2 text-sm text-danger-700">
                Registration hold: {h.holdType} · {h.reason}
              </p>
            ))}
          </Panel>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <Panel title="Offered courses">
              {offerings.isLoading ? (
                <p>Loading offerings…</p>
              ) : available.length ? (
                <div className="space-y-3">
                  {available.map((section) => (
                    <label
                      key={section.classSectionId}
                      className="flex cursor-pointer gap-3 rounded-lg border border-ink-200 p-3"
                    >
                      <input
                        type="checkbox"
                        disabled={!offerings.data?.registrationOpen || section.seatsLeft < 1}
                        checked={cart.includes(String(section.classSectionId))}
                        onChange={(e) =>
                          setCart(
                            e.target.checked
                              ? [...cart, String(section.classSectionId)]
                              : cart.filter((id) => id !== String(section.classSectionId)),
                          )
                        }
                      />
                      <span className="min-w-0">
                        <strong>
                          {section.courseCode} · {section.sectionCode}
                        </strong>
                        <span className="block text-sm">
                          {section.courseTitle} · {section.creditHours} credits
                        </span>
                        <span className="block text-xs text-ink-500">
                          {section.schedule || 'Schedule pending'} · {section.seatsLeft} seats left
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No sections available"
                  description="Ask your department if offerings should be published for this term."
                />
              )}
            </Panel>
            <Panel title="My cart">
              <p className="text-sm text-ink-500">{cart.length} section(s) selected</p>
              {clashes && (
                <p className="mt-2 text-sm text-danger-700">Schedule conflict detected. Review the selected meeting times.</p>
              )}
              <Button
                className="mt-4 w-full"
                disabled={!cart.length || clashes || !offerings.data?.registrationOpen}
                loading={actions.register.isPending}
                onClick={() =>
                  run(
                    actions.register.mutateAsync({ termId: Number(selectedTerm), sectionIds: cart.map(Number) }),
                    'Registration saved',
                  )
                }
              >
                Submit registration
              </Button>
              <h3 className="mt-5 font-semibold">Current registration</h3>
              {enrolled.map((row) => (
                <div key={row.enrollmentId} className="mt-2 flex items-center justify-between gap-2 text-sm">
                  <span>
                    {row.courseCode} · {row.sectionCode}
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusBadge status={row.enrollmentStatus} />
                    {row.enrollmentStatus === 'registered' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          run(
                            actions.addDrop.mutateAsync({
                              termId: Number(selectedTerm),
                              action: 'drop',
                              classSectionId: Number(row.classSectionId),
                              reason: 'Student requested to drop this course',
                            }),
                            'Drop request submitted',
                          )
                        }
                      >
                        Request drop
                      </Button>
                    )}
                  </span>
                </div>
              ))}
              <h3 className="mt-5 font-semibold">My add/drop requests</h3>
              {(requests.data ?? []).map((r) => (
                <p key={r.id} className="mt-2 text-sm">
                  {r.action} · Section {r.classSectionId} · <StatusBadge status={r.status} />
                </p>
              ))}
            </Panel>
          </div>
        </>
      )}
      {page === 'timetable' && (
        <Panel title="Weekly timetable">
          {timetable.isLoading ? (
            <p>Loading timetable…</p>
          ) : timetable.data?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-200 text-ink-500">
                    <th className="py-2">Day</th>
                    <th>Time</th>
                    <th>Course</th>
                    <th>Section</th>
                    <th>Room</th>
                  </tr>
                </thead>
                <tbody>
                  {timetable.data.map((slot, i) => (
                    <tr className="border-b border-ink-100" key={`${slot.classSectionId}-${slot.dayOfWeek}-${i}`}>
                      <td className="py-3">
                        {['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][slot.dayOfWeek]}
                      </td>
                      <td>
                        {slot.startTime}–{slot.endTime}
                      </td>
                      <td>
                        {slot.courseCode} · {slot.courseTitle}
                      </td>
                      <td>{slot.sectionCode}</td>
                      <td>{slot.roomCode ?? 'TBA'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="Timetable not available"
              description="Register for courses and ask Academic to publish the term timetable."
            />
          )}
        </Panel>
      )}
      {page === 'attendance' && (
        <>
          <Panel title="Attendance summary">
            {attendance.data?.length ? (
              <div className="space-y-3">
                {attendance.data.map((row) => (
                  <article
                    key={row.classSectionId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink-200 p-4"
                  >
                    <div>
                      <p className="font-semibold">
                        {row.courseCode} · {row.courseTitle}
                      </p>
                      <p className="text-sm text-ink-500">
                        {row.present ?? 0} present · {row.absent ?? 0} absent · {row.leaveCount ?? 0} leave ·{' '}
                        {row.sessionsHeld ?? 0} sessions
                      </p>
                    </div>
                    <strong className={Number(row.attendancePercent) < 75 ? 'text-danger-700' : 'text-success-700'}>
                      {row.attendancePercent ?? '—'}%
                    </strong>
                    <Button size="sm" variant="secondary" onClick={() => setDetail(row.classSectionId)}>
                      Sessions
                    </Button>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No attendance recorded"
                description="Attendance appears after your instructor submits a class session."
              />
            )}
          </Panel>
          <Panel title="Apply for attendance leave">
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  actions.leave.mutateAsync({ ...leave, classSectionId: Number(leave.classSectionId) }),
                  'Leave request submitted',
                );
              }}
            >
              <Field label="Course section" required>
                {(f) => (
                  <Select
                    id={f.id}
                    value={leave.classSectionId}
                    onChange={(e) => setLeave({ ...leave, classSectionId: e.target.value })}
                  >
                    <option value="">Choose enrolled course</option>
                    {enrolled.map((row) => (
                      <option key={row.classSectionId} value={row.classSectionId}>
                        {row.courseCode} · {row.sectionCode}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="From" required>
                {(f) => (
                  <Input
                    id={f.id}
                    type="date"
                    required
                    value={leave.fromDate}
                    onChange={(e) => setLeave({ ...leave, fromDate: e.target.value })}
                  />
                )}
              </Field>
              <Field label="To" required>
                {(f) => (
                  <Input
                    id={f.id}
                    type="date"
                    required
                    value={leave.toDate}
                    onChange={(e) => setLeave({ ...leave, toDate: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Reason" required className="sm:col-span-2">
                {(f) => (
                  <Textarea
                    id={f.id}
                    rows={3}
                    value={leave.reason}
                    onChange={(e) => setLeave({ ...leave, reason: e.target.value })}
                  />
                )}
              </Field>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={!leave.classSectionId || !leave.fromDate || !leave.toDate || leave.reason.trim().length < 5}
                  loading={actions.leave.isPending}
                >
                  <Plus className="size-4" />
                  Submit leave request
                </Button>
              </div>
            </form>
          </Panel>
        </>
      )}
      {detail && (
        <Panel title="Attendance sessions">
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" onClick={() => setDetail(null)}>
              Close
            </Button>
          </div>
          {attendanceDetail.isLoading ? (
            <p>Loading sessions…</p>
          ) : attendanceDetail.data?.length ? (
            <div className="mt-2 space-y-2">
              {attendanceDetail.data.map((session) => (
                <div key={session.id} className="flex justify-between border-b border-ink-100 py-2 text-sm">
                  <span>
                    {session.sessionDate} · {session.topic ?? 'Class session'}
                  </span>
                  <StatusBadge status={session.attendanceStatus ?? session.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-ink-500">No submitted attendance sessions yet.</p>
          )}
        </Panel>
      )}
    </div>
  );
}
