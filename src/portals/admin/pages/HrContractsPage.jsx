import { useState } from 'react';
import { toast } from 'sonner';
import { Ban, FileSignature, Plus, RefreshCw } from 'lucide-react';
import { useContracts, useHrLookups, useHrMutation } from '@/features/hr/queries';
import { createContract, setContractStatus } from '@/features/hr/api';
import { ActionDialog, EmployeeCell, typeLabel } from '@/features/hr/components/HrUi';
import { Button, ConfirmDialog, EmptyState, Field, Input, PageHeader, SegmentedControl, Select, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, plural } from '@/shared/lib/format';

const daysLeft = (endsOn) => (endsOn ? Math.ceil((new Date(`${endsOn}T00:00:00`) - new Date(new Date().toDateString())) / 86400000) : null);
const dayAfter = (date) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

/** A-707 Contracts — docs/13 §11.0 HR17: register, ≤ 60-day warning, renew; visiting ≤ 6 months. */
export default function HrContractsPage() {
  useDocumentTitle('Contracts');
  const [view, setView] = useState('active');
  const contracts = useContracts(view === 'expiring' ? { status: 'active', expiringWithinDays: 60 } : view === 'active' ? { status: 'active' } : {});
  const [draft, setDraft] = useState(null);
  const [closing, setClosing] = useState(null);
  const status = useHrMutation(({ id, ...body }) => setContractStatus(id, body));
  const rows = contracts.data ?? [];
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} hint={row.designationTitle} /> },
    { key: 'departmentName', header: 'Department', priority: 1, cell: (row) => row.departmentName?.replace(/^Department of /, '') ?? '—' },
    { key: 'contractType', header: 'Contract', cell: (row) => typeLabel(row.contractType) },
    { key: 'startsOn', header: 'From', cell: (row) => formatDate(row.startsOn) },
    { key: 'endsOn', header: 'To', cell: (row) => {
      const left = daysLeft(row.endsOn);
      return row.endsOn ? <span>{formatDate(row.endsOn)}{row.status === 'active' && left !== null && left <= 60 && <span className={left < 0 ? 'block text-[12px] font-medium text-danger-700' : 'block text-[12px] font-medium text-warning-700'}>{left < 0 ? `ended ${plural(-left, 'day')} ago` : `ends in ${plural(left, 'day')}`}</span>}</span> : <span className="text-ink-500">Open-ended</span>;
    } },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const renew = (row) => setDraft({ employeeId: String(row.employeeId), contractType: row.contractType, startsOn: dayAfter(row.endsOn), endsOn: '', renewing: row.fullName });
  const over = (row) => Boolean(row?.endsOn) && daysLeft(row.endsOn) < 0;
  const close = () => status.mutate({ id: closing.id, status: over(closing) ? 'expired' : 'terminated', version: closing.version }, {
    onSuccess: () => { toast.success('Contract closed'); setClosing(null); },
    onError: (error) => { toast.error(error.message); setClosing(null); },
  });
  return (
    <div>
      <PageHeader title="Contracts"
        actions={<Button can="hr.contracts.create" onClick={() => setDraft({ employeeId: '', contractType: 'fixed_term', startsOn: '', endsOn: '' })}><Plus className="size-4" />New contract</Button>} />
      <TableCard>
        <TableToolbar actions={<SegmentedControl label="Show" size="sm" value={view} onChange={setView} items={[{ value: 'active', label: 'Active' }, { value: 'expiring', label: 'Ending in 60 days' }, { value: 'all', label: 'All' }]} />}><span /></TableToolbar>
        <DataTable caption="Contracts" columns={columns} rows={rows} loading={contracts.isLoading} error={contracts.error} onRetry={contracts.refetch} paginate defaultPageSize={15}
          rowActions={(row) => row.status === 'active' && [row.endsOn && { can: 'hr.contracts.create', label: 'Renew', icon: RefreshCw, onSelect: () => renew(row) }, { can: 'hr.contracts.update', label: over(row) ? 'Mark as ended' : 'End early', icon: Ban, danger: true, onSelect: () => setClosing(row) }].filter(Boolean)}
          empty={<EmptyState icon={FileSignature} title="No contracts" description={view === 'expiring' ? 'No active contract ends in the next 60 days.' : 'Record a contract to start the register.'} />} />
      </TableCard>
      <ContractDialog draft={draft} onClose={() => setDraft(null)} />
      <ConfirmDialog open={Boolean(closing)} onOpenChange={(open) => !open && setClosing(null)} title={`${over(closing) ? 'Mark as ended' : 'End early'}: ${closing?.fullName ?? ''}`}
        description="The contract is closed and cannot be opened again." confirmLabel={over(closing) ? 'Mark as ended' : 'End contract'} loading={status.isPending} onConfirm={close} />
    </div>
  );
}

function ContractDialog({ draft, onClose }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState(null);
  const create = useHrMutation(createContract);
  const value = form ?? draft;
  if (!draft) return null;
  const set = (key) => (event) => setForm({ ...value, [key]: event.target.value });
  const close = () => { setForm(null); onClose(); };
  const submit = () => create.mutate({ employeeId: Number(value.employeeId), contractType: value.contractType, startsOn: value.startsOn, endsOn: value.endsOn || null, status: 'active' }, {
    onSuccess: () => { toast.success(draft.renewing ? 'Contract renewed' : 'Contract recorded'); close(); }, onError: (error) => toast.error(error.message),
  });
  return (
    <ActionDialog open onOpenChange={(open) => !open && close()} title={draft.renewing ? `Renew ${draft.renewing}` : 'New contract'}
      description="A visiting contract runs for six months at most."
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={create.isPending} disabled={!value.employeeId || !value.startsOn} onClick={submit}>Save contract</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Employee" required className="sm:col-span-2">{(field) => <Select id={field.id} value={value.employeeId} onChange={set('employeeId')} disabled={Boolean(draft.renewing)}><option value="">Choose</option>{(lookups.data?.employees ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.employeeNo}</option>)}</Select>}</Field>
        <Field label="Contract type" required>{(field) => <Select id={field.id} value={value.contractType} onChange={set('contractType')}>{['permanent', 'fixed_term', 'visiting', 'daily_wage'].map((type) => <option key={type} value={type}>{typeLabel(type)}</option>)}</Select>}</Field>
        <span />
        <Field label="Starts on" required>{(field) => <Input id={field.id} type="date" value={value.startsOn} onChange={set('startsOn')} />}</Field>
        <Field label="Ends on" required={value.contractType !== 'permanent'}>{(field) => <Input id={field.id} type="date" value={value.endsOn} onChange={set('endsOn')} />}</Field>
      </div>
    </ActionDialog>
  );
}
