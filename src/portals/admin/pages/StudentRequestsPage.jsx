import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, Inbox, X } from 'lucide-react';
import { reviewStatusRequest, reviewTransfer } from '@/features/students/api';
import { useStatusRequests, useStudentLookups, useStudentMutation, useTransfers } from '@/features/students/queries';
import { ActionDialog, StudentCell } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, Field, Input, PageHeader, SegmentedControl, Select, StatusBadge, Tabs, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize } from '@/shared/lib/format';

const CONSEQUENCE = {
  freeze_semester: 'The term is frozen (it does not count toward the semester number), its courses are dropped and the status becomes on leave. Limit: 2 frozen terms.',
  withdraw: 'Status becomes withdrawn, current-term courses become W and a withdrawal clearance opens.',
  readmit: 'Status returns to active. Refused when the student has used the maximum duration.',
};

/** A-404 Requests — docs/13 §8.0 ST7–ST10: status requests and programme transfers (A-405 merged here as a tab). */
export default function StudentRequestsPage() {
  useDocumentTitle('Student requests');
  const navigate = useNavigate();
  const location = useLocation();
  const tab = location.pathname.endsWith('/transfers') ? 'transfers' : 'status';
  const [filter, setFilter] = useState('pending');
  const requests = useStatusRequests(filter);
  const transfers = useTransfers(filter);
  const [acting, setActing] = useState(null);
  const pendingCount = (rows) => (filter === 'pending' ? rows?.length : undefined);

  return (
    <div>
      <PageHeader title="Student requests" description="Semester freeze, withdrawal and readmission requests, and programme transfers. The student cannot review their own request; every decision is recorded on the student’s history."
        actions={<SegmentedControl label="Show" size="sm" value={filter} onChange={setFilter} items={[{ value: 'pending', label: 'Pending' }, { value: '', label: 'All' }]} />} />
      <Tabs className="mt-6" label="Request type" value={tab} onValueChange={(value) => navigate(value === 'transfers' ? '/admin/students/transfers' : '/admin/students/status-requests')} tabs={[
        { value: 'status', label: 'Status requests', count: pendingCount(requests.data), content: <StatusTable query={requests} onAct={(row, decision) => setActing({ kind: 'status', row, decision })} /> },
        { value: 'transfers', label: 'Transfers', count: pendingCount(transfers.data), content: <TransferTable query={transfers} onAct={(row, decision) => setActing({ kind: 'transfer', row, decision })} /> },
      ]} />
      {acting?.kind === 'status' && <StatusReview acting={acting} onClose={() => setActing(null)} />}
      {acting?.kind === 'transfer' && <TransferReview acting={acting} onClose={() => setActing(null)} />}
    </div>
  );
}

function useCanReview(code) {
  const { data: me } = useMe();
  return hasPermission(me, code);
}

function StatusTable({ query, onAct }) {
  const canReview = useCanReview('students.status-requests.approve');
  return (
    <TableCard>
      <DataTable caption="Status requests" rows={query.data ?? []} loading={query.isLoading} error={query.error} onRetry={query.refetch} paginate
        columns={[
          { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.programCode} /> },
          { key: 'requestType', header: 'Request', cell: (row) => <span className="font-medium">{humanize(row.requestType)}{row.termCode && <span className="block text-[12px] text-ink-500">Term {row.termCode} · {row.frozenTerms} frozen so far</span>}</span> },
          { key: 'reason', header: 'Reason', cell: (row) => <span className="line-clamp-2 max-w-80 text-[12.5px] text-ink-600">{row.reason}</span> },
          { key: 'studentStatus', header: 'Now', cell: (row) => <StatusBadge status={row.studentStatus} /> },
          { key: 'createdAt', header: 'Submitted', cell: (row) => formatDate(row.createdAt) },
          { key: 'status', header: 'Decision', cell: (row) => <span><StatusBadge status={row.status} />{row.reviewedByName && <span className="block text-[11.5px] text-ink-500">{row.reviewedByName}</span>}</span> },
        ]}
        rowActions={(row) => canReview && row.status === 'pending' && [{ label: 'Approve', icon: Check, onSelect: () => onAct(row, 'approve') }, { label: 'Reject', icon: X, danger: true, onSelect: () => onAct(row, 'reject') }]}
        empty={<EmptyState icon={Inbox} title="No requests" description="Students submit freeze, withdrawal and readmission requests from their portal." />} />
    </TableCard>
  );
}

function TransferTable({ query, onAct }) {
  const canReview = useCanReview('students.transfers.approve');
  return (
    <TableCard>
      <DataTable caption="Transfers" rows={query.data ?? []} loading={query.isLoading} error={query.error} onRetry={query.refetch} paginate
        columns={[
          { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={`CGPA ${Number(row.cgpa).toFixed(2)} · ${row.earnedCredits} cr`} /> },
          { key: 'toProgramCode', header: 'Transfer', cell: (row) => <span className="font-medium">{row.fromProgramCode} → {row.toProgramCode}{row.toBatchCode && <span className="block text-[12px] text-ink-500">Batch {row.toBatchCode} · {row.creditsTransferred} cr carried</span>}</span> },
          { key: 'reason', header: 'Reason', cell: (row) => <span className="line-clamp-2 max-w-80 text-[12.5px] text-ink-600">{row.reason}</span> },
          { key: 'createdAt', header: 'Submitted', cell: (row) => formatDate(row.createdAt) },
          { key: 'status', header: 'Decision', cell: (row) => <StatusBadge status={row.status} /> },
        ]}
        rowActions={(row) => canReview && row.status === 'pending' && [{ label: 'Approve', icon: Check, onSelect: () => onAct(row, 'approve') }, { label: 'Reject', icon: X, danger: true, onSelect: () => onAct(row, 'reject') }]}
        empty={<EmptyState icon={Inbox} title="No transfer requests" description="Students request a programme change from their portal." />} />
    </TableCard>
  );
}

function StatusReview({ acting, onClose }) {
  const { row, decision } = acting;
  const [note, setNote] = useState('');
  const save = useStudentMutation(reviewStatusRequest);
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title={`${decision === 'approve' ? 'Approve' : 'Reject'} ${humanize(row.requestType).toLowerCase()}`} description={`${row.fullName} · ${row.registrationNo}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={decision === 'reject' ? 'danger' : 'primary'} loading={save.isPending} disabled={decision === 'reject' && note.trim().length < 3}
        onClick={() => save.mutate({ id: row.id, decision, note: note || undefined, version: row.version }, { onSuccess: () => { toast.success(decision === 'approve' ? 'Request approved' : 'Request rejected'); onClose(); }, onError: (error) => toast.error(error.message) })}>{decision === 'approve' ? 'Approve' : 'Reject'}</Button></>}>
      <div className="space-y-4">
        <p className="rounded-lg bg-ink-50 px-3 py-2 text-[13px] text-ink-700"><span className="font-semibold">Student’s reason:</span> {row.reason}</p>
        {decision === 'approve' && <p className="text-[13px] text-ink-700">{CONSEQUENCE[row.requestType]}</p>}
        <Field label={decision === 'reject' ? 'Reason for rejection' : 'Note (optional)'} required={decision === 'reject'}>{(field) => <Textarea id={field.id} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />}</Field>
      </div>
    </ActionDialog>
  );
}

function TransferReview({ acting, onClose }) {
  const { row, decision } = acting;
  const lookups = useStudentLookups();
  const [toBatchId, setToBatchId] = useState('');
  const [credits, setCredits] = useState('');
  const [note, setNote] = useState('');
  const save = useStudentMutation(reviewTransfer);
  const batches = (lookups.data?.batches ?? []).filter((batch) => Number(batch.programId) === Number(row.toProgramId));
  const ready = decision === 'reject' ? note.trim().length >= 3 : Boolean(toBatchId);
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title={`${decision === 'approve' ? 'Approve' : 'Reject'} transfer to ${row.toProgramCode}`} description={`${row.fullName} · ${row.fromProgramCode} → ${row.toProgramName}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={decision === 'reject' ? 'danger' : 'primary'} loading={save.isPending} disabled={!ready}
        onClick={() => save.mutate({ id: row.id, decision, toBatchId: toBatchId ? Number(toBatchId) : undefined, creditsTransferred: credits === '' ? undefined : Number(credits), note: note || undefined, version: row.version }, { onSuccess: () => { toast.success(decision === 'approve' ? 'Transfer approved — programme and batch updated' : 'Transfer rejected'); onClose(); }, onError: (error) => toast.error(error.message) })}>{decision === 'approve' ? 'Approve transfer' : 'Reject'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {decision === 'approve' && <>
          <Field label="Batch in the new programme" required>{(field) => <Select id={field.id} value={toBatchId} onChange={(event) => setToBatchId(event.target.value)}><option value="">Choose…</option>{batches.map((batch) => <option key={batch.id} value={String(batch.id)}>{batch.code} · intake {batch.intakeTermCode}</option>)}</Select>}</Field>
          <Field label="Credits carried" helper={`Student has ${row.earnedCredits} earned credits`}>{(field) => <Input id={field.id} type="number" min="0" max={row.earnedCredits} value={credits} onChange={(event) => setCredits(event.target.value)} />}</Field>
        </>}
        <Field label={decision === 'reject' ? 'Reason for rejection' : 'Equivalence note'} required={decision === 'reject'} className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />}</Field>
      </div>
    </ActionDialog>
  );
}
