import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Gavel, Scale, Undo2 } from 'lucide-react';
import { closeCase, decideCase, openCase, reinstateCase } from '@/features/students/api';
import { useDiscipline, useStudentMutation } from '@/features/students/queries';
import { ActionDialog, StudentCell, StudentPicker, today } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatMoney, humanize } from '@/shared/lib/format';

const PENALTY_HELP = {
  warning: 'A written warning on the record. No other effect.',
  fine: 'A discipline fine is sent to Finance, which issues the voucher.',
  suspension: 'Status becomes suspended and a discipline hold blocks registration until the student is reinstated.',
  expulsion: 'Status becomes dismissed. Final.',
};
const fail = (error) => toast.error(error.message);

/** A-407 Discipline — docs/13 §8.0 ST12: open → decide (another person) → reinstate (suspension) / close. */
export default function StudentDisciplinePage() {
  useDocumentTitle('Discipline cases');
  const { data: me } = useMe();
  const cases = useDiscipline();
  const [opening, setOpening] = useState(false);
  const [deciding, setDeciding] = useState(null);
  const reinstate = useStudentMutation(reinstateCase);
  const close = useStudentMutation(closeCase);
  const canDecide = hasPermission(me, 'students.discipline-cases.approve');
  const canClose = hasPermission(me, 'students.discipline-cases.update');
  return (
    <div>
      <PageHeader title="Discipline cases" description="The person who opens a case cannot record its decision. Fines go to Finance; suspensions block registration until the student is reinstated."
        actions={hasPermission(me, 'students.discipline-cases.create') && <Button onClick={() => setOpening(true)}><Gavel className="size-4" />Open case</Button>} />
      <TableCard className="mt-6">
        <DataTable caption="Discipline cases" rows={cases.data ?? []} loading={cases.isLoading} error={cases.error} onRetry={cases.refetch} paginate defaultPageSize={15}
          columns={[
            { key: 'caseNo', header: 'Case', cell: (row) => <span><span className="font-mono text-[12.5px]">{row.caseNo}</span><span className="block text-[12px] text-ink-500">{formatDate(row.incidentDate)}</span></span> },
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.programCode} /> },
            { key: 'description', header: 'Incident', cell: (row) => <span className="line-clamp-2 max-w-72 text-[12.5px] text-ink-600">{row.description}</span> },
            { key: 'penaltyType', header: 'Penalty', cell: (row) => (row.penaltyType ? <span className="text-[12.5px]"><span className="font-semibold">{humanize(row.penaltyType)}</span>{row.fineAmount ? ` · ${formatMoney(row.fineAmount)}` : ''}{row.suspensionUntil ? ` · until ${formatDate(row.suspensionUntil)}` : ''}<span className="block text-ink-500">{row.decidedByName} · {formatDate(row.decidedOn)}</span></span> : <span className="text-ink-400">Pending hearing</span>) },
            { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status === 'decided' ? 'approved' : row.status} label={humanize(row.status)} /><span className="block text-[11.5px] text-ink-500">Opened by {row.openedByName ?? '—'}</span></span> },
          ]}
          rowActions={(row) => {
            if (row.status === 'open' && canDecide) return [{ label: 'Record decision', icon: Scale, disabled: row.openedByUsername === me?.user?.username, onSelect: () => setDeciding(row) }];
            if (row.status === 'decided' && row.penaltyType === 'suspension' && canDecide) return [{ label: 'Reinstate student', icon: Undo2, onSelect: () => reinstate.mutate({ id: row.id }, { onSuccess: () => toast.success('Student reinstated and hold released'), onError: fail }) }];
            if (row.status === 'decided' && canClose) return [{ label: 'Close case', icon: CheckCircle2, onSelect: () => close.mutate({ id: row.id }, { onSuccess: () => toast.success('Case closed'), onError: fail }) }];
            return null;
          }}
          empty={<EmptyState icon={Gavel} title="No discipline cases" description="Open a case when an incident is reported." />} />
      </TableCard>
      <OpenCaseDialog open={opening} onOpenChange={setOpening} />
      {deciding && <DecideDialog row={deciding} onClose={() => setDeciding(null)} />}
    </div>
  );
}

function OpenCaseDialog({ open, onOpenChange }) {
  const [student, setStudent] = useState(null);
  const [incidentDate, setIncidentDate] = useState(today());
  const [description, setDescription] = useState('');
  const save = useStudentMutation(openCase);
  const close = () => { setStudent(null); setDescription(''); setIncidentDate(today()); onOpenChange(false); };
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="Open discipline case"
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} disabled={!student || description.trim().length < 10}
        onClick={() => save.mutate({ studentId: student.id, incidentDate, description }, { onSuccess: () => { toast.success('Case opened'); close(); }, onError: fail })}>Open case</Button></>}>
      <div className="grid gap-4">
        <StudentPicker value={student} onChange={setStudent} />
        <Field label="Incident date" required>{(field) => <Input id={field.id} type="date" max={today()} value={incidentDate} onChange={(event) => setIncidentDate(event.target.value)} />}</Field>
        <Field label="What happened" required helper="At least 10 characters; facts only">{(field) => <Textarea id={field.id} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} />}</Field>
      </div>
    </ActionDialog>
  );
}

function DecideDialog({ row, onClose }) {
  const [form, setForm] = useState({ committee: '', decision: '', penaltyType: 'warning', penalty: '', fineAmount: '', suspensionUntil: '' });
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const save = useStudentMutation(decideCase);
  const ready = form.decision.trim().length >= 5 && form.penalty.trim().length >= 3 && (form.penaltyType !== 'fine' || Number(form.fineAmount) > 0) && (form.penaltyType !== 'suspension' || form.suspensionUntil);
  const submit = () => save.mutate({
    id: row.id, version: row.version, decision: form.decision, penalty: form.penalty, penaltyType: form.penaltyType,
    committee: form.committee.split(',').map((name) => name.trim()).filter(Boolean),
    fineAmount: form.penaltyType === 'fine' ? Number(form.fineAmount) : undefined, suspensionUntil: form.penaltyType === 'suspension' ? form.suspensionUntil : undefined,
  }, { onSuccess: () => { toast.success('Decision recorded'); onClose(); }, onError: fail });
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title={`Decide ${row.caseNo}`} description={`${row.fullName} · ${row.registrationNo} · incident ${formatDate(row.incidentDate)}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={['suspension', 'expulsion'].includes(form.penaltyType) ? 'danger' : 'primary'} loading={save.isPending} disabled={!ready} onClick={submit}>Record decision</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <p className="rounded-lg bg-ink-50 px-3 py-2 text-[13px] text-ink-700 sm:col-span-2">{row.description}</p>
        <Field label="Committee members" helper="Names, separated by commas" className="sm:col-span-2">{(field) => <Input id={field.id} value={form.committee} onChange={(event) => set({ committee: event.target.value })} />}</Field>
        <Field label="Finding" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={form.decision} onChange={(event) => set({ decision: event.target.value })} />}</Field>
        <Field label="Penalty" required>{(field) => <Select id={field.id} value={form.penaltyType} onChange={(event) => set({ penaltyType: event.target.value })}>{Object.keys(PENALTY_HELP).map((type) => <option key={type} value={type}>{humanize(type)}</option>)}</Select>}</Field>
        {form.penaltyType === 'fine' && <Field label="Fine (PKR)" required>{(field) => <Input id={field.id} type="number" min="1" value={form.fineAmount} onChange={(event) => set({ fineAmount: event.target.value })} />}</Field>}
        {form.penaltyType === 'suspension' && <Field label="Suspended until" required>{(field) => <Input id={field.id} type="date" min={today()} value={form.suspensionUntil} onChange={(event) => set({ suspensionUntil: event.target.value })} />}</Field>}
        <p className="text-[13px] text-ink-600 sm:col-span-2">{PENALTY_HELP[form.penaltyType]}</p>
        <Field label="Penalty wording (for the letter)" required className="sm:col-span-2">{(field) => <Input id={field.id} value={form.penalty} onChange={(event) => set({ penalty: event.target.value })} placeholder="e.g. Fine of PKR 5,000 and written apology" />}</Field>
      </div>
    </ActionDialog>
  );
}
