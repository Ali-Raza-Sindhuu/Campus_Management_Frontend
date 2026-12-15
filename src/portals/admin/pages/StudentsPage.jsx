import { useState } from 'react';
import { toast } from 'sonner';
import { BadgeCheck, CreditCard, Eye, Plus, ShieldAlert, Users } from 'lucide-react';
import { useLocation, useParams } from 'react-router-dom';
import {
  useClearanceDetail,
  useStudent,
  useStudentActions,
  useStudents,
  useStudentsWorkspace,
} from '@/features/students/queries';
import { useListParams } from '@/shared/hooks/useListParams';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { lookupStudents } from '@/features/students/api';
import { Button, EmptyState, PageHeader, Select, StatusBadge, usePrompt } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input } from '@/shared/ui/Field';
import { formatDate } from '@/shared/lib/format';

const labels = {
  students: 'All students',
  requests: 'Status requests',
  transfers: 'Programme transfers',
  holds: 'Student holds',
  discipline: 'Discipline cases',
  cards: 'ID cards',
  clearance: 'Clearance',
};
const modeFor = (path) =>
  path.includes('status-requests')
    ? 'requests'
    : path.includes('transfers')
      ? 'transfers'
      : path.includes('/holds')
        ? 'holds'
        : path.includes('discipline')
          ? 'discipline'
          : path.includes('id-cards')
            ? 'cards'
            : path.includes('clearance')
              ? 'clearance'
              : 'students';

/** A-401 and A-404–A-409 SIS administration workspace. */
export default function StudentsPage() {
  const [ask, promptDialog] = usePrompt();
  const mode = modeFor(useLocation().pathname);
  const route = useParams();
  const title = labels[mode];
  useDocumentTitle(title);
  const [params, update] = useListParams({ page: 1, pageSize: 10, search: '', sort: 'registration', 'filter[status]': '' });
  const students = useStudents(params);
  const workspace = useStudentsWorkspace(mode);
  const actions = useStudentActions();
  const [selected, setSelected] = useState(route.id ?? null);
  const detail = useStudent(selected);
  const [clearanceId, setClearanceId] = useState(null);
  const clearance = useClearanceDetail(clearanceId);
  const run = async (promise, message) => {
    try {
      await promise;
      toast.success(message);
    } catch (e) {
      toast.error(e.message);
    }
  };
  let rows = mode === 'students' ? (students.data?.items ?? []) : (workspace.data ?? []);
  if (mode === 'holds') rows = workspace.data ?? [];
  const columns =
    mode === 'students'
      ? [
          { key: 'registrationNo', header: 'Registration no.', sortKey: 'registration', className: 'font-mono font-semibold' },
          { key: 'fullName', header: 'Student', sortKey: 'name' },
          { key: 'programCode', header: 'Programme' },
          { key: 'batchCode', header: 'Batch' },
          { key: 'admissionTermCode', header: 'Intake term' },
          { key: 'cgpa', header: 'CGPA', sortKey: 'cgpa' },
          { key: 'activeHolds', header: 'Holds' },
          { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'actions',
            header: '',
            cell: (r) => (
              <Button size="sm" variant="secondary" onClick={() => setSelected(r.id)}>
                <Eye className="size-4" />
                Profile
              </Button>
            ),
          },
        ]
      : mode === 'requests'
        ? [
            { key: 'registrationNo', header: 'Registration' },
            { key: 'fullName', header: 'Student' },
            { key: 'requestType', header: 'Request' },
            { key: 'reason', header: 'Reason' },
            { key: 'createdAt', header: 'Submitted', cell: (r) => formatDate(r.createdAt) },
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
                        onClick={() =>
                          run(
                            actions.review.mutateAsync({ id: r.id, body: { decision: 'approve', version: r.version } }),
                            'Request approved',
                          )
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          run(
                            actions.review.mutateAsync({ id: r.id, body: { decision: 'reject', version: r.version } }),
                            'Request rejected',
                          )
                        }
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              ),
            },
          ]
        : mode === 'transfers'
          ? [
              { key: 'registrationNo', header: 'Registration' },
              { key: 'fullName', header: 'Student' },
              { key: 'fromProgramCode', header: 'From' },
              { key: 'toProgramCode', header: 'To' },
              { key: 'creditsTransferred', header: 'Credits' },
              { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
            ]
          : mode === 'discipline'
            ? [
                { key: 'caseNo', header: 'Case no.' },
                { key: 'registrationNo', header: 'Registration' },
                { key: 'fullName', header: 'Student' },
                { key: 'incidentDate', header: 'Incident date', cell: (r) => formatDate(r.incidentDate) },
                { key: 'description', header: 'Description' },
                { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
              ]
            : mode === 'cards'
              ? [
                  { key: 'cardNo', header: 'Card no.' },
                  { key: 'registrationNo', header: 'Registration' },
                  { key: 'fullName', header: 'Student' },
                  { key: 'programCode', header: 'Programme' },
                  { key: 'issuedOn', header: 'Issued', cell: (r) => formatDate(r.issuedOn) },
                  { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
                ]
              : mode === 'clearance'
                ? [
                    { key: 'registrationNo', header: 'Registration' },
                    { key: 'fullName', header: 'Student' },
                    { key: 'purpose', header: 'Purpose' },
                    {
                      key: 'clearedItems',
                      header: 'Offices cleared',
                      cell: (r) => `${r.clearedItems ?? 0} / ${r.totalItems ?? 0}`,
                    },
                    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
                  ]
                : [
                    { key: 'registrationNo', header: 'Registration' },
                    { key: 'fullName', header: 'Student' },
                    { key: 'holdType', header: 'Hold' },
                    { key: 'reason', header: 'Reason' },
                    { key: 'placedAt', header: 'Placed', cell: (r) => formatDate(r.placedAt) },
                    { key: 'releasedAt', header: 'Status', cell: (r) => (r.releasedAt ? 'Released' : 'Active') },
                  ];
  const createDiscipline = async () => {
    const values = await ask({
      title: 'Record discipline case', description: 'Opens a case for the student; hearings and outcomes are added on the case.', submitLabel: 'Record case',
      fields: [{ name: 'studentId', label: 'Student', type: 'lookup', required: true, load: lookupStudents, queryKey: ['admin', 'lookups', 'students'], placeholder: 'Search registration no. or name…' }, { name: 'incidentDate', label: 'Incident date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) }, { name: 'description', label: 'What happened', type: 'textarea', required: true }],
    });
    if (!values) return;
    await run(actions.discipline.mutateAsync({ studentId: Number(values.studentId), incidentDate: values.incidentDate, description: values.description.trim() }), 'Case recorded');
  };
  const issueCard = async () => {
    const values = await ask({ title: 'Issue ID card', description: 'Prints a new card number for the student; any previous card is marked replaced.', submitLabel: 'Issue card', fields: [{ name: 'studentId', label: 'Student', type: 'lookup', required: true, load: lookupStudents, queryKey: ['admin', 'lookups', 'students'], placeholder: 'Search registration no. or name…' }] });
    if (values) await run(actions.issueCard.mutateAsync(Number(values.studentId)), 'ID card issued');
  };
  if (mode === 'transfers')
    columns.push({
      key: 'actions',
      header: '',
      cell: (r) =>
        r.status === 'pending' ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={async () => {
                const values = await ask({
                  title: 'Approve transfer', description: 'Credits carried forward count towards the new programme.', submitLabel: 'Approve transfer',
                  fields: [{ name: 'creditsTransferred', label: 'Credits to carry forward', type: 'number', required: true, defaultValue: '0' }],
                });
                if (values) run(actions.reviewTransfer.mutateAsync({ id: r.id, body: { decision: 'approve', version: r.version, creditsTransferred: values.creditsTransferred } }), 'Transfer approved and Academic record updated');
              }}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                run(
                  actions.reviewTransfer.mutateAsync({ id: r.id, body: { decision: 'reject', version: r.version } }),
                  'Transfer rejected',
                )
              }
            >
              Reject
            </Button>
          </div>
        ) : null,
    });
  if (mode === 'clearance')
    columns.push({
      key: 'actions',
      header: '',
      cell: (r) => (
        <Button size="sm" variant="secondary" onClick={() => setClearanceId(r.id)}>
          Review offices
        </Button>
      ),
    });
  if (mode === 'holds')
    columns.push({
      key: 'action',
      header: '',
      cell: (r) =>
        !r.releasedAt ? (
          <Button size="sm" variant="secondary" onClick={() => run(actions.release.mutateAsync(r.id), 'Hold released')}>
            Release
          </Button>
        ) : null,
    });
  return (
    <div>
      {promptDialog}
      <PageHeader
        title={title}
        description={
          mode === 'students'
            ? 'Student records linked to Admissions applications and Academic programmes, intake terms, and batches.'
            : `Review and manage student ${title.toLowerCase()} in the SIS.`
        }
        actions={
          mode === 'discipline' ? (
            <Button onClick={createDiscipline}>
              <Plus className="size-4" />
              Record case
            </Button>
          ) : mode === 'cards' ? (
            <Button onClick={issueCard}>
              <Plus className="size-4" />
              Issue ID card
            </Button>
          ) : null
        }
      />
      {mode === 'students' && (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-ink-200 bg-white p-4">
            <Users className="size-5 text-brand-600" />
            <p className="mt-2 text-sm text-ink-500">Total student records</p>
            <p className="font-display text-[22px] font-semibold">{students.data?.meta?.total ?? students.data?.items?.length ?? '—'}</p>
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-4">
            <ShieldAlert className="size-5 text-danger-600" />
            <p className="mt-2 text-sm text-ink-500">Active holds on this page</p>
            <p className="font-display text-[22px] font-semibold">
              {(students.data?.items ?? []).reduce((n, s) => n + Number(s.activeHolds || 0), 0)}
            </p>
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-4">
            <BadgeCheck className="size-5 text-success-600" />
            <p className="mt-2 text-sm text-ink-500">Academic linked</p>
            <p className="font-display text-sm font-semibold">Programme · Batch · Intake term</p>
          </div>
        </div>
      )}
      <section className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white">
        <TableToolbar onClearAll={() => update({ search: '', 'filter[status]': '' })}>
          <SearchInput
            value={params.search}
            onChange={(search) => update({ search, page: 1 })}
            placeholder="Search registration, name or programme…"
          />
          {mode === 'students' ? (
            <FilterSelect
              label="Status"
              value={params['filter[status]']}
              onChange={(value) => update({ 'filter[status]': value, page: 1 })}
              options={['active', 'on_leave', 'probation', 'suspended', 'withdrawn', 'dismissed', 'graduated'].map((value) => ({
                value,
                label: value.replaceAll('_', ' '),
              }))}
            />
          ) : null}
        </TableToolbar>
        <DataTable
          caption={title}
          columns={columns}
          rows={rows}
          loading={mode === 'students' ? students.isLoading : workspace.isLoading}
          error={mode === 'students' ? students.error : workspace.error}
          onRetry={mode === 'students' ? students.refetch : workspace.refetch}
          sort={params.sort}
          onSort={(sort) => update({ sort })}
        />
        {mode === 'students' ? (
          <TablePagination
            meta={students.data?.meta}
            onPageChange={(page) => update({ page })}
            onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })}
          />
        ) : null}
      </section>
      {selected && (
        <Drawer open onOpenChange={(open) => !open && setSelected(null)} title="Student profile" width="wide">
          <div className="space-y-5">
            {detail.isLoading ? (
              <p>Loading student profile…</p>
            ) : detail.error ? (
              <p className="text-danger-700">{detail.error.message}</p>
            ) : (
              detail.data && (
                <>
                  <div>
                    <h2 className="font-display text-[22px] font-semibold">{detail.data.fullName}</h2>
                    <p className="font-mono text-sm text-ink-500">
                      {detail.data.registrationNo} · {detail.data.universityEmail}
                    </p>
                    <p className="mt-1 text-sm">
                      {detail.data.programCode} · {detail.data.batchCode ?? 'Batch pending'} · Intake{' '}
                      {detail.data.admissionTermCode}
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-ink-50 p-3">
                      <p className="text-xs text-ink-500">CGPA</p>
                      <strong>{detail.data.cgpa}</strong>
                    </div>
                    <div className="rounded-lg bg-ink-50 p-3">
                      <p className="text-xs text-ink-500">Credits earned</p>
                      <strong>{detail.data.earnedCredits}</strong>
                    </div>
                    <div className="rounded-lg bg-ink-50 p-3">
                      <p className="text-xs text-ink-500">Admission</p>
                      <strong>{detail.data.application?.applicationNo}</strong>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold">Holds</h3>
                    {detail.data.holds.map((h) => (
                      <div
                        key={h.id}
                        className="mt-2 flex items-center justify-between rounded border border-ink-200 p-3 text-sm"
                      >
                        <span>
                          {h.holdType} · {h.reason}
                        </span>
                        {!h.releasedAt && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => run(actions.release.mutateAsync(h.id), 'Hold released')}
                          >
                            Release
                          </Button>
                        )}
                      </div>
                    ))}
                    {!detail.data.holds.length && <p className="mt-2 text-sm text-ink-500">No holds.</p>}
                  </div>
                  <div>
                    <h3 className="font-semibold">Status history</h3>
                    {detail.data.statusHistory.map((h, index) => (
                      <p key={index} className="mt-1 text-sm">
                        {h.toStatus} · {formatDate(h.effectiveOn)} · {h.reason}
                      </p>
                    ))}
                  </div>
                  <Button
                    onClick={async () => {
                      const values = await ask({
                        title: 'Place hold', description: 'A hold blocks registration until it is released.', submitLabel: 'Place hold',
                        fields: [
                          { name: 'holdType', label: 'Hold type', type: 'select', required: true, options: ['FINANCE', 'ACADEMIC', 'LIBRARY', 'DISCIPLINE', 'DOCUMENTS', 'HOSTEL'].map((value) => ({ value, label: value.charAt(0) + value.slice(1).toLowerCase() })) },
                          { name: 'reason', label: 'Reason', type: 'textarea', required: true },
                        ],
                      });
                      if (values) run(actions.hold.mutateAsync({ id: selected, body: { holdType: values.holdType, blocks: ['registration'], reason: values.reason.trim() } }), 'Hold placed');
                    }}
                  >
                    Place hold
                  </Button>
                </>
              )
            )}
          </div>
        </Drawer>
      )}
      {clearanceId && (
        <Drawer open onOpenChange={(open) => !open && setClearanceId(null)} title="Departmental clearance" width="wide">
          <div className="space-y-3">
            {clearance.isLoading ? (
              <p>Loading clearance…</p>
            ) : clearance.error ? (
              <p className="text-danger-700">{clearance.error.message}</p>
            ) : (
              clearance.data?.items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink-200 p-3"
                >
                  <div>
                    <p className="font-semibold capitalize">{item.office}</p>
                    <StatusBadge status={item.status} />
                    {item.remarks && <p className="mt-1 text-sm text-ink-500">{item.remarks}</p>}
                  </div>
                  {item.status !== 'cleared' && (
                    <Button
                      size="sm"
                      onClick={() =>
                        run(
                          actions.clearance.mutateAsync({
                            id: item.id,
                            body: { status: 'cleared', remarks: 'Cleared by office' },
                          }),
                          'Office clearance recorded',
                        )
                      }
                    >
                      Mark cleared
                    </Button>
                  )}
                </article>
              ))
            )}
          </div>
        </Drawer>
      )}
    </div>
  );
}
