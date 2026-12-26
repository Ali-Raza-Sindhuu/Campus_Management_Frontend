import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { FilePlus2, Gavel, ShieldOff } from 'lucide-react';
import { useFinanceLookups, useFinanceMutation, useFines, usePayers } from '@/features/finance/queries';
import { createFine, invoiceFine, waiveFine } from '@/features/finance/api';
import { ActionDialog, Money, PayerCell, today } from '@/features/finance/components/FinanceUi';
import { Button, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize, formatMoney } from '@/shared/lib/format';

/** A-607 Fines — docs/13 §10.0 F16: record → voucher (FINE head) or waive by another person. */
export default function FinanceFinesPage() {
  useDocumentTitle('Fines');
  const fines = useFines();
  const [adding, setAdding] = useState(false);
  const [acting, setActing] = useState(null);
  const columns = [
    { key: 'fullName', header: 'Student', cell: (row) => <PayerCell payerType="student" payerId={row.studentId} name={row.fullName} reference={row.registrationNo} hint={row.programCode} /> },
    { key: 'fineType', header: 'Type', cell: (row) => humanize(row.fineType) },
    { key: 'reason', header: 'Reason', cell: (row) => <span className="line-clamp-2 max-w-80 text-[12.5px] text-ink-600">{row.reason}</span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} /> },
    { key: 'createdAt', header: 'Recorded', cell: (row) => <span className="text-[12.5px]">{formatDate(row.createdAt)}<span className="block text-ink-500">{row.createdByName}</span></span> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status === 'invoiced' ? 'issued' : row.status === 'waived' ? 'void' : row.status} label={humanize(row.status)} />{row.invoiceNo && <Link to={`/admin/finance/invoices/${row.invoiceId}`} onClick={(event) => event.stopPropagation()} className="mt-0.5 block font-mono text-[11.5px] text-brand-700 hover:underline">{row.invoiceNo}</Link>}{row.waivedByName && <span className="block text-[11.5px] text-ink-500">by {row.waivedByName}</span>}</span> },
  ];
  return (
    <div>
      <PageHeader title="Fines" description="Library, discipline, hostel and other fines. Issue a voucher to collect, or waive with a reason — the person who recorded a fine cannot waive it."
        actions={<Button onClick={() => setAdding(true)}><Gavel className="size-4" />Record fine</Button>} />
      <TableCard className="mt-6">
        <DataTable caption="Fines" columns={columns} rows={fines.data ?? []} loading={fines.isLoading} error={fines.error} onRetry={fines.refetch} paginate
          rowActions={(row) => row.status === 'pending' && [{ label: 'Issue voucher', icon: FilePlus2, onSelect: () => setActing({ row, action: 'invoice' }) }, { label: 'Waive', icon: ShieldOff, danger: true, onSelect: () => setActing({ row, action: 'waive' }) }]}
          empty={<EmptyState icon={Gavel} title="No fines" description="Fines recorded by the library, hostel or discipline office appear here." />} />
      </TableCard>
      <AddFineDialog open={adding} onOpenChange={setAdding} />
      <FineActionDialog acting={acting} onClose={() => setActing(null)} />
    </div>
  );
}

function AddFineDialog({ open, onOpenChange }) {
  const [term, setTerm] = useState('');
  const payers = usePayers(term);
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState({ type: 'library', amount: '', reason: '' });
  const save = useFinanceMutation(createFine);
  const close = () => { setStudent(null); setTerm(''); setForm({ type: 'library', amount: '', reason: '' }); onOpenChange(false); };
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="Record fine"
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} disabled={!student || !(Number(form.amount) > 0) || form.reason.trim().length < 4}
        onClick={() => save.mutate({ studentId: student.id, type: form.type, amount: Number(form.amount), reason: form.reason }, { onSuccess: () => { toast.success('Fine recorded'); close(); }, onError: (error) => toast.error(error.message) })}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {student ? <div className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-[13px] sm:col-span-2"><span><span className="font-semibold">{student.name}</span> · <span className="font-mono">{student.reference}</span></span><Button variant="ghost" size="sm" onClick={() => setStudent(null)}>Change</Button></div> : (
          <Field label="Student" required className="sm:col-span-2">{(field) => <div><Input id={field.id} value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Name or registration number" autoComplete="off" />
            {term.length >= 2 && <ul className="mt-1 rounded-lg border border-ink-200">{(payers.data ?? []).filter((row) => row.payerType === 'student').map((row) => <li key={row.id}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => setStudent(row)}>{row.name} <span className="font-mono text-ink-500">{row.reference}</span></button></li>)}</ul>}</div>}</Field>
        )}
        <Field label="Type" required>{(field) => <Select id={field.id} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{['library', 'discipline', 'hostel', 'late_fee', 'other'].map((value) => <option key={value} value={value}>{humanize(value)}</option>)}</Select>}</Field>
        <Field label="Amount (PKR)" required>{(field) => <Input id={field.id} type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />}</Field>
        <Field label="Reason" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />}</Field>
      </div>
    </ActionDialog>
  );
}

function FineActionDialog({ acting, onClose }) {
  const lookups = useFinanceLookups();
  const waive = useFinanceMutation(waiveFine);
  const invoice = useFinanceMutation(invoiceFine);
  const [reason, setReason] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [termId, setTermId] = useState('');
  const row = acting?.row;
  const done = (message) => { toast.success(message); setReason(''); setDueDate(''); onClose(); };
  if (acting?.action === 'invoice') return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title="Issue fine voucher" description={`${row.fullName} · ${formatMoney(Number(row.amount))} · ${humanize(row.fineType)}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={invoice.isPending} disabled={!dueDate} onClick={() => invoice.mutate({ id: row.id, dueDate, termId: termId ? Number(termId) : undefined }, { onSuccess: () => done('Fine voucher issued'), onError: (error) => toast.error(error.message) })}>Issue voucher</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Due date" required>{(field) => <Input id={field.id} type="date" min={today()} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />}</Field>
        <Field label="Term">{(field) => <Select id={field.id} value={termId} onChange={(event) => setTermId(event.target.value)}><option value="">None</option>{(lookups.data?.terms ?? []).map((term) => <option key={term.id} value={String(term.id)}>{term.code}</option>)}</Select>}</Field>
      </div>
    </ActionDialog>
  );
  return (
    <ActionDialog open={acting?.action === 'waive'} onOpenChange={(value) => !value && onClose()} title="Waive fine?" description={row ? `${row.fullName} · ${formatMoney(Number(row.amount))}. Recorded by ${row.createdByName} — someone else must waive it.` : undefined}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" loading={waive.isPending} disabled={reason.trim().length < 5} onClick={() => waive.mutate({ id: row.id, reason }, { onSuccess: () => done('Fine waived'), onError: (error) => toast.error(error.message) })}>Waive</Button></>}>
      <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />}</Field>
    </ActionDialog>
  );
}
