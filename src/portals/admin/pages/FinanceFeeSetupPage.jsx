import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCheck, Copy, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAdminFeeStructures, useFeeHeads, useFinanceLookups, useFinanceMutation } from '@/features/finance/queries';
import { approveFeeStructure, deleteFeeStructure, newFeeStructureVersion, saveFeeHead, saveFeeStructure } from '@/features/finance/api';
import { ActionDialog, rupees } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, ConfirmDialog, Drawer, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Tabs } from '@/shared/ui';
import { DataTable, FilterSelect, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';
import FinancePoliciesPanel from './FinancePoliciesPanel';

/** A-602 Fee setup — docs/13 §10.0 F1–F4: versioned fee structures (draft → approved by a second person), fee heads → GL, policies. */
export default function FinanceFeeSetupPage() {
  useDocumentTitle('Fee setup');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'structures';
  return (
    <div>
      <PageHeader title="Fee setup" description="What each programme pays per term, which ledger account each fee head posts to, and the rules printed on every voucher." />
      <Tabs className="mt-4" label="Fee setup sections" value={tab} onValueChange={(value) => setParams({ tab: value })}
        tabs={[
          { value: 'structures', label: 'Fee structures', content: <Structures /> },
          { value: 'heads', label: 'Fee heads', content: <Heads /> },
          { value: 'policies', label: 'Policies, banks & vouchers', content: <FinancePoliciesPanel /> },
        ]} />
    </div>
  );
}

function Structures() {
  const [status, setStatus] = useState('');
  const [programId, setProgramId] = useState('');
  const structures = useAdminFeeStructures({ status: status || undefined, programId: programId || undefined });
  const lookups = useFinanceLookups();
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const approve = useFinanceMutation(approveFeeStructure);
  const remove = useFinanceMutation(deleteFeeStructure);
  const copy = useFinanceMutation(newFeeStructureVersion);
  const total = (row) => row.lines.reduce((sum, line) => sum + Number(line.amount), 0);
  const recurring = (row) => row.lines.filter((line) => !line.isOneTime).reduce((sum, line) => sum + Number(line.amount), 0);
  const columns = [
    { key: 'programCode', header: 'Programme', cell: (row) => <span><span className="block font-medium text-ink-900">{row.programCode}{row.batchCode && <span className="font-normal text-ink-500"> · {row.batchCode}</span>}</span><span className="block text-[12px] text-ink-500">{row.name}</span></span> },
    { key: 'academicYearLabel', header: 'Year', cell: (row) => <span>{row.academicYearLabel}<span className="block text-[12px] text-ink-500">v{row.version}</span></span> },
    { key: 'basis', header: 'Basis', cell: (row) => (row.basis === 'per_credit_hour' ? 'Per credit hour' : 'Per term') },
    { key: 'recurring', header: 'Each term', align: 'right', cell: (row) => rupees(recurring(row)) },
    { key: 'total', header: 'First term', align: 'right', cell: (row) => <span className="font-semibold text-ink-900">{rupees(total(row))}</span> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} />{row.approvedByName && <span className="mt-0.5 block text-[11.5px] text-ink-500">by {row.approvedByName}</span>}</span> },
  ];
  return (
    <TableCard>
      <TableToolbar actions={<Button onClick={() => setEditing({})}><Plus className="size-4" />New structure</Button>}>
        <FilterSelect label="Programme" value={programId} onChange={setProgramId} options={(lookups.data?.programs ?? []).map((row) => ({ value: String(row.id), label: row.code }))} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={['draft', 'approved', 'retired'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
      </TableToolbar>
      <DataTable caption="Fee structures" columns={columns} rows={structures.data ?? []} loading={structures.isLoading} error={structures.error} onRetry={structures.refetch} paginate defaultPageSize={15}
        onRowClick={(row) => setEditing(row)}
        rowActions={(row) => [
          row.status === 'draft' && { label: 'Edit', icon: Pencil, onSelect: () => setEditing(row) },
          row.status === 'draft' && { label: 'Approve', icon: CheckCheck, onSelect: () => setConfirm({ kind: 'approve', row }) },
          row.status !== 'draft' && { label: 'New version', icon: Copy, onSelect: () => copy.mutate(row.id, { onSuccess: (created) => { toast.success('Draft copy created — edit and send for approval'); setEditing(created); }, onError: (error) => toast.error(error.message) }) },
          row.status === 'draft' && { label: 'Delete draft', icon: Trash2, danger: true, onSelect: () => setConfirm({ kind: 'delete', row }) },
        ].filter(Boolean)}
        empty={<EmptyState icon={Layers} title="No fee structures" description="Create one per programme and academic year." />} />
      <StructureDrawer structure={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog open={confirm?.kind === 'approve'} onOpenChange={(open) => !open && setConfirm(null)} intent="primary" title={`Approve ${confirm?.row.name}?`}
        description="Approved structures are used for billing and shown on the public fee page. Any older approved structure for the same programme, batch and year is retired. You cannot approve a structure you created."
        confirmLabel="Approve" loading={approve.isPending}
        onConfirm={() => approve.mutate({ id: confirm.row.id, version: confirm.row.version }, { onSuccess: () => { toast.success('Fee structure approved'); setConfirm(null); }, onError: (error) => { toast.error(error.message); setConfirm(null); } })} />
      <ConfirmDialog open={confirm?.kind === 'delete'} onOpenChange={(open) => !open && setConfirm(null)} title="Delete this draft?" description="Only drafts can be deleted." confirmLabel="Delete" loading={remove.isPending}
        onConfirm={() => remove.mutate(confirm.row.id, { onSuccess: () => { toast.success('Draft deleted'); setConfirm(null); }, onError: (error) => { toast.error(error.message); setConfirm(null); } })} />
    </TableCard>
  );
}

const yearNow = () => { const now = new Date(); const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1; return `${start}-${String(start + 1).slice(2)}`; };

function StructureDrawer({ structure, onClose }) {
  const lookups = useFinanceLookups();
  const heads = useFeeHeads();
  const save = useFinanceMutation(saveFeeStructure);
  const readOnly = structure?.id && structure.status !== 'draft';
  const [form, setForm] = useState(null);
  useEffect(() => {
    if (!structure) return;
    setForm({ programId: structure.programId ? String(structure.programId) : '', batchId: structure.batchId ? String(structure.batchId) : '', name: structure.name ?? '', basis: structure.basis ?? 'per_term',
      academicYearLabel: structure.academicYearLabel ?? yearNow(), lines: structure.lines?.map((line) => ({ feeHeadId: String(line.feeHeadId), amount: String(line.amount) })) ?? [{ feeHeadId: '', amount: '' }] });
  }, [structure]);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const setLine = (index, key, value) => setForm((current) => ({ ...current, lines: current.lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)) }));
  const headMap = useMemo(() => new Map((heads.data ?? []).map((head) => [String(head.id), head])), [heads.data]);
  const batches = (lookups.data?.batches ?? []).filter((batch) => String(batch.programId) === form?.programId);
  const total = form?.lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0) ?? 0;
  const oneTime = form?.lines.filter((line) => headMap.get(line.feeHeadId)?.isOneTime).reduce((sum, line) => sum + (Number(line.amount) || 0), 0) ?? 0;
  const program = (lookups.data?.programs ?? []).find((row) => String(row.id) === form?.programId);
  const submit = () => {
    const lines = form.lines.filter((line) => line.feeHeadId && Number(line.amount) > 0).map((line) => ({ feeHeadId: Number(line.feeHeadId), amount: Number(line.amount) }));
    const body = { id: structure.id, version: structure.version, programId: Number(form.programId), batchId: form.batchId ? Number(form.batchId) : null, basis: form.basis, academicYearLabel: form.academicYearLabel,
      name: form.name || `${program?.code ?? ''} fee structure ${form.academicYearLabel}`, lines };
    save.mutate(body, { onSuccess: () => { toast.success(structure.id ? 'Draft saved' : 'Saved as draft — a second person approves it'); onClose(); }, onError: (error) => toast.error(error.message) });
  };
  return (
    <Drawer open={Boolean(structure)} onOpenChange={(open) => !open && onClose()} title={structure?.id ? structure.name : 'New fee structure'} formTitle="Fee structure" formHint={readOnly ? `${structure.status} · read only` : 'Draft'}
      description={readOnly ? 'Approved structures cannot change. Use “New version” to start an edited copy.' : 'Lines marked one-time (admission, security) are billed only in a student’s first term.'}
      footer={!readOnly && <><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form?.programId || !form.lines.some((line) => line.feeHeadId && Number(line.amount) > 0)} onClick={submit}>Save draft</Button></>}>
      {form && (
        <fieldset disabled={readOnly} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Programme" required>{(field) => <Select id={field.id} value={form.programId} onChange={(event) => setForm({ ...form, programId: event.target.value, batchId: '' })}><option value="">Choose</option>{(lookups.data?.programs ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
            <Field label="Batch" helper="Leave empty to apply to every batch of the programme.">{(field) => <Select id={field.id} value={form.batchId} onChange={set('batchId')}><option value="">All batches</option>{batches.map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
            <Field label="Academic year" required helper="Fiscal year runs July to June, e.g. 2026-27.">{(field) => <Input id={field.id} value={form.academicYearLabel} onChange={set('academicYearLabel')} placeholder="2026-27" />}</Field>
            <Field label="Basis" required>{(field) => <Select id={field.id} value={form.basis} onChange={set('basis')}><option value="per_term">Per term (fixed semester fee)</option><option value="per_credit_hour">Per credit hour (tuition × registered credits)</option></Select>}</Field>
            <Field label="Name" className="sm:col-span-2" helper="Shown on the public fee page.">{(field) => <Input id={field.id} value={form.name} onChange={set('name')} placeholder={`${program?.code ?? 'BSCS'} fee structure ${form.academicYearLabel}`} />}</Field>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-700">Fee lines</p>
            <div className="overflow-hidden rounded-lg border border-ink-200">
              <table className="w-full text-[13px]">
                <thead className="bg-ink-50 text-left text-ink-500"><tr><th className="px-3 py-2 font-medium">Fee head</th><th className="w-44 px-3 py-2 text-right font-medium">{form.basis === 'per_credit_hour' ? 'Amount (tuition per credit)' : 'Amount (PKR)'}</th><th className="w-10" /></tr></thead>
                <tbody className="divide-y divide-ink-100">
                  {form.lines.map((line, index) => {
                    const head = headMap.get(line.feeHeadId);
                    return (
                      <tr key={index}>
                        <td className="px-3 py-1.5"><Select aria-label={`Fee head ${index + 1}`} value={line.feeHeadId} onChange={(event) => setLine(index, 'feeHeadId', event.target.value)}><option value="">Choose head</option>{(heads.data ?? []).filter((row) => !['LATE_FEE', 'CONCESSION', 'TAX_236I', 'FINE', 'PROCESSING'].includes(row.code)).map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>
                          {head && <span className="mt-1 flex gap-1.5">{head.isOneTime && <Badge intent="info">One-time</Badge>}{head.isRefundable && <Badge intent="brand">Refundable</Badge>}<Badge>GL {head.accountCode}</Badge></span>}</td>
                        <td className="px-3 py-1.5"><Input aria-label={`Amount ${index + 1}`} type="number" min="0" step="1" className="text-right" value={line.amount} onChange={(event) => setLine(index, 'amount', event.target.value)} /></td>
                        <td className="px-1">{!readOnly && form.lines.length > 1 && <Button variant="ghost" size="icon-sm" aria-label="Remove line" onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}><Trash2 /></Button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-ink-50 text-[13px]">
                  <tr><td className="px-3 py-2 text-ink-600">Each term (recurring)</td><td className="px-3 py-2 text-right tabular-nums">{rupees(total - oneTime)}</td><td /></tr>
                  <tr><td className="px-3 py-2 font-semibold text-ink-900">First term total</td><td className="px-3 py-2 text-right font-semibold tabular-nums">{rupees(total)}</td><td /></tr>
                </tfoot>
              </table>
            </div>
            {!readOnly && <Button variant="secondary" size="sm" className="mt-2" onClick={() => setForm({ ...form, lines: [...form.lines, { feeHeadId: '', amount: '' }] })}><Plus />Add line</Button>}
          </div>
          {structure?.id && <p className="text-[12.5px] text-ink-500">Created {formatDate(structure.createdAt)}{structure.createdByName ? ` by ${structure.createdByName}` : ''}{structure.approvedByName ? ` · approved by ${structure.approvedByName}` : ''}.</p>}
        </fieldset>
      )}
    </Drawer>
  );
}

function Heads() {
  const heads = useFeeHeads();
  const lookups = useFinanceLookups();
  const [editing, setEditing] = useState(null);
  const columns = [
    { key: 'code', header: 'Code', cell: (row) => <span className="font-mono text-[12.5px]">{row.code}</span> },
    { key: 'name', header: 'Name' },
    { key: 'accountCode', header: 'Posts to', cell: (row) => <span>{row.accountCode} <span className="text-ink-500">· {row.accountName}</span></span> },
    { key: 'flags', header: 'Type', cell: (row) => <span className="flex flex-wrap gap-1.5">{row.isOneTime && <Badge intent="info">One-time</Badge>}{row.isRefundable && <Badge intent="brand">Refundable</Badge>}{!row.isOneTime && !row.isRefundable && <span className="text-ink-400">Recurring</span>}</span> },
  ];
  return (
    <TableCard>
      <TableToolbar actions={<Button onClick={() => setEditing({})}><Plus className="size-4" />New fee head</Button>}><p className="text-[13px] text-ink-500">Every voucher line credits the account of its head; security deposits sit in a liability until refunded.</p></TableToolbar>
      <DataTable caption="Fee heads" columns={columns} rows={heads.data ?? []} loading={heads.isLoading} error={heads.error} onRetry={heads.refetch} onRowClick={setEditing} />
      <HeadDialog head={editing} accounts={(lookups.data?.accounts ?? []).filter((row) => row.isPostable)} onClose={() => setEditing(null)} />
    </TableCard>
  );
}

function HeadDialog({ head, accounts, onClose }) {
  const save = useFinanceMutation(saveFeeHead);
  const [form, setForm] = useState({});
  useEffect(() => { if (head) setForm({ code: head.code ?? '', name: head.name ?? '', glAccountId: head.glAccountId ? String(head.glAccountId) : '', refundable: Boolean(head.isRefundable), oneTime: Boolean(head.isOneTime), sortOrder: head.sortOrder ?? 0 }); }, [head]);
  const submit = () => save.mutate({ id: head.id, ...(head.id ? {} : { code: form.code }), name: form.name, glAccountId: Number(form.glAccountId), refundable: form.refundable, oneTime: form.oneTime, sortOrder: Number(form.sortOrder) || 0 },
    { onSuccess: () => { toast.success('Fee head saved'); onClose(); }, onError: (error) => toast.error(error.message) });
  return (
    <ActionDialog open={Boolean(head)} onOpenChange={(open) => !open && onClose()} title={head?.id ? `Edit ${head.code}` : 'New fee head'} description="Revenue heads post to a 4xxx account; deposits to a liability."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.name || !form.glAccountId || (!head?.id && !form.code)} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code ?? ''} disabled={Boolean(head?.id)} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="HOSTEL" />}</Field>
        <Field label="Name" required>{(field) => <Input id={field.id} value={form.name ?? ''} onChange={(event) => setForm({ ...form, name: event.target.value })} />}</Field>
        <Field label="Ledger account" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.glAccountId ?? ''} onChange={(event) => setForm({ ...form, glAccountId: event.target.value })}><option value="">Choose</option>{accounts.filter((row) => ['revenue', 'liability', 'expense'].includes(row.accountType)).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
        <Checkbox label="One-time (first term only)" checked={Boolean(form.oneTime)} onChange={(event) => setForm({ ...form, oneTime: event.target.checked })} />
        <Checkbox label="Refundable" checked={Boolean(form.refundable)} onChange={(event) => setForm({ ...form, refundable: event.target.checked })} />
      </div>
    </ActionDialog>
  );
}
