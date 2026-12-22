import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Banknote, CheckCheck, Undo2, X } from 'lucide-react';
import { useFinanceMutation, useRefundQuote, useRefunds, useVouchers } from '@/features/finance/queries';
import { refundAction, requestRefund } from '@/features/finance/api';
import { ActionDialog, Money, PayerCell, rupees, today } from '@/features/finance/components/FinanceUi';
import { Button, EmptyState, Field, Input, PageHeader, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';


/** A-608 Refunds — docs/13 §10.0 F17: HEC schedule quote → request → approve (another person) → pay (a third person). */
export default function FinanceRefundsPage() {
  useDocumentTitle('Refunds');
  const refunds = useRefunds();
  const [requesting, setRequesting] = useState(false);
  const [acting, setActing] = useState(null);
  const columns = [
    { key: 'refundNo', header: 'Refund', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.refundNo}</span><Link to={`/admin/finance/invoices/${row.invoiceId}`} onClick={(event) => event.stopPropagation()} className="block text-[11.5px] text-brand-700 hover:underline">{row.invoiceNo}</Link></span> },
    { key: 'payerName', header: 'Student', cell: (row) => <PayerCell payerType={row.payerType} payerId={row.payerId} name={row.payerName} reference={row.payerReference} /> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} strong sub={row.refundPercent !== null ? `${Number(row.refundPercent)}% of tuition` : undefined} /> },
    { key: 'reason', header: 'Reason', cell: (row) => <span className="line-clamp-2 max-w-72 text-[12.5px] text-ink-600">{row.reason}</span> },
    { key: 'people', header: 'Requested → approved → paid', cell: (row) => <span className="text-[12px] text-ink-600">{[row.requestedByName, row.approvedByName, row.paidByName].filter(Boolean).join(' → ')}{row.paidOn && <span className="block">paid {formatDate(row.paidOn)} · {row.paymentReference}</span>}</span> },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} label={row.status === 'requested' ? 'To approve' : row.status === 'approved' ? 'To pay' : undefined} /> },
  ];
  return (
    <div>
      <PageHeader title="Refunds" description="Refunds follow the HEC schedule set in Fee setup. Three different people request, approve and pay; paying posts the journal (security deposit from the liability, tuition as a refund expense)."
        actions={<Button onClick={() => setRequesting(true)}><Undo2 className="size-4" />Request refund</Button>} />
      <TableCard className="mt-6">
        <DataTable caption="Refunds" columns={columns} rows={refunds.data ?? []} loading={refunds.isLoading} error={refunds.error} onRetry={refunds.refetch} paginate
          rowActions={(row) => [
            row.status === 'requested' && { label: 'Approve', icon: CheckCheck, onSelect: () => setActing({ row, action: 'approve' }) },
            row.status === 'approved' && { label: 'Mark paid', icon: Banknote, onSelect: () => setActing({ row, action: 'pay' }) },
            ['requested', 'approved'].includes(row.status) && { label: 'Reject', icon: X, danger: true, onSelect: () => setActing({ row, action: 'reject' }) },
          ].filter(Boolean)}
          empty={<EmptyState icon={Undo2} title="No refunds" description="Request one from a paid invoice when a student withdraws." />} />
      </TableCard>
      <RefundRequestDialog open={requesting} onOpenChange={setRequesting} />
      <RefundActionDialog acting={acting} onClose={() => setActing(null)} />
    </div>
  );
}

/** Request form: pick a paid student invoice (or receive one), see the quote, enter amount and reason. */
export function RefundRequestDialog({ open, onOpenChange, invoiceId: fixedInvoice = null }) {
  const [search, setSearch] = useState('');
  const [invoiceId, setInvoiceId] = useState(null);
  const chosen = fixedInvoice ?? invoiceId;
  const vouchers = useVouchers({ payerType: 'student', status: 'paid', search: search || undefined });
  const quote = useRefundQuote(open ? chosen : null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const save = useFinanceMutation(requestRefund);
  const close = () => { setInvoiceId(null); setAmount(''); setReason(''); setSearch(''); onOpenChange(false); };
  const q = quote.data;
  const invoices = [...new Map((vouchers.data ?? []).map((row) => [row.invoiceId, row])).values()].slice(0, 8);
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="Request refund" className="max-w-2xl" description="The refundable amount follows the refund schedule from the day classes start for the invoice's term."
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} disabled={!q || !(Number(amount) > 0) || Number(amount) > q.refundable || reason.trim().length < 5}
        onClick={() => save.mutate({ invoiceId: Number(chosen), amount: Number(amount), reason }, { onSuccess: (row) => { toast.success(`Refund ${row.refundNo ?? ''} requested — another person approves it`); close(); }, onError: (error) => toast.error(error.message) })}>Request {rupees(amount || 0)}</Button></>}>
      <div className="space-y-4">
        {!fixedInvoice && !invoiceId && (
          <Field label="Paid invoice" required>{(field) => (
            <div>
              <Input id={field.id} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Student name, registration or invoice number" />
              <ul className="mt-1 divide-y divide-ink-100 rounded-lg border border-ink-200">{invoices.map((row) => <li key={row.invoiceId}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => setInvoiceId(row.invoiceId)}>{row.payerName} · <span className="font-mono">{row.invoiceNo}</span> · {row.termCode ?? ''} · {rupees(row.amount)}</button></li>)}{invoices.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-500">No paid student invoice found.</li>}</ul>
            </div>
          )}</Field>
        )}
        {q && (
          <div className="rounded-xl border border-ink-200 p-4 text-[13px]">
            <p className="font-semibold text-ink-900">{q.invoiceNo} · paid {rupees(q.paid)}</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="flex justify-between"><dt className="text-ink-500">Security deposit (always refunded)</dt><dd className="tabular-nums">{rupees(q.deposit)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Tuition {rupees(q.tuition)} × {q.percent}%</dt><dd className="tabular-nums">{rupees((q.tuition * q.percent) / 100)}</dd></div>
              {Number(q.alreadyRequested) > 0 && <div className="flex justify-between"><dt className="text-ink-500">Already requested</dt><dd className="tabular-nums">−{rupees(q.alreadyRequested)}</dd></div>}
            </dl>
            <p className="mt-2 text-ink-600">{q.note}</p>
            <p className="mt-2 flex justify-between border-t border-ink-100 pt-2 font-semibold"><span>Refundable now</span><span className="tabular-nums">{rupees(q.refundable)}</span></p>
          </div>
        )}
        {q && (
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
            <Field label="Amount" required error={Number(amount) > q.refundable ? `At most ${rupees(q.refundable)}` : undefined}>{(field) => <div className="flex gap-2"><Input id={field.id} type="number" min="1" max={q.refundable} className="text-right" value={amount} onChange={(event) => setAmount(event.target.value)} /><Button variant="ghost" size="sm" onClick={() => setAmount(String(q.refundable))}>Max</Button></div>}</Field>
            <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={2} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Withdrew before classes — application on file" />}</Field>
          </div>
        )}
      </div>
    </ActionDialog>
  );
}

function RefundActionDialog({ acting, onClose }) {
  const act = useFinanceMutation(refundAction);
  const [note, setNote] = useState('');
  const [paidOn, setPaidOn] = useState(today());
  const [reference, setReference] = useState('');
  const row = acting?.row;
  const action = acting?.action;
  const done = () => { setNote(''); setReference(''); onClose(); };
  const title = { approve: `Approve ${row?.refundNo}?`, pay: `Pay ${row?.refundNo}`, reject: `Reject ${row?.refundNo}?` }[action];
  const valid = action === 'pay' ? reference.trim().length > 2 : action === 'reject' ? note.trim().length > 2 : true;
  return (
    <ActionDialog open={Boolean(acting)} onOpenChange={(value) => !value && done()} title={title} description={row ? `${row.payerName} · ${rupees(row.amount)} · requested by ${row.requestedByName}` : undefined}
      footer={<><Button variant="secondary" onClick={done}>Cancel</Button><Button variant={action === 'reject' ? 'danger' : 'primary'} loading={act.isPending} disabled={!valid}
        onClick={() => act.mutate({ id: row.id, action, version: row.version, note: note || undefined, ...(action === 'pay' ? { paidOn, reference } : {}) }, { onSuccess: () => { toast.success({ approve: 'Refund approved', pay: 'Refund paid and posted', reject: 'Refund rejected' }[action]); done(); }, onError: (error) => toast.error(error.message) })}>
        {{ approve: 'Approve', pay: 'Mark paid', reject: 'Reject' }[action]}</Button></>}>
      {action === 'pay' && <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Paid on" required>{(field) => <Input id={field.id} type="date" max={today()} value={paidOn} onChange={(event) => setPaidOn(event.target.value)} />}</Field>
        <Field label="Cheque / transfer reference" required>{(field) => <Input id={field.id} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="IBFT-…" />}</Field>
      </div>}
      {action !== 'pay' && <Field label={action === 'reject' ? 'Reason' : 'Note'} required={action === 'reject'}>{(field) => <Textarea id={field.id} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />}</Field>}
      <p className="mt-3 text-[12.5px] text-ink-500">The requester cannot approve, and the approver cannot pay (segregation of duties).</p>
    </ActionDialog>
  );
}
