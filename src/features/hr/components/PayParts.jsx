import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { createSalaryPart, endSalaryPart, fetchEmployeeParts, giveSalaryPart, updateSalaryPart } from '@/features/hr/api';
import { ActionDialog, rupees, today } from '@/features/hr/components/HrUi';
import { useHrMutation } from '@/features/hr/queries';
import { Badge, Button, Dialog, EmptyState, Field, Input, Select, Skeleton } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { formatDate } from '@/shared/lib/format';

/** Parts of a salary — docs/13 §11.0 HR21: the list (A-710b) and the extra parts of one person. */

const errorsOf = (error) => Object.fromEntries((error?.errors ?? []).map((item) => [item.path, item.message]));
const fail = (error) => { if (!error.errors?.length) toast.error(error.message); };
const amountWord = (part) => (part.calculation === 'percent' ? `${Number(part.amount)}% of basic` : rupees(part.amount));
const KindBadge = ({ kind }) => <Badge intent={kind === 'deduction' ? 'danger' : 'success'}>{kind === 'deduction' ? 'Deduction' : 'Allowance'}</Badge>;

export function SalaryParts({ parts, canAdd, canEdit, onOpen }) {
  const columns = [
    { key: 'code', header: 'Code', cell: (row) => <span className="font-mono text-[13px] font-semibold text-ink-900">{row.code}</span> },
    { key: 'name', header: 'Name' },
    { key: 'componentType', header: 'Kind', cell: (row) => <KindBadge kind={row.componentType} /> },
    { key: 'calculation', header: 'Counted as', cell: (row) => (row.calculation === 'percent' ? 'Percent of basic' : 'Fixed amount') },
    { key: 'taxable', header: 'Tax', cell: (row) => (row.componentType === 'deduction' ? '—' : row.taxable ? 'Taxed' : 'Tax free') },
    { key: 'status', header: 'In use', cell: (row) => (row.status === 'active' ? 'Yes' : <span className="text-ink-500">No</span>) },
    ...(canEdit ? [{ key: 'edit', header: '', cell: (row) => <Button size="sm" variant="ghost" onClick={() => onOpen(row)}>Edit</Button> }] : []),
  ];
  return (
    <TableCard>
      {canAdd && <div className="flex justify-end border-b border-ink-100 px-5 py-3"><Button size="sm" onClick={() => onOpen(null)}><Plus className="size-4" />Add salary part</Button></div>}
      <DataTable caption="Salary parts" columns={columns} rows={parts} />
    </TableCard>
  );
}

export function SalaryPartDialog({ part, onClose }) {
  const [form, setForm] = useState(part ? { name: part.name, taxable: Boolean(part.taxable), defaultAmount: String(Number(part.defaultAmount)), status: part.status, componentType: part.componentType, calculation: part.calculation }
    : { code: '', name: '', componentType: 'allowance', calculation: 'fixed', taxable: true, defaultAmount: '' });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const save = useHrMutation(part ? (body) => updateSalaryPart(part.id, body) : createSalaryPart);
  const errors = errorsOf(save.error);
  const body = () => { const { code, componentType, calculation, status, ...rest } = form; const amount = { ...rest, defaultAmount: Number(form.defaultAmount || 0) }; return part ? { ...amount, status } : { ...amount, code, componentType, calculation }; };
  const percent = form.calculation === 'percent';
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title={part ? `Edit ${part.code}` : 'Add salary part'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate(body(), { onSuccess: () => { toast.success('Salary part saved'); onClose(); }, onError: fail })}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {!part && <Field label="Code" required error={errors.code}>{(field) => <Input {...field} value={form.code} onChange={set('code')} placeholder="PHONE" maxLength={30} />}</Field>}
        <Field label="Name" required error={errors.name} className={part ? 'sm:col-span-2' : undefined}>{(field) => <Input {...field} value={form.name} onChange={set('name')} placeholder="Phone allowance" maxLength={120} />}</Field>
        {!part && <Field label="Kind">{(field) => <Select {...field} value={form.componentType} onChange={set('componentType')}><option value="allowance">Allowance (added)</option><option value="deduction">Deduction (taken off)</option></Select>}</Field>}
        {!part && <Field label="Counted as">{(field) => <Select {...field} value={form.calculation} onChange={set('calculation')}><option value="fixed">Fixed amount</option><option value="percent">Percent of basic pay</option></Select>}</Field>}
        <Field label={percent ? 'Usual percent' : 'Usual amount (PKR)'} error={errors.defaultAmount}>{(field) => <Input {...field} inputMode="decimal" value={form.defaultAmount} onChange={set('defaultAmount')} />}</Field>
        {form.componentType === 'allowance' && <Field label="Income tax">{(field) => <Select {...field} value={form.taxable ? 'yes' : 'no'} onChange={(event) => setForm({ ...form, taxable: event.target.value === 'yes' })}><option value="yes">Taxed</option><option value="no">Tax free</option></Select>}</Field>}
        {part && <Field label="In use">{(field) => <Select {...field} value={form.status} onChange={set('status')}><option value="active">Yes</option><option value="inactive">No</option></Select>}</Field>}
      </div>
    </ActionDialog>
  );
}

/** What one person gets now, with one more part or a last day. */
export function EmployeePartsDialog({ employee, parts, canAdd, canEnd, onClose }) {
  const query = useQuery({ queryKey: ['admin', 'hr', 'salary-parts', employee.id], queryFn: ({ signal }) => fetchEmployeeParts(employee.id, signal) });
  const [form, setForm] = useState({ componentId: '', amount: '', startsOn: today(), endsOn: '' });
  const [ending, setEnding] = useState(null);
  const give = useHrMutation(giveSalaryPart); const end = useHrMutation(endSalaryPart);
  const errors = errorsOf(give.error); const endErrors = errorsOf(end.error);
  const chosen = parts.find((row) => String(row.id) === String(form.componentId));
  const pick = (event) => { const next = parts.find((row) => String(row.id) === event.target.value); setForm({ ...form, componentId: event.target.value, amount: Number(next?.defaultAmount) ? String(Number(next.defaultAmount)) : '' }); };
  const add = () => give.mutate({ employeeId: Number(employee.id), componentId: Number(form.componentId), amount: Number(form.amount || 0), startsOn: form.startsOn, endsOn: form.endsOn || null },
    { onSuccess: () => { toast.success('Added to the salary'); setForm({ componentId: '', amount: '', startsOn: today(), endsOn: '' }); }, onError: fail });
  const stop = () => end.mutate(ending, { onSuccess: () => { toast.success('Last day saved'); setEnding(null); }, onError: fail });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Salary of ${employee.fullName}`} className="max-w-2xl">
      {query.isLoading ? <Skeleton className="h-40" /> : query.error ? <p className="text-[14px] text-danger-700">{query.error.message}</p> : !query.data.length ? <EmptyState title="No salary yet" description="Apply a pay package first." /> : (
        <ul className="divide-y divide-ink-100 border-y border-ink-100">
          {query.data.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-[13.5px]">
              <span className="min-w-40 flex-1 text-ink-900">{row.name}{row.endsOn && <span className="block text-[12.5px] text-ink-500">until {formatDate(row.endsOn)}</span>}</span>
              <KindBadge kind={row.componentType} />
              <span className="w-32 text-right font-medium tabular-nums text-ink-900">{amountWord(row)}</span>
              {canEnd && row.code !== 'BASIC' && ending?.id !== row.id && <Button size="sm" variant="ghost" onClick={() => { end.reset(); setEnding({ id: row.id, endsOn: today() }); }}>End</Button>}
              {ending?.id === row.id && (
                <div className="flex w-full flex-wrap items-end gap-2">
                  <Field label="Last day" error={endErrors.endsOn} className="w-44">{(field) => <Input {...field} type="date" value={ending.endsOn} onChange={(event) => setEnding({ ...ending, endsOn: event.target.value })} />}</Field>
                  <Button size="sm" loading={end.isPending} onClick={stop}>Save last day</Button><Button size="sm" variant="ghost" onClick={() => setEnding(null)}>Cancel</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {canAdd && query.data?.length > 0 && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Add a part" error={errors.componentId}>{(field) => <Select {...field} value={form.componentId} onChange={pick}><option value="">Choose</option>{parts.filter((row) => row.status === 'active' && row.code !== 'BASIC').map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
          <Field label={chosen?.calculation === 'percent' ? 'Percent of basic' : 'Amount a month (PKR)'} error={errors.amount}>{(field) => <Input {...field} inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />}</Field>
          <Field label="From" error={errors.startsOn}>{(field) => <Input {...field} type="date" value={form.startsOn} onChange={(event) => setForm({ ...form, startsOn: event.target.value })} />}</Field>
          <Field label="Until (optional)" error={errors.endsOn}>{(field) => <Input {...field} type="date" value={form.endsOn} onChange={(event) => setForm({ ...form, endsOn: event.target.value })} />}</Field>
          <div className="flex justify-end sm:col-span-2"><Button loading={give.isPending} disabled={!form.componentId} onClick={add}>Add to salary</Button></div>
        </div>
      )}
    </Dialog>
  );
}
