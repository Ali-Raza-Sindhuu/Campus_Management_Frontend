import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAssessmentScheme,
  useComponentMarks,
  useDegreeAudits,
  useEligibleGraduates,
  useExamActions,
  useExamAllocations,
  useExamRooms,
  useExamSections,
  useExamSeats,
  useExamSessions,
  useExamStudents,
  useExamTerms,
  useExamUsers,
  useGradeChanges,
  useSectionResults,
  useTranscripts,
  useConvocations,
} from '@/features/exams/queries';
import { Button, DateTimePicker, EmptyState, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable } from '@/shared/ui/DataTable';
import { Field, Input, Select, Textarea } from '@/shared/ui/Field';
import { formatDateTime, formatDate } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const panel = 'mt-5 rounded-xl border border-ink-200 bg-white p-5';
const Section = ({ title, children, anchorRef }) => (
  <section ref={anchorRef} className={panel}>
    <h2 className="font-display text-lg font-semibold">{title}</h2>
    {children}
  </section>
);
const termList = (items) =>
  (items ?? []).map((term) => (
    <option key={term.id} value={term.id}>
      {term.code} · {term.name}
    </option>
  ));
export default function ExamAdminPage() {
  useDocumentTitle('Examinations — Admin');
  const path = useLocation().pathname;
  const mode = path.endsWith('/schedule')
    ? 'schedule'
    : path.endsWith('/seating')
      ? 'seating'
      : path.endsWith('/results')
        ? 'results'
        : path.endsWith('/grade-changes')
          ? 'grade-changes'
          : path.endsWith('/transcripts')
            ? 'transcripts'
            : path.endsWith('/degree-audit')
              ? 'audit'
              : 'convocation';
  const titles = {
    schedule: 'Exam schedule',
    seating: 'Seating & invigilation',
    results: 'Result approval',
    'grade-changes': 'Grade changes',
    transcripts: 'Transcripts',
    audit: 'Degree audit',
    convocation: 'Convocation',
  };
  const termsQuery = useExamTerms();
  const terms = termsQuery.data ?? [];
  const [termId, setTermId] = useState('');
  const [search, setSearch] = useState('');
  const activeTerm = termId || String(terms[0]?.id ?? '');
  const sessions = useExamSessions(activeTerm);
  const results = useSectionResults(activeTerm);
  const actions = useExamActions();
  const sections = useExamSections(activeTerm);
  const rooms = useExamRooms();
  const users = useExamUsers();
  const studentLookup = useExamStudents(search);
  const [examForm, setExamForm] = useState({ classSectionId: '', examType: 'midterm', startsAt: '', durationMin: 120 });
  const [sessionId, setSessionId] = useState('');
  const allocations = useExamAllocations(sessionId);
  const seatPlan = useExamSeats(sessionId);
  const [roomId, setRoomId] = useState('');
  const [invigilatorId, setInvigilatorId] = useState('');
  const [allocationIds, setAllocationIds] = useState([]);
  const [sectionId, setSectionId] = useState('');
  const [gradebookLabel, setGradebookLabel] = useState('');
  const gradebookRef = useRef(null);
  // Name the gradebook by its course and scroll to it, so "Open" visibly does something.
  const openGradebook = (row) => {
    setSectionId(String(row.classSectionId));
    setGradebookLabel(`${row.courseCode} · ${row.sectionCode} — ${row.courseTitle}`);
    requestAnimationFrame(() => gradebookRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const scheme = useAssessmentScheme(sectionId);
  const [components, setComponents] = useState([]);
  const [componentId, setComponentId] = useState('');
  const marks = useComponentMarks(componentId);
  const [markRows, setMarkRows] = useState(null);
  const gradeChanges = useGradeChanges();
  const transcripts = useTranscripts(search);
  const [studentId, setStudentId] = useState('');
  const audits = useDegreeAudits();
  const [convocationForm, setConvocationForm] = useState({ title: '', heldOn: '', venueRoomId: '', status: 'planned' });
  const convocations = useConvocations();
  const graduates = useEligibleGraduates();
  const [convocationId, setConvocationId] = useState('');
  const [degreeNo, setDegreeNo] = useState('');
  const [studentForAudit, setStudentForAudit] = useState('');
  const run = async (promise, message) => {
    try {
      await promise;
      toast.success(message);
    } catch (error) {
      toast.error(error.message);
    }
  };
  useEffect(() => {
    if (scheme.data?.components)
      setComponents(
        scheme.data.components.map(({ name, componentType, totalMarks, weightPercent, cloId, dueOn, isPublished }) => ({
          name,
          componentType,
          totalMarks,
          weightPercent,
          cloId: cloId ?? null,
          dueOn: dueOn ?? null,
          isPublished: isPublished ?? false,
        })),
      );
  }, [scheme.data]);
  const table = (caption, columns, rows, query) => (
    <div className={panel}>
      <DataTable
        caption={caption}
        columns={columns}
        rows={rows ?? []}
        loading={query?.isLoading}
        error={query?.error}
        onRetry={query?.refetch}
      />
    </div>
  );
  const termSelector = (
    <label className="flex items-center gap-2 text-sm text-ink-600">
      Term
      <Select
        className="w-auto min-w-48"
        value={activeTerm}
        onChange={(e) => setTermId(e.target.value)}
      >
        {termList(terms)}
      </Select>
    </label>
  );
  const sectionOptions = (sections.data ?? []).map((section) => (
    <option key={section.id} value={section.id}>
      {section.courseCode} · {section.code}
    </option>
  ));
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={titles[mode]}
        description="Examinations, grade entry, approvals and student completion records linked to Academic sections."
        actions={['schedule', 'seating', 'results'].includes(mode) ? termSelector : null}
      />
      {mode === 'schedule' && (
        <>
          <form
            className={`${panel} grid gap-3 md:grid-cols-6`}
            onSubmit={(e) => {
              e.preventDefault();
              run(
                actions.session.mutateAsync({
                  ...examForm,
                  termId: Number(activeTerm),
                  classSectionId: Number(examForm.classSectionId),
                  durationMin: Number(examForm.durationMin),
                  startsAt: new Date(examForm.startsAt).toISOString(),
                }),
                'Exam scheduled',
              );
            }}
          >
            <Field label="Class section" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={examForm.classSectionId}
                  onChange={(e) => setExamForm({ ...examForm, classSectionId: e.target.value })}
                >
                  <option value="">Choose section</option>
                  {sectionOptions}
                </Select>
              )}
            </Field>
            <Field label="Exam type" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={examForm.examType}
                  onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
                >
                  <option value="midterm">Midterm</option>
                  <option value="final">Final</option>
                  <option value="supplementary">Supplementary</option>
                </Select>
              )}
            </Field>
            <Field label="Starts" required className="md:col-span-2">
              {(f) => (
                <DateTimePicker
                  id={f.id}
                  required
                  value={examForm.startsAt}
                  onChange={(e) => setExamForm({ ...examForm, startsAt: e.target.value })}
                />
              )}
            </Field>
            <Field label="Duration (minutes)" required>
              {(f) => (
                <Input
                  id={f.id}
                  type="number"
                  min="15"
                  max="600"
                  value={examForm.durationMin}
                  onChange={(e) => setExamForm({ ...examForm, durationMin: e.target.value })}
                />
              )}
            </Field>
            <div className="flex items-end">
              <Button
                type="submit"
                disabled={!activeTerm || !examForm.classSectionId || !examForm.startsAt}
                loading={actions.session.isPending}
              >
                Schedule exam
              </Button>
            </div>
          </form>
          {table(
            'Exam sessions',
            [
              { key: 'startsAt', header: 'Starts', cell: (r) => formatDateTime(r.startsAt) },
              { key: 'examType', header: 'Type' },
              { key: 'courseCode', header: 'Course' },
              { key: 'sectionCode', header: 'Section' },
              { key: 'durationMin', header: 'Duration', cell: (r) => `${r.durationMin} min` },
              {
                key: 'status',
                header: 'Status',
                cell: (r) => (
                  <div className="flex items-center gap-2">
                    <StatusBadge status={r.status} />
                    {r.status === 'scheduled' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          run(actions.sessionStatus.mutateAsync({ id: r.id, status: 'published' }), 'Exam published')
                        }
                      >
                        Publish
                      </Button>
                    )}
                  </div>
                ),
              },
            ],
            sessions.data,
            sessions,
          )}
        </>
      )}
      {mode === 'seating' && (
        <>
          <Section title="Choose exam session">
            <Field label="Session" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={sessionId}
                  onChange={(e) => {
                    setSessionId(e.target.value);
                    setAllocationIds([]);
                  }}
                >
                  <option value="">Choose an exam</option>
                  {(sessions.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.courseCode} · {s.sectionCode} · {formatDateTime(s.startsAt)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </Section>
          {sessionId && (
            <>
              <Section title="Room allocations">
                <form
                  className="grid gap-3 md:grid-cols-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      actions.allocation.mutateAsync({ id: Number(sessionId), body: { roomId: Number(roomId) } }),
                      'Room allocated',
                    );
                  }}
                >
                  <Field label="Exam room" required>
                    {(f) => (
                      <Select id={f.id} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                        <option value="">Choose room</option>
                        {(rooms.data ?? []).map((room) => (
                          <option key={room.id} value={room.id}>
                            {room.code} · {room.name} · capacity {room.examCapacity}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <div className="flex items-end">
                    <Button type="submit" disabled={!roomId} loading={actions.allocation.isPending}>
                      Allocate room
                    </Button>
                  </div>
                </form>
                {(allocations.data ?? []).map((row) => (
                  <div key={row.id} className="mt-3 flex items-center gap-3 rounded-lg border border-ink-200 p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={allocationIds.includes(String(row.id))}
                      onChange={(e) =>
                        setAllocationIds(
                          e.target.checked
                            ? [...allocationIds, String(row.id)]
                            : allocationIds.filter((id) => id !== String(row.id)),
                        )
                      }
                    />
                    <span>
                      {row.roomCode} · {row.assignedSeats}/{row.seatsAllocated} assigned seats (room limit {row.examCapacity})
                    </span>
                  </div>
                ))}
                <Button
                  className="mt-4"
                  disabled={!allocationIds.length}
                  loading={actions.seats.isPending}
                  onClick={() =>
                    run(
                      actions.seats.mutateAsync({ id: Number(sessionId), body: { allocationIds: allocationIds.map(Number) } }),
                      'Seating generated',
                    )
                  }
                >
                  Generate seating
                </Button>
              </Section>
              <Section title="Invigilation">
                <form
                  className="flex flex-wrap items-end gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      actions.invigilator.mutateAsync({
                        allocationId: Number(allocationIds[0] ?? allocations.data?.[0]?.id),
                        userId: Number(invigilatorId),
                        role: 'invigilator',
                      }),
                      'Invigilator assigned',
                    );
                  }}
                >
                  <Field label="Invigilator" required>
                    {(f) => (
                      <Select id={f.id} value={invigilatorId} onChange={(e) => setInvigilatorId(e.target.value)}>
                        <option value="">Choose staff member</option>
                        {(users.data ?? []).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} · {u.email}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Button type="submit" disabled={!invigilatorId || (!allocationIds.length && !allocations.data?.length)}>
                    Assign invigilator
                  </Button>
                </form>
              </Section>
              {table(
                'Seating plan',
                [
                  { key: 'roomCode', header: 'Room' },
                  { key: 'seatNo', header: 'Seat' },
                  { key: 'registrationNo', header: 'Registration' },
                  { key: 'fullName', header: 'Student' },
                ],
                seatPlan.data,
                seatPlan,
              )}
            </>
          )}
        </>
      )}
      {mode === 'results' && (
        <>
          {table(
            'Section results',
            [
              { key: 'courseCode', header: 'Course' },
              { key: 'courseTitle', header: 'Title' },
              { key: 'sectionCode', header: 'Section' },
              { key: 'enrollmentCount', header: 'Students' },
              { key: 'publishedCount', header: 'Published grades' },
              {
                key: 'status',
                header: 'Workflow',
                cell: (r) => (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={r.status ?? 'draft'} />
                    {(!r.status || r.status === 'draft') && (
                      <Button size="sm" onClick={() => run(actions.submit.mutateAsync(r.classSectionId), 'Results submitted')}>
                        Submit
                      </Button>
                    )}
                    {r.status === 'submitted' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          run(
                            actions.resultStatus.mutateAsync({ sectionId: r.classSectionId, action: 'approve' }),
                            'HOD approval recorded',
                          )
                        }
                      >
                        HOD approve
                      </Button>
                    )}
                    {r.status === 'hod_approved' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          run(
                            actions.resultStatus.mutateAsync({ sectionId: r.classSectionId, action: 'controller-approve' }),
                            'Controller approval recorded',
                          )
                        }
                      >
                        Controller approve
                      </Button>
                    )}
                    {r.status === 'controller_approved' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          run(
                            actions.resultStatus.mutateAsync({ sectionId: r.classSectionId, action: 'publish' }),
                            'Results published',
                          )
                        }
                      >
                        Publish
                      </Button>
                    )}
                  </div>
                ),
              },
              {
                key: 'manage',
                header: 'Gradebook',
                cell: (r) => (
                  <Button size="sm" variant="secondary" onClick={() => openGradebook(r)}>
                    Open
                  </Button>
                ),
              },
            ],
            results.data,
            results,
          )}
        </>
      )}
      {mode === 'results' && sectionId && (
        <Section title={`Gradebook — ${gradebookLabel || `section ${sectionId}`}`} anchorRef={gradebookRef}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge status={scheme.data?.status ?? 'draft'} />
            <Button size="sm" variant="secondary" onClick={() => setSectionId('')}>
              Close
            </Button>
          </div>
          {scheme.data?.status !== 'locked' && (
            <>
              <div className="mt-4 space-y-3">
                {components.length > 0 && (
                  <div className="hidden gap-2 px-3 text-xs font-semibold uppercase tracking-wide text-ink-500 md:grid md:grid-cols-5">
                    <span>Component</span>
                    <span>Type</span>
                    <span>Total marks</span>
                    <span>Weight %</span>
                    <span className="text-right">Actions</span>
                  </div>
                )}
                {components.map((item, index) => (
                  <div key={index} className="grid gap-2 rounded-lg border border-ink-200 p-3 md:grid-cols-5">
                    <Input
                      aria-label="Component name"
                      placeholder="Component name"
                      value={item.name}
                      onChange={(e) =>
                        setComponents(components.map((c, i) => (i === index ? { ...c, name: e.target.value } : c)))
                      }
                    />
                    <Select
                      aria-label="Type"
                      value={item.componentType}
                      onChange={(e) =>
                        setComponents(components.map((c, i) => (i === index ? { ...c, componentType: e.target.value } : c)))
                      }
                    >
                      <option value="quiz">Quiz</option>
                      <option value="assignment">Assignment</option>
                      <option value="midterm">Midterm</option>
                      <option value="final">Final</option>
                      <option value="project">Project</option>
                      <option value="lab">Lab</option>
                      <option value="presentation">Presentation</option>
                    </Select>
                    <Input
                      aria-label="Total marks"
                      type="number"
                      min="1"
                      value={item.totalMarks}
                      onChange={(e) =>
                        setComponents(components.map((c, i) => (i === index ? { ...c, totalMarks: Number(e.target.value) } : c)))
                      }
                    />
                    <Input
                      aria-label="Weight percent"
                      type="number"
                      min="0"
                      max="100"
                      value={item.weightPercent}
                      onChange={(e) =>
                        setComponents(
                          components.map((c, i) => (i === index ? { ...c, weightPercent: Number(e.target.value) } : c)),
                        )
                      }
                    />
                    <Button variant="secondary" onClick={() => setComponents(components.filter((_, i) => i !== index))}>
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() =>
                    setComponents([
                      ...components,
                      { name: '', componentType: 'quiz', totalMarks: 10, weightPercent: 0, isPublished: false },
                    ])
                  }
                >
                  Add component
                </Button>
                <Button
                  loading={actions.scheme.isPending}
                  onClick={() =>
                    run(
                      actions.scheme.mutateAsync({
                        sectionId: Number(sectionId),
                        body: { version: scheme.data?.version, components },
                      }),
                      'Assessment scheme saved',
                    )
                  }
                >
                  Save scheme
                </Button>
                {scheme.data && (
                  <Button
                    variant="secondary"
                    loading={actions.lockScheme.isPending}
                    onClick={() => run(actions.lockScheme.mutateAsync(Number(sectionId)), 'Assessment scheme locked')}
                  >
                    Lock · total {components.reduce((n, c) => n + Number(c.weightPercent || 0), 0)}%
                  </Button>
                )}
              </div>
            </>
          )}
          {scheme.data?.components?.length > 0 && (
            <div className="mt-5">
              <label className="text-sm font-medium">
                Component marks
                <Select
                  className="ml-2 w-auto min-w-48"
                  value={componentId}
                  onChange={(e) => {
                    setComponentId(e.target.value);
                    setMarkRows(null);
                  }}
                >
                  <option value="">Choose component</option>
                  {scheme.data.components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.weightPercent}%
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          )}
          {componentId && (
            <>
              <div className="mt-3 space-y-2">
                {(markRows ?? marks.data?.marks ?? []).map((row) => (
                  <div
                    key={row.studentEnrollmentId}
                    className="grid items-center gap-2 border-b border-ink-100 py-2 text-sm sm:grid-cols-[1fr_140px_100px]"
                  >
                    <span>
                      {row.registrationNo} · {row.fullName}
                    </span>
                    <Input
                      aria-label={`Marks for ${row.registrationNo}`}
                      type="number"
                      min="0"
                      max={marks.data?.totalMarks}
                      value={row.isAbsent ? '' : (row.obtainedMarks ?? '')}
                      disabled={marks.data?.isPublished}
                      onChange={(e) =>
                        setMarkRows(
                          (markRows ?? marks.data.marks).map((m) =>
                            m.studentEnrollmentId === row.studentEnrollmentId
                              ? { ...m, obtainedMarks: e.target.value === '' ? null : Number(e.target.value), isAbsent: false }
                              : m,
                          ),
                        )
                      }
                    />
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(row.isAbsent)}
                        disabled={marks.data?.isPublished}
                        onChange={(e) =>
                          setMarkRows(
                            (markRows ?? marks.data.marks).map((m) =>
                              m.studentEnrollmentId === row.studentEnrollmentId ? { ...m, isAbsent: e.target.checked } : m,
                            ),
                          )
                        }
                      />
                      Absent
                    </label>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="secondary"
                  disabled={marks.data?.isPublished}
                  onClick={() =>
                    run(
                      actions.marks.mutateAsync({
                        id: Number(componentId),
                        marks: (markRows ?? marks.data?.marks ?? []).map((m) => ({
                          studentEnrollmentId: m.studentEnrollmentId,
                          obtainedMarks: m.obtainedMarks === null ? null : Number(m.obtainedMarks),
                          isAbsent: Boolean(m.isAbsent),
                          remarks: m.remarks ?? null,
                        })),
                      }),
                      'Marks saved',
                    )
                  }
                >
                  Save marks
                </Button>
                {!marks.data?.isPublished && (
                  <Button onClick={() => run(actions.publishComponent.mutateAsync(Number(componentId)), 'Marks published')}>
                    Publish component
                  </Button>
                )}
              </div>
            </>
          )}
        </Section>
      )}
      {mode === 'grade-changes' &&
        table(
          'Grade change requests',
          [
            { key: 'registrationNo', header: 'Registration' },
            { key: 'fullName', header: 'Student' },
            { key: 'courseCode', header: 'Course' },
            { key: 'oldGrade', header: 'Current grade' },
            { key: 'newGrade', header: 'Requested grade' },
            { key: 'reason', header: 'Reason' },
            {
              key: 'status',
              header: 'Status',
              cell: (r) => (
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        onClick={() =>
                          run(
                            actions.gradeReview.mutateAsync({ id: r.id, body: { decision: 'approve', version: r.version } }),
                            'Grade change approved by HOD',
                          )
                        }
                      >
                        HOD approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          run(
                            actions.gradeReview.mutateAsync({ id: r.id, body: { decision: 'reject', version: r.version } }),
                            'Grade change rejected',
                          )
                        }
                      >
                        Reject
                      </Button>
                    </>
                  )}
                  {r.status === 'hod_approved' && (
                    <Button
                      size="sm"
                      onClick={() =>
                        run(
                          actions.controllerGradeReview.mutateAsync({ id: r.id, body: { version: r.version } }),
                          'Grade change applied',
                        )
                      }
                    >
                      Controller approve
                    </Button>
                  )}
                </div>
              ),
            },
          ],
          gradeChanges.data,
          gradeChanges,
        )}
      {mode === 'transcripts' && (
        <>
          <Section title="Search student and issue transcript">
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  actions.transcript.mutateAsync({ studentId: Number(studentId), transcriptType: 'provisional' }),
                  'Transcript issued',
                );
              }}
            >
              <Field label="Student" required>
                {(f) => (
                  <Select id={f.id} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                    <option value="">Choose student</option>
                    {(studentLookup.data ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.registrationNo} · {s.fullName}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Button type="submit" disabled={!studentId} loading={actions.transcript.isPending}>
                Issue provisional record
              </Button>
            </form>
            <Input
              className="mt-4 max-w-sm"
              aria-label="Search transcripts and students"
              placeholder="Search by registration or name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Section>
          {table(
            'Issued transcripts',
            [
              { key: 'transcriptNo', header: 'Transcript no.' },
              { key: 'registrationNo', header: 'Registration' },
              { key: 'fullName', header: 'Student' },
              { key: 'transcriptType', header: 'Type' },
              { key: 'issuedOn', header: 'Issued', cell: (r) => formatDate(r.issuedOn) },
            ],
            transcripts.data,
            transcripts,
          )}
        </>
      )}
      {mode === 'audit' && (
        <>
          <Section title="Run degree audit">
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(actions.audit.mutateAsync({ studentId: Number(studentForAudit) }), 'Degree audit completed');
              }}
            >
              <Field label="Student" required>
                {(f) => (
                  <Select id={f.id} value={studentForAudit} onChange={(e) => setStudentForAudit(e.target.value)}>
                    <option value="">Choose student</option>
                    {(studentLookup.data ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.registrationNo} · {s.fullName}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Button type="submit" disabled={!studentForAudit} loading={actions.audit.isPending}>
                Run audit
              </Button>
              <Input
                aria-label="Find student"
                placeholder="Find registration or name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
          </Section>
          {table(
            'Audit history',
            [
              { key: 'registrationNo', header: 'Registration' },
              { key: 'fullName', header: 'Student' },
              {
                key: 'eligible',
                header: 'Eligible',
                cell: (r) => <StatusBadge status={r.eligible ? 'eligible' : 'incomplete'} />,
              },
              { key: 'runAt', header: 'Run at', cell: (r) => formatDateTime(r.runAt) },
            ],
            audits.data,
            audits,
          )}
        </>
      )}
      {mode === 'convocation' && (
        <>
          <Section title="Create convocation">
            <form
              className="grid gap-3 md:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  actions.convocation.mutateAsync({ ...convocationForm, venueRoomId: Number(convocationForm.venueRoomId) }),
                  'Convocation created',
                );
              }}
            >
              <Field label="Title" required>
                {(f) => (
                  <Input
                    id={f.id}
                    value={convocationForm.title}
                    onChange={(e) => setConvocationForm({ ...convocationForm, title: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Date" required>
                {(f) => (
                  <Input
                    id={f.id}
                    type="date"
                    value={convocationForm.heldOn}
                    onChange={(e) => setConvocationForm({ ...convocationForm, heldOn: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Venue" required>
                {(f) => (
                  <Select
                    id={f.id}
                    value={convocationForm.venueRoomId}
                    onChange={(e) => setConvocationForm({ ...convocationForm, venueRoomId: e.target.value })}
                  >
                    <option value="">Choose room</option>
                    {(rooms.data ?? []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} · {r.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <div className="flex items-end">
                <Button
                  type="submit"
                  disabled={!convocationForm.title || !convocationForm.heldOn || !convocationForm.venueRoomId}
                  loading={actions.convocation.isPending}
                >
                  Create
                </Button>
              </div>
            </form>
          </Section>
          {table(
            'Convocations',
            [
              { key: 'title', header: 'Title' },
              { key: 'heldOn', header: 'Date', cell: (r) => formatDate(r.heldOn) },
              { key: 'roomCode', header: 'Venue' },
              { key: 'conferralCount', header: 'Degrees issued' },
              { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
            ],
            convocations.data,
            convocations,
          )}
          <Section title="Confer eligible degrees">
            <form
              className="grid gap-3 md:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  actions.confer.mutateAsync({ convocationId: Number(convocationId), studentId: Number(studentId), degreeNo }),
                  'Degree conferred',
                );
              }}
            >
              <Field label="Convocation" required>
                {(f) => (
                  <Select id={f.id} value={convocationId} onChange={(e) => setConvocationId(e.target.value)}>
                    <option value="">Choose convocation</option>
                    {(convocations.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Eligible graduate" required>
                {(f) => (
                  <Select id={f.id} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                    <option value="">Choose graduate</option>
                    {(graduates.data ?? []).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.registrationNo} · {g.fullName}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Degree no." required>
                {(f) => <Input id={f.id} value={degreeNo} onChange={(e) => setDegreeNo(e.target.value)} />}
              </Field>
              <Button type="submit" disabled={!convocationId || !studentId || degreeNo.trim().length < 3}>
                Confer degree
              </Button>
            </form>
          </Section>
        </>
      )}
    </div>
  );
}
