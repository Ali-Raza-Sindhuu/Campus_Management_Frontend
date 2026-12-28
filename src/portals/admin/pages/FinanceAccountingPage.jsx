import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageLink } from '@/shared/ui/PageLink';
import { toast } from 'sonner';
import { BookOpenCheck, CalendarRange, Landmark, Lock, LockOpen, Pencil, Plus, Target, Trash2, Undo2 } from 'lucide-react';
import { useLookupDepartments } from '@/features/academic/queries';
import { useAccounts, useCostCenters, useFinanceMutation, useFiscalYears, useJournal, useJournals } from '@/features/finance/queries';
import { createAccount, createFiscalYear, createJournal, deleteJournal, postJournal, reverseJournal, saveCostCenter, setPeriod } from '@/features/finance/api';
import { ActionDialog, Facts, Section, rupees, today } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, Drawer, EmptyState, Field, Input, PageHeader, SegmentedControl, Select, StatusBadge, Tabs, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const SOURCE = { invoice: 'Invoice', invoice_cancel: 'Invoice cancelled', payment: 'Receipt', payment_reversal: 'Receipt reversed', payroll_run: 'HR payroll', separation: 'HR final settlement', refund: 'Refund', bill: 'Vendor bill', bill_payment: 'Vendor payment', manual: 'Manual', reversal: 'Reversal', journal_reversal: 'Reversal' };

/** A-609 Accounting — docs/13 §10.0 F21–F22: journals (draft → posted by another person → reversed), chart of accounts, fiscal periods. */
export default function FinanceAccountingPage() {
  useDocumentTitle('Accounting');
  const [params, setParams] = useSearchParams();
  const set = (patch) => { const next = new URLSearchParams(params); Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key))); setParams(next, { replace: true }); };
  return (
    <div>
      <PageHeader title="Accounting" />
      <Tabs label="Accounting sections" value={params.get('tab') ?? 'journals'} onValueChange={(tab) => set({ tab, journal: '' })}
        tabs={[{ value: 'journals', label: 'Journals', content: <Journals openId={params.get('journal')} setOpen={(id) => set({ journal: id })} /> }, { value: 'accounts', label: 'Chart of accounts', content: <Accounts /> }, { value: 'periods', label: 'Fiscal years', content: <Periods /> }, { value: 'centers', label: 'Cost centres', content: <CostCenters /> }]} />
    </div>
  );
}

function Journals({ openId, setOpen }) {
  const [status, setStatus] = useState('');
  const journals = useJournals({ status: status || undefined });
  const [creating, setCreating] = useState(false);
  const columns = [
    { key: 'entryNo', header: 'Entry', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.entryNo}</span><span className="block text-[11.5px] text-ink-500">{formatDate(row.entryDate)} · {row.periodCode}</span></span> },
    { key: 'narration', header: 'Narration', cell: (row) => <span className="line-clamp-2 max-w-[28rem]">{row.narration}</span> },
    { key: 'sourceType', header: 'Source', cell: (row) => <Badge intent={['payroll_run', 'separation'].includes(row.sourceType) ? 'brand' : 'neutral'}>{SOURCE[row.sourceType ?? 'manual'] ?? humanize(row.sourceType)}</Badge> },
    { key: 'debitTotal', header: 'Amount', align: 'right', cell: (row) => <span className="tabular-nums">{rupees(row.debitTotal)}</span> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} />{row.postedByName && <span className="block text-[11.5px] text-ink-500">{row.postedByName}</span>}</span> },
  ];
  return (
    <TableCard>
      <TableToolbar actions={<Button can="finance.journals.create" onClick={() => setCreating(true)}><Plus className="size-4" />Manual journal</Button>}>
        <SegmentedControl label="Journal status" size="sm" value={status} onChange={setStatus} items={[{ value: '', label: 'All' }, { value: 'draft', label: 'Drafts' }, { value: 'posted', label: 'Posted' }, { value: 'reversed', label: 'Reversed' }]} />
      </TableToolbar>
      <DataTable caption="Journals" columns={columns} rows={journals.data ?? []} loading={journals.isLoading} error={journals.error} onRetry={journals.refetch} paginate defaultPageSize={20} onRowClick={(row) => setOpen(String(row.id))}
        empty={<EmptyState icon={BookOpenCheck} title="No journals" />} />
      <JournalDrawer id={openId} onClose={() => setOpen('')} />
      <JournalForm open={creating} onOpenChange={setCreating} />
    </TableCard>
  );
}

function JournalDrawer({ id, onClose }) {
  const journal = useJournal(id);
  const data = journal.data;
  const post = useFinanceMutation(postJournal);
  const remove = useFinanceMutation(deleteJournal);
  const reverse = useFinanceMutation(reverseJournal);
  const [reversing, setReversing] = useState(false);
  const [reason, setReason] = useState('');
  const debit = data?.lines.reduce((sum, line) => sum + Number(line.debit), 0) ?? 0;
  return (
    <Drawer open={Boolean(id)} onOpenChange={(value) => !value && onClose()} title={data?.entryNo ?? 'Journal'} size="preview" formTitle="Journal" formHint={data?.status}
      description={data ? `${formatDate(data.entryDate)} · ${data.periodCode} · ${SOURCE[data.sourceType] ?? humanize(data.sourceType)}` : undefined}
      footer={data && <>
        {data.status === 'draft' && data.sourceType === 'manual' && <Button variant="secondary" loading={remove.isPending} onClick={() => remove.mutate(data.id, { onSuccess: () => { toast.success('Draft deleted'); onClose(); }, onError: (error) => toast.error(error.message) })}><Trash2 className="size-4" />Delete draft</Button>}
        {data.status === 'posted' && <Button variant="secondary" onClick={() => setReversing(true)}><Undo2 className="size-4" />Reverse</Button>}
        {data.status === 'draft' && <Button loading={post.isPending} onClick={() => post.mutate(data.id, { onSuccess: () => toast.success('Journal posted'), onError: (error) => toast.error(error.message) })}><Landmark className="size-4" />Post</Button>}
      </>}>
      {data && (
        <div className="space-y-5">
          <p className="text-[14px] text-ink-800">{data.narration}</p>
          <Facts items={[['Created by', data.createdByName ?? 'System'], ['Posted by', data.postedByName ? `${data.postedByName} · ${formatDate(data.postedAt)}` : '—'], data.sourceType === 'payroll_run' && ['Source', <PageLink can="hr.payroll-runs.view" to={`/admin/hr/payroll/runs/${data.sourceId}`} className="text-brand-700 hover:underline">Payroll run #{data.sourceId}</PageLink>], data.sourceType === 'payment' && ['Source', <Link to={`/admin/finance/payments?open=${data.sourceId}`} className="text-brand-700 hover:underline">Receipt</Link>], ['invoice', 'invoice_cancel'].includes(data.sourceType) && ['Source', <Link to={`/admin/finance/invoices/${data.sourceId}`} className="text-brand-700 hover:underline">Invoice</Link>]]} />
          {data.status === 'draft' && <p className="rounded-lg bg-warning-50 px-3 py-2 text-[13px] text-warning-700">Posting needs someone other than {data.createdByName ?? 'its creator'}. Check the amounts against the source before posting.</p>}
          <table className="w-full text-[13px]">
            <thead className="border-b border-ink-200 text-left text-ink-500"><tr><th className="py-2 font-medium">Account</th><th className="py-2 font-medium">Memo</th><th className="py-2 text-right font-medium">Debit</th><th className="py-2 text-right font-medium">Credit</th></tr></thead>
            <tbody className="divide-y divide-ink-100">{data.lines.map((line) => <tr key={line.id}><td className="py-2"><span className="font-mono">{line.accountCode}</span> {line.accountName}</td><td className="py-2 text-ink-500">{line.memo}</td><td className="py-2 text-right tabular-nums">{Number(line.debit) ? rupees(line.debit) : ''}</td><td className="py-2 text-right tabular-nums">{Number(line.credit) ? rupees(line.credit) : ''}</td></tr>)}</tbody>
            <tfoot className="border-t-2 border-ink-200 font-semibold"><tr><td className="py-2" colSpan={2}>Total</td><td className="py-2 text-right tabular-nums">{rupees(debit)}</td><td className="py-2 text-right tabular-nums">{rupees(debit)}</td></tr></tfoot>
          </table>
        </div>
      )}
      <ActionDialog open={reversing} onOpenChange={setReversing} title="Reverse journal?" description="An opposite entry is posted today. The original stays."
        footer={<><Button variant="secondary" onClick={() => setReversing(false)}>Cancel</Button><Button variant="danger" loading={reverse.isPending} disabled={reason.trim().length < 5} onClick={() => reverse.mutate({ id: data.id, reason }, { onSuccess: () => { toast.success('Journal reversed'); setReversing(false); setReason(''); }, onError: (error) => toast.error(error.message) })}>Reverse</Button></>}>
        <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />}</Field>
      </ActionDialog>
    </Drawer>
  );
}

function JournalForm({ open, onOpenChange }) {
  const accounts = useAccounts();
  const postable = (accounts.data ?? []).filter((row) => row.isPostable && row.status === 'active');
  const centers = useCostCenters(); const openCenters = (centers.data ?? []).filter((row) => row.status === 'active');
  const blank = { accountId: '', debit: '', credit: '', memo: '', costCenterId: '' };
  const [form, setForm] = useState({ entryDate: today(), narration: '', lines: [blank, blank] });
  const save = useFinanceMutation(createJournal);
  const debit = form.lines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0);
  const credit = form.lines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0);
  const difference = Math.round((debit - credit) * 100) / 100;
  const lines = form.lines.filter((line) => line.accountId && (Number(line.debit) > 0 || Number(line.credit) > 0));
  const setLine = (index, key, value) => setForm({ ...form, lines: form.lines.map((line, i) => (i === index ? { ...line, [key]: value, ...(key === 'debit' && value ? { credit: '' } : key === 'credit' && value ? { debit: '' } : {}) } : line)) });
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Manual journal" formTitle="Journal" formHint="Saved as draft" size="wide" description="For adjustments, opening balances and expenses outside vendor bills. Another person posts it."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={save.isPending} disabled={difference !== 0 || lines.length < 2 || form.narration.trim().length < 3}
        onClick={() => save.mutate({ entryDate: form.entryDate, narration: form.narration, lines: lines.map((line) => ({ accountId: Number(line.accountId), debit: Number(line.debit) || 0, credit: Number(line.credit) || 0, memo: line.memo || undefined, costCenterId: line.costCenterId ? Number(line.costCenterId) : undefined })) }, { onSuccess: () => { toast.success('Journal saved as draft'); setForm({ entryDate: today(), narration: '', lines: [blank, blank] }); onOpenChange(false); }, onError: (error) => toast.error(error.message) })}>Save draft</Button></>}>
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <Field label="Date" required>{(field) => <Input id={field.id} type="date" value={form.entryDate} onChange={(event) => setForm({ ...form, entryDate: event.target.value })} />}</Field>
        <Field label="Narration" required>{(field) => <Input id={field.id} value={form.narration} onChange={(event) => setForm({ ...form, narration: event.target.value })} placeholder="e.g. Opening balance — HBL fee collection account" />}</Field>
      </div>
      <div className="mt-5 overflow-hidden rounded-lg border border-ink-200">
        <table className="w-full text-[13px]">
          <thead className="bg-ink-50 text-left text-ink-500"><tr><th className="px-3 py-2 font-medium">Account</th><th className="px-3 py-2 font-medium">Cost centre</th><th className="px-3 py-2 font-medium">Memo</th><th className="w-36 px-3 py-2 text-right font-medium">Debit</th><th className="w-36 px-3 py-2 text-right font-medium">Credit</th><th className="w-10" /></tr></thead>
          <tbody className="divide-y divide-ink-100">{form.lines.map((line, index) => (
            <tr key={index}>
              <td className="px-3 py-1.5"><Select aria-label={`Account ${index + 1}`} value={line.accountId} onChange={(event) => setLine(index, 'accountId', event.target.value)}><option value="">Choose account</option>{postable.map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select></td>
              <td className="px-3 py-1.5"><Select aria-label={`Cost centre ${index + 1}`} value={line.costCenterId} onChange={(event) => setLine(index, 'costCenterId', event.target.value)}><option value="">None</option>{openCenters.map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select></td>
              <td className="px-3 py-1.5"><Input aria-label={`Memo ${index + 1}`} value={line.memo} onChange={(event) => setLine(index, 'memo', event.target.value)} /></td>
              <td className="px-3 py-1.5"><Input aria-label={`Debit ${index + 1}`} type="number" min="0" className="text-right" value={line.debit} onChange={(event) => setLine(index, 'debit', event.target.value)} /></td>
              <td className="px-3 py-1.5"><Input aria-label={`Credit ${index + 1}`} type="number" min="0" className="text-right" value={line.credit} onChange={(event) => setLine(index, 'credit', event.target.value)} /></td>
              <td className="px-1">{form.lines.length > 2 && <Button variant="ghost" size="icon-sm" aria-label="Remove line" onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}><Trash2 /></Button>}</td>
            </tr>
          ))}</tbody>
          <tfoot className="bg-ink-50 font-semibold"><tr><td className="px-3 py-2" colSpan={3}>{difference === 0 ? <span className="text-success-700">Balanced</span> : <span className="text-danger-700">Difference {rupees(Math.abs(difference))}</span>}</td><td className="px-3 py-2 text-right tabular-nums">{rupees(debit)}</td><td className="px-3 py-2 text-right tabular-nums">{rupees(credit)}</td><td /></tr></tfoot>
        </table>
      </div>
      <Button variant="secondary" size="sm" className="mt-2" onClick={() => setForm({ ...form, lines: [...form.lines, blank] })}><Plus />Add line</Button>
    </Drawer>
  );
}

/** F28: who spends. Spent is the current fiscal year, read from the posted expense lines. */
function CostCenters() {
  const centers = useCostCenters();
  const [editing, setEditing] = useState(null);
  const columns = [
    { key: 'name', header: 'Cost centre', cell: (row) => <span><span className="block font-medium text-ink-900">{row.name}</span><span className="font-mono text-[11.5px] text-ink-500">{row.code}</span></span> },
    { key: 'departmentName', header: 'Department', cell: (row) => row.departmentName ?? '—' },
    { key: 'spent', header: 'Spent this year', align: 'right', cell: (row) => <span className="font-medium tabular-nums">{rupees(row.spent)}</span> },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button can="finance.accounts.create" onClick={() => setEditing({})}><Plus className="size-4" />New cost centre</Button></div>
      <TableCard>
        <DataTable caption="Cost centres" columns={columns} rows={centers.data ?? []} loading={centers.isLoading} error={centers.error} onRetry={centers.refetch}
          rowActions={(row) => [{ can: 'finance.accounts.update', label: 'Edit', icon: Pencil, onSelect: () => setEditing(row) }]}
          empty={<EmptyState icon={Target} title="No cost centres" description="Add one for each office that spends money." />} />
      </TableCard>
      {editing && <CostCenterDialog center={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CostCenterDialog({ center, onClose }) {
  const departments = useLookupDepartments(); const save = useFinanceMutation(saveCostCenter);
  const [form, setForm] = useState({ code: center.code ?? '', name: center.name ?? '', departmentId: center.departmentId ? String(center.departmentId) : '', status: center.status ?? 'active' });
  const errors = Object.fromEntries((save.error?.errors ?? []).map((row) => [row.path, row.message]));
  const submit = () => save.mutate({ id: center.id, code: form.code, name: form.name, departmentId: form.departmentId ? Number(form.departmentId) : null, status: form.status }, { onSuccess: () => { toast.success('Cost centre saved'); onClose(); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } });
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title={center.id ? 'Edit cost centre' : 'New cost centre'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={form.code.length < 2 || form.name.trim().length < 2} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required error={errors.code}>{(field) => <Input id={field.id} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="CC-LIB" maxLength={30} />}</Field>
        <Field label="Name" required error={errors.name}>{(field) => <Input id={field.id} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />}</Field>
        <Field label="Department">{(field) => <Select id={field.id} value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}><option value="">None</option>{(departments.data ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
        <div className="flex items-end pb-2"><Checkbox label="In use" checked={form.status === 'active'} onChange={(event) => setForm({ ...form, status: event.target.checked ? 'active' : 'inactive' })} /></div>
      </div>
    </ActionDialog>
  );
}

const TYPE_ORDER = ['asset', 'liability', 'equity', 'revenue', 'expense'];

function Accounts() {
  const accounts = useAccounts();
  const [adding, setAdding] = useState(false);
  const groups = useMemo(() => TYPE_ORDER.map((type) => ({ type, rows: (accounts.data ?? []).filter((row) => row.accountType === type) })), [accounts.data]);
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button can="finance.accounts.create" onClick={() => setAdding(true)}><Plus className="size-4" />New account</Button></div>
      <div className="grid gap-4 xl:grid-cols-2">
        {groups.map(({ type, rows }) => (
          <Section key={type} title={humanize(type)} description={`${plural(rows.filter((row) => row.isPostable).length, 'posting account')}`} bodyClassName="p-0">
            <table className="w-full text-[13px]"><tbody className="divide-y divide-ink-100">
              {rows.map((row) => <tr key={row.id} className={cn(!row.isPostable && 'bg-ink-50 font-semibold')}><td className={cn('py-2 pl-5 font-mono', row.parentId && 'pl-9')}>{row.code}</td><td className="py-2">{row.name}</td><td className="py-2 pr-5 text-right tabular-nums">{row.isPostable ? rupees(row.balance) : ''}</td></tr>)}
            </tbody></table>
          </Section>
        ))}
      </div>
      <AccountDialog open={adding} onOpenChange={setAdding} parents={(accounts.data ?? []).filter((row) => !row.isPostable)} />
    </div>
  );
}

function AccountDialog({ open, onOpenChange, parents }) {
  const save = useFinanceMutation(createAccount);
  const [form, setForm] = useState({ code: '', name: '', accountType: 'expense', parentId: '', isPostable: true });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="New ledger account" description="1 assets, 2 liabilities, 3 equity, 4 revenue, 5 expenses"
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={save.isPending} disabled={!/^\d{4,6}$/.test(form.code) || !form.name} onClick={() => save.mutate({ ...form, parentId: form.parentId ? Number(form.parentId) : undefined }, { onSuccess: () => { toast.success('Account created'); onOpenChange(false); }, onError: (error) => toast.error(error.message) })}>Create</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.replace(/\D/g, '') })} placeholder="5150" />}</Field>
        <Field label="Name" required>{(field) => <Input id={field.id} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />}</Field>
        <Field label="Type" required>{(field) => <Select id={field.id} value={form.accountType} onChange={(event) => setForm({ ...form, accountType: event.target.value, parentId: '' })}>{TYPE_ORDER.map((type) => <option key={type} value={type}>{humanize(type)}</option>)}</Select>}</Field>
        <Field label="Under">{(field) => <Select id={field.id} value={form.parentId} onChange={(event) => setForm({ ...form, parentId: event.target.value })}><option value="">Top level</option>{parents.filter((row) => row.accountType === form.accountType).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
        <Checkbox label="Posting account (not a heading)" checked={form.isPostable} onChange={(event) => setForm({ ...form, isPostable: event.target.checked })} />
      </div>
    </ActionDialog>
  );
}

function Periods() {
  const years = useFiscalYears();
  const period = useFinanceMutation(setPeriod);
  const [opening, setOpening] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3"><p className="text-[13px] text-ink-500">Pakistani fiscal year: 1 July – 30 June. Close a month once it is reconciled — nothing can post into a closed period, and a month with draft journals cannot close.</p><Button can="finance.accounts.create" onClick={() => setOpening(true)}><CalendarRange className="size-4" />Open fiscal year</Button></div>
      {(years.data ?? []).map((year) => (
        <Section key={year.id} title={year.code} description={`${formatDate(year.startsOn)} – ${formatDate(year.endsOn)}`} action={<StatusBadge status={year.status} />}>
          <ul className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
            {year.periods.map((row) => (
              <li key={row.id} className={cn('rounded-lg border p-3 text-[13px]', row.status === 'closed' ? 'border-ink-200 bg-ink-50' : 'border-ink-200')}>
                <p className="flex items-center justify-between font-semibold text-ink-900">{new Date(`${row.startsOn}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}{row.status === 'closed' ? <Lock className="size-3.5 text-ink-500" aria-label="Closed" /> : null}</p>
                <p className="mt-0.5 text-ink-500">{plural(row.journals, 'journal')}{row.drafts ? <span className="text-warning-700"> · {row.drafts} draft</span> : ''}</p>
                <Button can="finance.accounts.update" variant="ghost" size="sm" className="-ml-2 mt-1" disabled={period.isPending || (row.status === 'open' && row.drafts > 0)} onClick={() => period.mutate({ id: row.id, action: row.status === 'open' ? 'close' : 'open' }, { onSuccess: () => toast.success(row.status === 'open' ? 'Period closed' : 'Period reopened'), onError: (error) => toast.error(error.message) })}>
                  {row.status === 'open' ? <><Lock />Close</> : <><LockOpen />Reopen</>}</Button>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <YearDialog open={opening} onOpenChange={setOpening} />
    </div>
  );
}

function YearDialog({ open, onOpenChange }) {
  const save = useFinanceMutation(createFiscalYear);
  const year = new Date().getMonth() >= 6 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  const [form, setForm] = useState({ code: `FY${year}-${String(year + 1).slice(2)}`, startsOn: `${year}-07-01`, endsOn: `${year + 1}-06-30` });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Open fiscal year" description="Creates twelve monthly periods."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate(form, { onSuccess: () => { toast.success('Fiscal year opened'); onOpenChange(false); }, onError: (error) => toast.error(error.message) })}>Open</Button></>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />}</Field>
        <Field label="Starts" required>{(field) => <Input id={field.id} type="date" value={form.startsOn} onChange={(event) => setForm({ ...form, startsOn: event.target.value })} />}</Field>
        <Field label="Ends" required>{(field) => <Input id={field.id} type="date" value={form.endsOn} onChange={(event) => setForm({ ...form, endsOn: event.target.value })} />}</Field>
      </div>
    </ActionDialog>
  );
}
