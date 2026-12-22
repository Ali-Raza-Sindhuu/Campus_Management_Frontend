import { useState } from 'react';
import { toast } from 'sonner';
import { ClipboardCheck, Send } from 'lucide-react';
import { startMyClearance, submitStatusRequest, submitTransfer } from '@/features/students/api';
import { useMyClearance, useMyRequests, useStudentSelfMutation } from '@/features/students/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, Card, ErrorState, Field, PageHeader, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { formatDate, humanize } from '@/shared/lib/format';

const TYPES = {
  freeze_semester: { label: 'Freeze a semester', help: 'Pause your studies for one term (at most two in your degree). Courses in that term are dropped and you are on leave until readmitted.', needs: ['active'] },
  withdraw: { label: 'Withdraw from the university', help: 'Ends your studies. Current courses become W and a withdrawal clearance starts.', needs: ['active', 'on_leave'] },
  readmit: { label: 'Readmission', help: 'Return after a frozen semester or a withdrawal, within the maximum duration of your programme.', needs: ['on_leave', 'withdrawn'] },
};

/** S-18 My requests — docs/14, rules ST7, ST8, ST10, ST14: status requests, programme transfer, clearance. */
export default function StudentRequestsPage() {
  useDocumentTitle('My requests');
  const query = useMyRequests();
  const clearance = useMyClearance();
  if (query.isLoading) return <Skeleton className="h-64" />;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const { student, requests, transfers, terms, programs } = query.data;
  const history = [
    ...requests.map((row) => ({ ...row, key: `r${row.id}`, title: TYPES[row.requestType]?.label ?? humanize(row.requestType), detail: row.termCode ? `Term ${row.termCode}` : '' })),
    ...transfers.map((row) => ({ ...row, key: `t${row.id}`, title: `Programme transfer to ${row.toProgramCode}`, detail: row.toProgramName })),
  ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return (
    <div>
      <PageHeader title="My requests" description="The Registrar reviews every request; you will see the decision and any note here." />
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <StatusRequestCard status={student.status} terms={terms} />
        <TransferCard status={student.status} programs={programs} programCode={student.programCode} />
      </div>
      <ClearanceCard query={clearance} status={student.status} />
      <Card className="mt-5 p-5">
        <h2 className="font-display text-lg font-semibold">History</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-ink-500">You have not made any requests.</p> : (
          <ul className="mt-3 divide-y divide-ink-100">
            {history.map((row) => (
              <li key={row.key} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                <div><p className="font-semibold">{row.title}{row.detail && <span className="font-normal text-ink-500"> · {row.detail}</span>}</p><p className="text-ink-600">{row.reason}</p>{row.reviewNote && <p className="mt-1 text-[13px] text-ink-700">Registrar: {row.reviewNote}</p>}<p className="text-[12.5px] text-ink-500">{formatDate(row.createdAt)}</p></div>
                <StatusBadge status={row.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StatusRequestCard({ status, terms }) {
  const allowed = Object.entries(TYPES).filter(([, type]) => type.needs.includes(status));
  const [requestType, setRequestType] = useState(allowed[0]?.[0] ?? '');
  const [termId, setTermId] = useState('');
  const [reason, setReason] = useState('');
  const save = useStudentSelfMutation(submitStatusRequest);
  const type = TYPES[requestType];
  const ready = requestType && reason.trim().length >= 10 && (requestType !== 'freeze_semester' || termId);
  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-semibold">Status request</h2>
      {allowed.length === 0 ? <p className="mt-2 text-sm text-ink-500">No status request is available while you are {humanize(status).toLowerCase()}.</p> : (
        <div className="mt-3 space-y-3">
          <Field label="Request">{(field) => <Select id={field.id} value={requestType} onChange={(event) => setRequestType(event.target.value)}>{allowed.map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}</Select>}</Field>
          {type && <p className="text-[13px] text-ink-600">{type.help}</p>}
          {requestType === 'freeze_semester' && <Field label="Term to freeze" required>{(field) => <Select id={field.id} value={termId} onChange={(event) => setTermId(event.target.value)}><option value="">Choose…</option>{terms.map((term) => <option key={term.id} value={String(term.id)}>{term.code} · {term.name}</option>)}</Select>}</Field>}
          <Field label="Reason" required helper="At least 10 characters. Attach evidence (e.g. a medical certificate) at the Registrar’s office.">{(field) => <Textarea id={field.id} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />}</Field>
          <div className="flex justify-end"><Button loading={save.isPending} disabled={!ready} onClick={() => save.mutate({ requestType, termId: termId ? Number(termId) : undefined, reason }, { onSuccess: () => { toast.success('Request sent to the Registrar'); setReason(''); setTermId(''); }, onError: (error) => toast.error(error.message) })}><Send className="size-4" />Submit request</Button></div>
        </div>
      )}
    </Card>
  );
}

function TransferCard({ status, programs, programCode }) {
  const [toProgramId, setToProgramId] = useState('');
  const [reason, setReason] = useState('');
  const save = useStudentSelfMutation(submitTransfer);
  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-semibold">Programme transfer</h2>
      <p className="mt-1 text-[13px] text-ink-600">Move from {programCode} to another programme. The Registrar decides the batch and how many of your credits carry over.</p>
      {status !== 'active' ? <p className="mt-3 text-sm text-ink-500">Only active students can request a transfer.</p> : (
        <div className="mt-3 space-y-3">
          <Field label="New programme" required>{(field) => <Select id={field.id} value={toProgramId} onChange={(event) => setToProgramId(event.target.value)}><option value="">Choose…</option>{programs.map((program) => <option key={program.id} value={String(program.id)}>{program.code} · {program.name}</option>)}</Select>}</Field>
          <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />}</Field>
          <div className="flex justify-end"><Button loading={save.isPending} disabled={!toProgramId || reason.trim().length < 10} onClick={() => save.mutate({ toProgramId: Number(toProgramId), reason }, { onSuccess: () => { toast.success('Transfer request sent'); setReason(''); setToProgramId(''); }, onError: (error) => toast.error(error.message) })}><Send className="size-4" />Request transfer</Button></div>
        </div>
      )}
    </Card>
  );
}

function ClearanceCard({ query, status }) {
  const start = useStudentSelfMutation(startMyClearance);
  const request = query.data;
  return (
    <Card className="mt-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-display text-lg font-semibold">Clearance</h2><p className="mt-1 text-[13px] text-ink-600">Library, finance, hostel, transport, department and examinations must clear you before your degree or withdrawal is final.</p></div>
        {!request && ['active', 'withdrawn'].includes(status) && <Button variant="secondary" loading={start.isPending} onClick={() => start.mutate(undefined, { onSuccess: () => toast.success('Clearance started'), onError: (error) => toast.error(error.message) })}><ClipboardCheck className="size-4" />Start clearance</Button>}
      </div>
      {request && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {request.items.map((item) => <li key={item.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-sm"><span>{humanize(item.office)}{item.remarks && <span className="block text-[12px] text-ink-500">{item.remarks}</span>}</span><StatusBadge status={item.status} label={humanize(item.status)} /></li>)}
        </ul>
      )}
    </Card>
  );
}
