import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Ban, CalendarClock, HandCoins, Split, Undo2 } from 'lucide-react';
import { useFinanceMutation, useInvoice } from '@/features/finance/queries';
import { cancelInvoice, reissueVoucher, splitInstallments } from '@/features/finance/api';
import { ActionDialog, Facts, Money, PrintVoucherMenu, Section, Tile, methodLabel, rupees, sourceLabel, today } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Field, Input, PageHeader, QueryState, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, RowActions, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime, humanize, plural } from '@/shared/lib/format';
import RecordPaymentDialog from './FinanceRecordPaymentDialog';
import { RefundRequestDialog } from './FinanceRefundsPage';

/** A-603d Invoice detail — docs/13 §10.0: lines with concessions, vouchers/instalments, payments, journals, activity. */
export default function FinanceInvoicePage() {
  const { id } = useParams();
  const invoice = useInvoice(id);
  useDocumentTitle(invoice.data?.invoiceNo ?? 'Invoice');
  return <QueryState query={invoice} loading={<Skeleton className="h-[640px] rounded-xl" />}>{(data) => <Invoice invoice={data} />}</QueryState>;
}

function Invoice({ invoice }) {
  const [dialog, setDialog] = useState(null);
  const live = invoice.vouchers.filter((row) => !['void'].includes(row.status));
  const open = live.find((row) => ['unpaid', 'partially_paid', 'overdue', 'expired'].includes(row.status));
  const canSplit = Number(invoice.paid) === 0 && ['issued', 'overdue'].includes(invoice.status) && live.length === 1;
  const canCancel = ['issued', 'overdue'].includes(invoice.status) && Number(invoice.paid) === 0;
  const canRefund = invoice.payerType === 'student' && Number(invoice.paid) > 0 && !invoice.refunds.some((row) => ['requested', 'approved'].includes(row.status));
  const charges = invoice.lines.filter((line) => Number(line.amount) > 0);
  const concessions = invoice.lines.filter((line) => Number(line.amount) < 0);
  const voucherColumns = [
    { key: 'challanNo', header: 'Consumer no.', cell: (row) => <span className="font-mono text-[12.5px]">{row.challanNo}</span> },
    { key: 'sequence', header: 'Instalment', cell: (row) => (row.installments > 1 ? `${row.sequence} of ${row.installments}` : 'Full') },
    { key: 'dueDate', header: 'Due', cell: (row) => <span>{formatDate(row.dueDate)}<span className="block text-[11.5px] text-ink-500">valid to {formatDate(row.validUntil)}</span></span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} sub={Number(row.paid) ? `${rupees(row.paid)} paid` : undefined} /> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} />{row.replacedById && <span className="block text-[11.5px] text-ink-500">replaced</span>}</span> },
    { key: 'print', header: <span className="sr-only">Print</span>, cell: (row) => row.status !== 'void' && <PrintVoucherMenu voucherNo={row.challanNo} label="Print" size="sm" variant="ghost" /> },
  ];
  const paymentColumns = [
    { key: 'receiptNo', header: 'Receipt', cell: (row) => <Link to={`/admin/finance/payments?open=${row.id}`} className="font-mono text-[12.5px] text-brand-700 hover:underline">{row.receiptNo}</Link> },
    { key: 'paidOn', header: 'Paid on', cell: (row) => formatDate(row.paidOn) },
    { key: 'method', header: 'Method', cell: (row) => <span>{methodLabel(row.method)}<span className="block font-mono text-[11.5px] text-ink-500">{row.bankReference}</span></span> },
    { key: 'allocated', header: 'Applied', align: 'right', cell: (row) => <Money value={row.allocated} sub={Number(row.lateFee) ? `+ late fee ${rupees(row.lateFee)}` : undefined} /> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} /><span className="block text-[11.5px] text-ink-500">{row.recordedByName}{row.verifiedByName ? ` → ${row.verifiedByName}` : ''}</span></span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title={invoice.invoiceNo} badge={<StatusBadge status={invoice.status} />} breadcrumbs={[{ label: 'Vouchers & invoices', to: '/admin/finance/invoices' }]}
        description={`${sourceLabel(invoice.sourceType)}${invoice.termName ? ` · ${invoice.termName}` : ''} · issued ${formatDate(invoice.issueDate)}, due ${formatDate(invoice.dueDate)}`}
        actions={<>
          {open && <PrintVoucherMenu voucherNo={open.challanNo} />}
          {open && <Button variant="secondary" onClick={() => setDialog('pay')}><HandCoins className="size-4" />Record payment</Button>}
          {(canSplit || open || canCancel || canRefund) && <RowActions label="More invoice actions" items={[
            canSplit && { label: 'Split into instalments', icon: Split, onSelect: () => setDialog('split') },
            open && { label: 'Reissue voucher (new due date)', icon: CalendarClock, onSelect: () => setDialog('reissue') },
            canRefund && { label: 'Request refund', icon: Undo2, onSelect: () => setDialog('refund') },
            canCancel && { label: 'Cancel invoice', icon: Ban, danger: true, onSelect: () => setDialog('cancel') },
          ].filter(Boolean)} />}
        </>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Total" value={rupees(invoice.total)} foot={concessions.length ? `after ${rupees(-concessions.reduce((sum, line) => sum + Number(line.amount), 0))} concession` : 'No concession'} />
        <Tile label="Paid" value={rupees(invoice.paid)} foot={`${plural(invoice.payments.filter((row) => row.status === 'verified').length, 'verified receipt')}`} />
        <Tile label="Balance" value={rupees(invoice.balance)} tone={invoice.status === 'overdue' ? 'warn' : 'default'} foot={invoice.status === 'overdue' ? 'Past due — late fee applies' : invoice.status === 'cancelled' ? invoice.cancelReason : `Due ${formatDate(invoice.dueDate)}`} />
        <Tile label="Vouchers" value={live.length} foot={live.length > 1 ? 'Instalment plan' : 'Single voucher'} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <Section title="Charges" description={invoice.feeStructureName ? `From ${invoice.feeStructureName}` : invoice.notes}>
          <table className="w-full text-[13.5px]">
            <tbody className="divide-y divide-ink-100">
              {charges.map((line) => <tr key={line.id}><td className="py-2 text-ink-800">{line.description} {line.feeHeadCode === 'LATE_FEE' && <Badge intent="warning">Late fee</Badge>}{line.feeHeadCode === 'TAX_236I' && <Badge intent="warning">236I</Badge>}</td><td className="py-2 text-right tabular-nums text-ink-900">{rupees(line.amount)}</td></tr>)}
              {concessions.map((line) => <tr key={line.id}><td className="py-2 text-success-700">{line.description}</td><td className="py-2 text-right tabular-nums text-success-700">−{rupees(-line.amount)}</td></tr>)}
            </tbody>
            <tfoot><tr className="border-t-2 border-ink-200 font-semibold"><td className="pt-2.5 text-ink-900">Total</td><td className="pt-2.5 text-right tabular-nums">{rupees(invoice.total)}</td></tr></tfoot>
          </table>
        </Section>
        <Section title="Payer">
          <Facts className="sm:grid-cols-1" items={[
            ['Name', invoice.payerType === 'student' ? <Link to={`/admin/finance/accounts?student=${invoice.payerId}`} className="text-brand-700 hover:underline">{invoice.payerName}</Link> : invoice.payerName],
            [invoice.payerType === 'student' ? 'Registration no.' : 'Application no.', <span className="font-mono">{invoice.payerReference}</span>],
            invoice.programCode && ['Programme', `${invoice.programCode}${invoice.batchCode ? ` · ${invoice.batchCode}` : ''}`],
            invoice.admissionChallan && ['Admissions challan', `${invoice.admissionChallan.challanNo} (${invoice.admissionChallan.status})`],
            ['Issued by', invoice.createdByName ?? 'System'],
          ]} />
        </Section>
      </div>
      <TableCard><div className="border-b border-ink-200 px-5 py-3.5"><h3 className="text-[14.5px] font-semibold text-ink-900">Vouchers</h3></div><DataTable caption="Vouchers" columns={voucherColumns} rows={invoice.vouchers} /></TableCard>
      <TableCard><div className="border-b border-ink-200 px-5 py-3.5"><h3 className="text-[14.5px] font-semibold text-ink-900">Payments</h3></div><DataTable caption="Payments" columns={paymentColumns} rows={invoice.payments} empty={<p className="p-5 text-sm text-ink-500">No payments yet.</p>} /></TableCard>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Ledger" description="Accrual journals posted automatically.">
          <ul className="divide-y divide-ink-100 text-[13px]">{invoice.journals.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><Link to={`/admin/finance/accounting?journal=${row.id}`} className="min-w-0 truncate text-brand-700 hover:underline"><span className="font-mono">{row.entryNo}</span> · {row.narration}</Link><StatusBadge status={row.status} /></li>)}</ul>
          {invoice.refunds.length > 0 && <ul className="mt-3 border-t border-ink-100 pt-3 text-[13px]">{invoice.refunds.map((row) => <li key={row.id}>Refund {rupees(row.amount)} · <StatusBadge status={row.status} /></li>)}</ul>}
        </Section>
        <Section title="Activity">
          <ol className="space-y-2 text-[13px]">
            {invoice.activity.map((row, index) => <li key={index} className="flex gap-3"><span className="w-36 shrink-0 text-ink-500">{formatDateTime(row.createdAt)}</span><span className="text-ink-800">{humanize(row.action)} · {row.userName ?? 'System'}</span></li>)}
            <li className="flex gap-3"><span className="w-36 shrink-0 text-ink-500">{formatDateTime(invoice.createdAt)}</span><span className="text-ink-800">Issued · {invoice.createdByName ?? 'System'}</span></li>
          </ol>
        </Section>
      </div>
      <SplitDialog open={dialog === 'split'} onClose={() => setDialog(null)} invoice={invoice} />
      <ReissueDialog open={dialog === 'reissue'} onClose={() => setDialog(null)} voucher={open} />
      <CancelDialog open={dialog === 'cancel'} onClose={() => setDialog(null)} invoice={invoice} />
      <RecordPaymentDialog open={dialog === 'pay'} onOpenChange={(value) => !value && setDialog(null)} preset={invoice.payerId ? { payerType: invoice.payerType, payerId: invoice.payerId, name: invoice.payerName, reference: invoice.payerReference } : null} />
      <RefundRequestDialog open={dialog === 'refund'} onOpenChange={(value) => !value && setDialog(null)} invoiceId={invoice.id} />
    </div>
  );
}

const addMonths = (iso, months) => { const date = new Date(`${iso}T00:00:00`); date.setMonth(date.getMonth() + months); return date.toISOString().slice(0, 10); };

function SplitDialog({ open, onClose, invoice }) {
  const split = useFinanceMutation(splitInstallments);
  const [count, setCount] = useState(2);
  const make = (n) => { const base = Math.floor(Number(invoice.balance) / n); return Array.from({ length: n }, (_, i) => ({ amount: String(i === n - 1 ? Number(invoice.balance) - base * (n - 1) : base), dueDate: addMonths(invoice.dueDate, i * 2) })); };
  const [rows, setRows] = useState(() => make(2));
  const sum = rows.reduce((total, row) => total + (Number(row.amount) || 0), 0);
  const choose = (n) => { setCount(n); setRows(make(n)); };
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && onClose()} title="Split into instalments" description="The current voucher is voided and one voucher per instalment is issued. Only before any payment (F9)."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={split.isPending} disabled={Math.round(sum) !== Math.round(Number(invoice.balance))}
        onClick={() => split.mutate({ id: invoice.id, version: invoice.version, installments: rows.map((row) => ({ amount: Number(row.amount), dueDate: row.dueDate })) }, { onSuccess: () => { toast.success(`${count} instalment vouchers issued`); onClose(); }, onError: (error) => toast.error(error.message) })}>Issue {count} vouchers</Button></>}>
      <div className="mb-4 flex gap-2">{[2, 3, 4].map((n) => <Button key={n} size="sm" variant={count === n ? 'primary' : 'secondary'} onClick={() => choose(n)}>{n} instalments</Button>)}</div>
      <div className="space-y-2">{rows.map((row, index) => (
        <div key={index} className="grid grid-cols-[5rem_1fr_1fr] items-center gap-3 text-[13px]"><span className="text-ink-500">#{index + 1}</span>
          <Input aria-label={`Instalment ${index + 1} amount`} type="number" className="text-right" value={row.amount} onChange={(event) => setRows(rows.map((item, i) => (i === index ? { ...item, amount: event.target.value } : item)))} />
          <Input aria-label={`Instalment ${index + 1} due date`} type="date" value={row.dueDate} onChange={(event) => setRows(rows.map((item, i) => (i === index ? { ...item, dueDate: event.target.value } : item)))} /></div>
      ))}</div>
      <p className={`mt-3 text-[13px] ${Math.round(sum) === Math.round(Number(invoice.balance)) ? 'text-ink-600' : 'text-danger-700'}`}>Total {rupees(sum)} of {rupees(invoice.balance)}</p>
    </ActionDialog>
  );
}

function ReissueDialog({ open, onClose, voucher }) {
  const reissue = useFinanceMutation(reissueVoucher);
  const [dueDate, setDueDate] = useState('');
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && onClose()} title="Reissue voucher" description={`Voids ${voucher?.challanNo ?? ''} and issues the same amount on a new consumer number. The old voucher is refused by the bank after this.`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={reissue.isPending} disabled={!dueDate} onClick={() => reissue.mutate({ id: voucher.id, dueDate }, { onSuccess: (updated) => { const fresh = updated.vouchers?.find((row) => ['unpaid', 'partially_paid'].includes(row.status)); toast.success(fresh ? `New voucher ${fresh.challanNo} issued — print it for the student` : 'Voucher reissued'); onClose(); }, onError: (error) => toast.error(error.message) })}>Reissue</Button></>}>
      <Field label="New due date" required>{(field) => <Input id={field.id} type="date" min={today()} value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="w-52" />}</Field>
    </ActionDialog>
  );
}

function CancelDialog({ open, onClose, invoice }) {
  const cancel = useFinanceMutation(cancelInvoice);
  const [reason, setReason] = useState('');
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && onClose()} title={`Cancel ${invoice.invoiceNo}?`} description="Voids every voucher and reverses the receivable journal. Not possible once anything is paid, or while Admissions still has the challan open."
      footer={<><Button variant="secondary" onClick={onClose}>Keep invoice</Button><Button variant="danger" loading={cancel.isPending} disabled={reason.trim().length < 5} onClick={() => cancel.mutate({ id: invoice.id, version: invoice.version, reason }, { onSuccess: () => { toast.success('Invoice cancelled'); onClose(); }, onError: (error) => toast.error(error.message) })}>Cancel invoice</Button></>}>
      <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Student withdrew before the term; billed in error" />}</Field>
    </ActionDialog>
  );
}
