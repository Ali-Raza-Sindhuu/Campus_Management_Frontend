import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { HandCoins, Printer, Search, ShieldAlert, UserRound } from 'lucide-react';
import { useFinanceMutation, usePayers, useStudentAccount } from '@/features/finance/queries';
import { saveStudentProfile } from '@/features/finance/api';
import { Facts, PrintVoucherMenu, Section, Tile, methodLabel, rupees, sourceLabel } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, EmptyState, Field, Input, PageHeader, QueryState, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import RecordPaymentDialog from './FinanceRecordPaymentDialog';

/** A-614 Student accounts — docs/13 §10.0: statement of account with running balance, open vouchers, holds, awards, 236I flag. */
export default function FinanceStudentAccountsPage() {
  useDocumentTitle('Student accounts');
  const [params, setParams] = useSearchParams();
  const studentId = params.get('student');
  const [term, setTerm] = useState('');
  const payers = usePayers(term);
  const students = (payers.data ?? []).filter((row) => row.payerType === 'student');
  return (
    <div className="space-y-5">
      <PageHeader title="Student accounts" description="Everything a student owes and has paid — term fees, Admissions challans, fines, refunds — as one statement with a running balance." />
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        <Input aria-label="Find a student" className="h-11 pl-9" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Find a student by name or registration number" autoComplete="off" />
        {term.length >= 2 && (
          <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-ink-200 bg-white shadow-overlay">
            {students.map((row) => <li key={row.id}><button type="button" className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[13px] hover:bg-ink-50" onClick={() => { setParams({ student: String(row.id) }); setTerm(''); }}><UserRound className="size-4 text-ink-400" aria-hidden="true" /><span><span className="font-medium text-ink-900">{row.name}</span> <span className="font-mono text-ink-500">{row.reference}</span> <span className="text-ink-500">· {row.programCode} {row.batchCode}</span></span></button></li>)}
            {!payers.isFetching && students.length === 0 && <li className="px-3 py-2.5 text-[13px] text-ink-500">No student matches “{term}”.</li>}
          </ul>
        )}
      </div>
      {studentId ? <Account id={studentId} /> : <EmptyState icon={UserRound} title="Choose a student" description="Search above, or open an account from a voucher, payment or the defaulters list." />}
    </div>
  );
}

function Account({ id }) {
  const account = useStudentAccount(id);
  return <QueryState query={account} loading={<Skeleton className="h-[560px] rounded-xl" />}>{(data) => <AccountBody data={data} />}</QueryState>;
}

function AccountBody({ data }) {
  const { student } = data;
  const [paying, setPaying] = useState(false);
  const statementColumns = [
    { key: 'date', header: 'Date', cell: (row) => formatDate(row.date) },
    { key: 'reference', header: 'Reference', cell: (row) => (row.kind === 'invoice'
      ? <Link to={`/admin/finance/invoices/${row.id}`} className="font-mono text-[12.5px] text-brand-700 hover:underline">{row.reference}</Link>
      : row.kind === 'payment' ? <Link to={`/admin/finance/payments?open=${row.id}`} className="font-mono text-[12.5px] text-brand-700 hover:underline">{row.reference}</Link>
        : <span className="font-mono text-[12.5px]">{row.reference}</span>) },
    { key: 'description', header: 'Description' },
    { key: 'debit', header: 'Charged', align: 'right', cell: (row) => (Number(row.debit) ? rupees(row.debit) : '') },
    { key: 'credit', header: 'Paid / credit', align: 'right', cell: (row) => (Number(row.credit) ? <span className="text-success-700">{rupees(row.credit)}</span> : '') },
    { key: 'balance', header: 'Balance', align: 'right', cell: (row) => <span className={cn('font-semibold tabular-nums', Number(row.balance) > 0 ? 'text-ink-900' : 'text-ink-500')}>{rupees(row.balance)}</span> },
  ];
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-ink-200 bg-white p-5">
        <div>
          <h2 className="text-xl font-semibold text-ink-900">{student.fullName}</h2>
          <p className="mt-0.5 text-[13px] text-ink-500"><span className="font-mono">{student.registrationNo}</span> · {student.programName} · {student.batchCode} · s/d/o {student.fatherName ?? '—'}</p>
          <div className="mt-2 flex flex-wrap gap-1.5"><StatusBadge status={student.status} />{data.holds.map((hold) => <Badge key={hold.id} intent="danger"><ShieldAlert className="size-3" />{hold.holdType} hold</Badge>)}{data.awards.filter((row) => row.status === 'active').map((row) => <Badge key={row.id} intent="success">{row.schemeName} · {row.valueType === 'percent' ? `${row.value}%` : rupees(row.value)}</Badge>)}</div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" asChild><a href={`/print/statement/${student.id}`} target="_blank" rel="noreferrer"><Printer className="size-4" />Print statement</a></Button>
          {data.vouchers.length > 0 && <Button onClick={() => setPaying(true)}><HandCoins className="size-4" />Record payment</Button>}
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Total charged" value={rupees(data.billed)} />
        <Tile label="Total received" value={rupees(data.received)} />
        <Tile label="Outstanding" value={rupees(data.outstanding)} tone={Number(data.outstanding) > 0 ? 'warn' : 'default'} foot={Number(data.overdue) ? `${rupees(data.overdue)} past due` : 'Nothing past due'} />
        <Tile label="Open vouchers" value={data.vouchers.length} foot={data.vouchers[0] ? `next due ${formatDate(data.vouchers[0].dueDate)}` : 'All paid'} />
      </div>
      {data.vouchers.length > 0 && (
        <Section title="Open vouchers" description="Print for the student, or record the stamped bank copy.">
          <ul className="divide-y divide-ink-100 text-[13px]">
            {data.vouchers.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span><span className="font-mono text-ink-900">{row.challanNo}</span> · {row.invoiceNo}{row.installments > 1 ? ` · instalment ${row.sequence}/${row.installments}` : ''}<span className="block text-ink-500">due {formatDate(row.dueDate)} · valid to {formatDate(row.validUntil)}</span></span>
                <span className="flex items-center gap-3"><span className="font-semibold tabular-nums">{rupees(Number(row.amount) - Number(row.paid))}</span><StatusBadge status={row.status} /><PrintVoucherMenu voucherNo={row.challanNo} size="sm" label="Print" /></span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <TableCard>
        <div className="border-b border-ink-200 px-5 py-3.5"><h3 className="text-[14.5px] font-semibold text-ink-900">Statement of account</h3><p className="text-[12.5px] text-ink-500">Charges (invoices, fines) and credits (payments, refund reversals) in date order.</p></div>
        <DataTable caption="Statement of account" columns={statementColumns} rows={data.statement.map((row, index) => ({ ...row, key: `${row.kind}-${row.id}-${index}` }))} rowKey="key"
          empty={<p className="p-5 text-sm text-ink-500">No charges yet.</p>} />
      </TableCard>
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Invoices">
          <ul className="divide-y divide-ink-100 text-[13px]">{data.invoices.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><Link to={`/admin/finance/invoices/${row.id}`} className="text-brand-700 hover:underline"><span className="font-mono">{row.invoiceNo}</span> · {sourceLabel(row.sourceType)} {row.termCode ?? ''}</Link><span className="flex items-center gap-2"><span className="tabular-nums">{rupees(row.total)}</span><StatusBadge status={row.status} /></span></li>)}</ul>
          {data.refunds.length > 0 && <ul className="mt-3 border-t border-ink-100 pt-2 text-[13px]">{data.refunds.map((row) => <li key={row.id} className="flex justify-between py-1"><span>Refund · {row.invoiceNo}</span><span className="flex items-center gap-2">{rupees(row.amount)}<StatusBadge status={row.status} /></span></li>)}</ul>}
        </Section>
        <Section title="Receipts">
          <ul className="divide-y divide-ink-100 text-[13px]">{data.payments.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><span><span className="font-mono">{row.receiptNo}</span> · {formatDate(row.paidOn)} · {methodLabel(row.method)}</span><span className="flex items-center gap-2"><span className="tabular-nums">{rupees(row.amount)}</span><StatusBadge status={row.status} />{row.status === 'verified' && <a href={`/print/receipt/${row.id}`} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline" aria-label={`Print ${row.receiptNo}`}><Printer className="size-4" /></a>}</span></li>)}</ul>
          {data.payments.length === 0 && <p className="text-sm text-ink-500">No receipts.</p>}
        </Section>
      </div>
      <ProfileSection student={student} />
      <RecordPaymentDialog open={paying} onOpenChange={setPaying} preset={{ payerType: 'student', payerId: student.id, name: student.fullName, reference: student.registrationNo }} />
    </div>
  );
}

function ProfileSection({ student }) {
  const save = useFinanceMutation(saveStudentProfile);
  const [form, setForm] = useState({ guardianAtl: student.guardianAtl, guardianNtn: student.guardianNtn ?? '', notes: student.financeNotes ?? '' });
  useEffect(() => setForm({ guardianAtl: student.guardianAtl, guardianNtn: student.guardianNtn ?? '', notes: student.financeNotes ?? '' }), [student]);
  return (
    <Section title="Tax and notes" description="236I advance tax is skipped for guardians on FBR’s Active Taxpayers List. Applies to vouchers issued after saving."
      action={<Button size="sm" loading={save.isPending} onClick={() => save.mutate({ id: student.id, guardianAtl: form.guardianAtl, guardianNtn: form.guardianNtn || undefined, notes: form.notes || undefined }, { onSuccess: () => toast.success('Account details saved'), onError: (error) => toast.error(error.message) })}>Save</Button>}>
      <div className="grid gap-4 md:grid-cols-[auto_14rem_1fr] md:items-start">
        <Checkbox className="md:mt-7" label="Guardian is on the ATL" checked={form.guardianAtl} onChange={(event) => setForm({ ...form, guardianAtl: event.target.checked })} />
        <Field label="Guardian NTN / CNIC">{(field) => <Input id={field.id} value={form.guardianNtn} onChange={(event) => setForm({ ...form, guardianNtn: event.target.value })} />}</Field>
        <Field label="Finance notes" helper="Visible to Finance staff only.">{(field) => <Textarea id={field.id} rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />}</Field>
      </div>
      <Facts className="mt-4 sm:grid-cols-3" items={[['Programme', student.programCode], ['Batch', student.batchCode], ['Application', student.applicationId ? `#${student.applicationId}` : '—']]} />
    </Section>
  );
}
