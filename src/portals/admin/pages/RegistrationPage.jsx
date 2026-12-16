import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get } from '@/shared/api/httpClient';
import { listAdminBatches, listAdminPrograms, listClassSections } from '@/features/academic/api';
import {
  useAddDrop,
  useAdminAttendance,
  useAdminEnrollments,
  useAttendanceMarks,
  useAttendanceSessions,
  useRegistrationActions,
  useWindows,
} from '@/features/registration/queries';
import { Button, DateTimePicker, EmptyState, PageHeader, StatusBadge, usePrompt } from '@/shared/ui';
import { Field, Input, Select } from '@/shared/ui/Field';
import { DataTable } from '@/shared/ui/DataTable';
import { formatDateTime } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const panel = 'mt-4 rounded-lg border border-ink-200 bg-white p-4 shadow-xs';
const tablePanel = 'mt-4 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs';

function Terms() {
  return useQuery({
    queryKey: ['registration', 'term-lookups'],
    queryFn: ({ signal }) => get('admin/lookups/terms', undefined, signal),
  });
}

export default function RegistrationPage() {
  useDocumentTitle('Course registration — Admin');
  const [ask, promptDialog] = usePrompt();
  const path = useLocation().pathname;
  const mode = path.endsWith('/windows')
    ? 'windows'
    : path.endsWith('/enrollments')
      ? 'enrollments'
      : path.endsWith('/add-drop')
        ? 'add-drop'
        : 'attendance';

  const titles = {
    windows: 'Registration windows',
    enrollments: 'Course enrollments',
    'add-drop': 'Add/drop requests',
    attendance: 'Attendance overview',
  };

  const termsQuery = Terms();
  const terms = termsQuery.data ?? [];
  const [termId, setTermId] = useState('');
  const chosenTerm = termId || String(terms[0]?.id ?? '');

  const windows = useWindows(chosenTerm ? { termId: chosenTerm } : {});
  const enrollments = useAdminEnrollments(chosenTerm ? { termId: chosenTerm } : {});
  const addDrop = useAddDrop();
  const attendance = useAdminAttendance({ termId: chosenTerm });
  const actions = useRegistrationActions();

  const [windowForm, setWindowForm] = useState({
    termId: '',
    windowType: 'regular',
    opensAt: '',
    closesAt: '',
    status: 'scheduled',
    programIds: [],
    batchIds: [],
  });
  const [bulk, setBulk] = useState({ batchId: '', termId: '', sectionIds: [] });

  const batchesQuery = useQuery({
    queryKey: ['registration', 'batches'],
    queryFn: ({ signal }) => listAdminBatches({ page: 1, pageSize: 100 }, signal),
  });
  const programsQuery = useQuery({
    queryKey: ['registration', 'programs'],
    queryFn: ({ signal }) => listAdminPrograms({ page: 1, pageSize: 100 }, signal),
  });
  const sectionsQuery = useQuery({
    queryKey: ['registration', 'section-lookups', bulk.termId],
    queryFn: ({ signal }) => listClassSections({ 'filter[termId]': bulk.termId, page: 1, pageSize: 100 }, signal),
    enabled: Boolean(bulk.termId),
  });

  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSectionLabel, setSelectedSectionLabel] = useState('');
  const attendanceRef = useRef(null);
  // Name the section in the panel heading and bring the panel into view, so "Manage" visibly does something.
  const openSectionAttendance = (row) => {
    setSelectedSection(String(row.classSectionId));
    setSelectedSectionLabel(`${row.courseCode} · ${row.sectionCode} — ${row.courseTitle}`);
    requestAnimationFrame(() => attendanceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const [sessionForm, setSessionForm] = useState({ sessionDate: '', startTime: '', endTime: '', topic: '' });
  const [sessionId, setSessionId] = useState('');
  const marks = useAttendanceMarks(sessionId);
  const sessions = useAttendanceSessions(selectedSection);
  const [markRows, setMarkRows] = useState(null);

  const run = async (promise, message) => {
    try {
      const result = await promise;
      // Bulk registration reports per-student outcomes and never throws: say how many actually
      // registered, and give the first reason when some or all were rejected.
      if (result && Array.isArray(result.results)) {
        const failed = result.results.filter((row) => row.error);
        const done = result.results.length - failed.length;
        if (!done) {
          toast.error(`No student was registered — ${failed[0]?.error ?? 'nothing to register.'}`);
          return;
        }
        if (failed.length) {
          toast.warning(`${done} of ${result.results.length} students registered — ${failed[0].error}`);
          return;
        }
        toast.success(`${done} student${done === 1 ? '' : 's'} registered`);
        return;
      }
      toast.success(message);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const table = (caption, columns, rows, loading, error, retry) => (
    <div className={tablePanel}>
      <DataTable caption={caption} columns={columns} rows={rows ?? []} paginate loading={loading} error={error} onRetry={retry} />
    </div>
  );

  const termSelect = (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-ink-600">Term</span>
      <Select aria-label="Term" className="w-56" value={chosenTerm} onChange={(e) => setTermId(e.target.value)}>
        <option value="">Choose term</option>
        {terms.map((t) => (
          <option key={t.id} value={t.id}>
            {t.code} · {t.name}
          </option>
        ))}
      </Select>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl">
      {promptDialog}
      <PageHeader
        title={titles[mode]}
        description="Registration and attendance operations connected to terms, student records and Academic sections."
        actions={mode !== 'add-drop' ? termSelect : null}
      />

      {mode === 'windows' && (
        <>
          <form
            className={`${panel} grid gap-3.5 md:grid-cols-2`}
            onSubmit={(e) => {
              e.preventDefault();
              const { programIds, batchIds, ...form } = windowForm;
              const appliesTo =
                programIds.length || batchIds.length
                  ? { programIds: programIds.map(Number), batchIds: batchIds.map(Number) }
                  : null;
              run(
                actions.window.mutateAsync({
                  body: {
                    ...form,
                    termId: Number(form.termId),
                    opensAt: new Date(form.opensAt).toISOString(),
                    closesAt: new Date(form.closesAt).toISOString(),
                    appliesTo,
                  },
                }),
                'Window created',
              );
            }}
          >
            <Field label="Term" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={windowForm.termId}
                  onChange={(e) => setWindowForm({ ...windowForm, termId: e.target.value })}
                >
                  <option value="">Choose term</option>
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Window type" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={windowForm.windowType}
                  onChange={(e) => setWindowForm({ ...windowForm, windowType: e.target.value })}
                >
                  <option value="regular">Regular</option>
                  <option value="add_drop">Add/drop</option>
                  <option value="late">Late</option>
                </Select>
              )}
            </Field>
            <Field label="Opens" required>
              {(f) => (
                <DateTimePicker
                  id={f.id}
                  required
                  value={windowForm.opensAt}
                  onChange={(e) => setWindowForm({ ...windowForm, opensAt: e.target.value })}
                />
              )}
            </Field>
            <Field label="Closes" required>
              {(f) => (
                <DateTimePicker
                  id={f.id}
                  required
                  value={windowForm.closesAt}
                  onChange={(e) => setWindowForm({ ...windowForm, closesAt: e.target.value })}
                />
              )}
            </Field>
            <Field label="Programme (optional)">
              {(f) => (
                <Select
                  id={f.id}
                  value={windowForm.programIds[0] ?? ''}
                  searchable
                  searchPlaceholder="Search programmes…"
                  onChange={(e) =>
                    setWindowForm({ ...windowForm, programIds: e.target.value ? [e.target.value] : [] })
                  }
                >
                  <option value="">All programmes</option>
                  {(programsQuery.data?.items ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Batch (optional)">
              {(f) => (
                <Select
                  id={f.id}
                  value={windowForm.batchIds[0] ?? ''}
                  onChange={(e) => setWindowForm({ ...windowForm, batchIds: e.target.value ? [e.target.value] : [] })}
                >
                  <option value="">All batches</option>
                  {(batchesQuery.data?.items ?? []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="flex justify-end md:col-span-2">
              <Button
                type="submit"
                disabled={!windowForm.termId || !windowForm.opensAt || !windowForm.closesAt}
                loading={actions.window.isPending}
              >
                Create window
              </Button>
            </div>
          </form>
          {table(
            'Registration windows',
            [
              { key: 'termCode', header: 'Term' },
              { key: 'windowType', header: 'Type' },
              { key: 'opensAt', header: 'Opens', cell: (r) => formatDateTime(r.opensAt) },
              { key: 'closesAt', header: 'Closes', cell: (r) => formatDateTime(r.closesAt) },
              {
                key: 'appliesTo',
                header: 'Applies to',
                cell: (r) => {
                  const a = r.appliesTo;
                  return !a
                    ? 'All students'
                    : [...(a.programIds ?? []).map((id) => `Program ${id}`), ...(a.batchIds ?? []).map((id) => `Batch ${id}`)].join(
                        ', ',
                      );
                },
              },
              { key: 'currentStatus', header: 'Status', cell: (r) => <StatusBadge status={r.currentStatus ?? r.status} /> },
            ],
            windows.data,
            windows.isLoading,
            windows.error,
            windows.refetch,
          )}
        </>
      )}

      {mode === 'enrollments' && (
        <>
          <form
            className={`${panel} grid items-end gap-3.5 md:grid-cols-[1fr_1fr_1fr_auto]`}
            onSubmit={(e) => {
              e.preventDefault();
              run(
                actions.bulk.mutateAsync({
                  batchId: Number(bulk.batchId),
                  termId: Number(bulk.termId),
                  sectionIds: bulk.sectionIds.map(Number),
                }),
                'Batch registration processed',
              );
            }}
          >
            <Field label="Batch" required>
              {(f) => (
                <Select id={f.id} value={bulk.batchId} onChange={(e) => setBulk({ ...bulk, batchId: e.target.value })}>
                  <option value="">Choose batch</option>
                  {(batchesQuery.data?.items ?? []).map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.code} · {batch.programCode}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Term" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={bulk.termId}
                  onChange={(e) => setBulk({ ...bulk, termId: e.target.value, sectionIds: [] })}
                >
                  <option value="">Choose term</option>
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Class section" required>
              {(f) => (
                <Select
                  id={f.id}
                  value={bulk.sectionIds[0] ?? ''}
                  onChange={(e) => setBulk({ ...bulk, sectionIds: e.target.value ? [e.target.value] : [] })}
                >
                  <option value="">Choose section</option>
                  {(sectionsQuery.data?.items ?? []).map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.courseCode} · {section.code}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Button
              type="submit"
              disabled={!bulk.batchId || !bulk.termId || !bulk.sectionIds.length}
              loading={actions.bulk.isPending}
            >
              Bulk register batch
            </Button>
          </form>
          {table(
            'Enrollment roster',
            [
              { key: 'registrationNo', header: 'Registration' },
              { key: 'fullName', header: 'Student' },
              { key: 'courseCode', header: 'Course' },
              { key: 'courseTitle', header: 'Title' },
              { key: 'sectionCode', header: 'Section' },
              {
                key: 'status',
                header: 'Status',
                cell: (r) => (
                  <div className="flex items-center gap-2">
                    <StatusBadge status={r.status} />
                    {r.status === 'registered' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const values = await ask({
                            title: 'Drop enrollment', description: 'The student loses the seat in this section. The reason is kept on the record.', submitLabel: 'Drop enrollment', danger: true,
                            fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true }],
                          });
                          if (values) run(actions.dropEnrollment.mutateAsync({ id: r.id, reason: values.reason.trim() }), 'Enrollment dropped');
                        }}
                      >
                        Drop
                      </Button>
                    )}
                  </div>
                ),
              },
            ],
            enrollments.data,
            enrollments.isLoading,
            enrollments.error,
            enrollments.refetch,
          )}
        </>
      )}

      {mode === 'add-drop' &&
        table(
          'Add/drop requests',
          [
            { key: 'registrationNo', header: 'Registration' },
            { key: 'fullName', header: 'Student' },
            { key: 'action', header: 'Action' },
            { key: 'classSectionId', header: 'Section ID' },
            { key: 'reason', header: 'Reason' },
            {
              key: 'status',
              header: 'Status',
              cell: (r) => (
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => run(actions.review.mutateAsync({ id: r.id, decision: 'approve' }), 'Request approved')}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => run(actions.review.mutateAsync({ id: r.id, decision: 'reject' }), 'Request rejected')}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              ),
            },
          ],
          addDrop.data,
          addDrop.isLoading,
          addDrop.error,
          addDrop.refetch,
        )}

      {mode === 'attendance' && (
        <>
          <div className={panel}>
            <h2 className="font-display text-lg font-semibold">Section attendance</h2>
            {attendance.isLoading ? (
              <p className="mt-2 text-sm text-ink-500">Loading attendance…</p>
            ) : attendance.data?.length ? (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {attendance.data.map((row) => (
                  <article key={row.classSectionId} className="rounded-lg border border-ink-200 p-3.5">
                    <div className="flex justify-between gap-3">
                      <div>
                        <strong className="font-semibold">
                          {row.courseCode} · {row.sectionCode}
                        </strong>
                        <p className="text-sm">{row.courseTitle}</p>
                        <p className="text-xs text-ink-500">
                          {row.enrolledCount} enrolled · {row.sessionsCount} session{Number(row.sessionsCount) === 1 ? '' : 's'} · {row.averageAttendance ?? '—'}% average
                        </p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => openSectionAttendance(row)}>
                        Manage
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="No class sections" description="Create course offerings and class sections first." />
            )}
          </div>
          {selectedSection && (
            <div ref={attendanceRef} className={`${panel} space-y-4`}>
              <h2 className="font-display text-lg font-semibold">
                Attendance — {selectedSectionLabel || `section ${selectedSection}`}
              </h2>
              <form
                className="grid items-end gap-3 sm:grid-cols-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(
                    actions.createSession.mutateAsync({
                      classSectionId: Number(selectedSection),
                      sessionDate: sessionForm.sessionDate,
                      startTime: sessionForm.startTime || null,
                      endTime: sessionForm.endTime || null,
                      topic: sessionForm.topic || null,
                    }),
                    'Session created',
                  );
                }}
              >
                <Field label="Date" required>
                  {(f) => (
                    <Input
                      id={f.id}
                      type="date"
                      required
                      value={sessionForm.sessionDate}
                      onChange={(e) => setSessionForm({ ...sessionForm, sessionDate: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="Start time">
                  {(f) => (
                    <Input
                      id={f.id}
                      type="time"
                      value={sessionForm.startTime}
                      onChange={(e) => setSessionForm({ ...sessionForm, startTime: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="End time">
                  {(f) => (
                    <Input
                      id={f.id}
                      type="time"
                      value={sessionForm.endTime}
                      onChange={(e) => setSessionForm({ ...sessionForm, endTime: e.target.value })}
                    />
                  )}
                </Field>
                <Button type="submit" disabled={!sessionForm.sessionDate} loading={actions.createSession.isPending}>
                  Create session
                </Button>
              </form>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-ink-700">Existing session</span>
                <Select
                  aria-label="Existing session"
                  className="w-60"
                  value={sessionId}
                  onChange={(e) => {
                    setSessionId(e.target.value);
                    setMarkRows(null);
                  }}
                >
                  <option value="">Choose</option>
                  {(sessions.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sessionDate} · {s.status}
                    </option>
                  ))}
                </Select>
                <Button size="sm" variant="secondary" onClick={() => setSelectedSection('')}>
                  Close
                </Button>
              </div>
              {sessionId && (
                <>
                  <div className="space-y-2">
                    {(markRows ?? marks.data ?? []).map((row) => (
                      <div
                        key={row.studentEnrollmentId}
                        className="flex items-center justify-between gap-3 border-b border-ink-100 py-2 text-sm"
                      >
                        <span>
                          {row.registrationNo} · {row.fullName}
                        </span>
                        <Select
                          aria-label={`Status for ${row.registrationNo}`}
                          className="h-9 w-36"
                          value={row.status}
                          onChange={(e) =>
                            setMarkRows(
                              (markRows ?? marks.data).map((m) =>
                                m.studentEnrollmentId === row.studentEnrollmentId ? { ...m, status: e.target.value } : m,
                              ),
                            )
                          }
                        >
                          <option value="present">Present</option>
                          <option value="absent">Absent</option>
                          <option value="late">Late</option>
                          <option value="leave">Leave</option>
                        </Select>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() =>
                        run(
                          actions.marks.mutateAsync({
                            id: Number(sessionId),
                            marks: (markRows ?? marks.data ?? []).map((m) => ({
                              studentEnrollmentId: m.studentEnrollmentId,
                              status: m.status,
                              remarks: m.remarks,
                            })),
                          }),
                          'Attendance saved',
                        )
                      }
                    >
                      Save marks
                    </Button>
                    <Button
                      onClick={() =>
                        run(actions.transition.mutateAsync({ id: Number(sessionId), status: 'submitted' }), 'Attendance submitted')
                      }
                    >
                      Submit
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
