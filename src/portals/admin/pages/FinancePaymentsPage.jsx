import { useState } from 'react';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCheck, HandCoins, Printer, Undo2, X } from 'lucide-react';
import { useFinanceMutation, usePayment, usePayments } from '@/features/finance/queries';
import { paymentAction } from '@/features/finance/api';
import { ActionDialog, Facts, Money, PayerCell, methodLabel, rupees } from '@/features/finance/components/FinanceUi';
import { Button, Drawer, EmptyState, Field, PageHeader, SegmentedControl, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import RecordPaymentDialog from './FinanceRecordPaymentDialog';

const STATUSES = [{ value: '', label: 'All' }, { value: 'pending_verification', label: 'To verify' }, { value: 'verified', label: 'Verified' }, { value: 'rejected', label: 'Rejected' }, { value: 'reversed', label: 'Reversed' }];

/** A-604 Payments — docs/13 §10.0 F11–F14: maker records, checker verifies (SoD), reverse with reason, print receipt. */
export default function FinancePaymentsPage() {
  useDocumentTitle('Payments');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const search = params.get('q') ?? '';
  const set = (key, value) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }); };
  const payments = usePayments({ status: status || undefined, search: search || undefined });
  const [recording, setRecording] = useState(false);
  const openId = params.get('open');
  const columns = [
    { key: 'receiptNo', header: 'Receipt', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.receiptNo}</span><span className="block text-[11.5px] text-ink-500">{formatDate(row.paidOn)}</span></span> },
    { key: 'payerName', header: 'Payer', cell: (row) => <PayerCell payerType={row.payerType} payerId={row.payerId} name={row.payerName} reference={row.payerReference} /> },
    { key: 'method', header: 'Method', cell: (row) => <span>{methodLabel(row.method)}<span className="block max-w-44 truncate font-mono text-[11.5px] text-ink-500">{row.bankReference ?? '—'}</span></span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} strong sub={Number(row.lateFee) ? `incl. late fee ${rupees(row.lateFee)}` : undefined} /> },
    { key: 'people', header: 'Recorded → verified', cell: (row) => <span className="text-[12.5px] text-ink-600">{row.recordedByName ?? '—'}<span className="block">{row.verifiedByName ? `→ ${row.verifiedByName}` : row.status === 'pending_verification' ? '→ waiting' : ''}</span></span> },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} label={row.status === 'pending_verification' ? 'To verify' : undefined} /> },
  ];
  return (
    <div>
      <PageHeader title="Payments" description="Receipts against vouchers. Whoever records a payment cannot verify it; verification posts it to the ledger, settles the vouchers and releases Finance holds."
        actions={<Button onClick={() => setRecording(true)}><HandCoins className="size-4" />Record payment</Button>} />
      <TableCard className="mt-6">
        <TableToolbar actions={<SegmentedControl label="Payment status" size="sm" items={STATUSES} value={status} onChange={(value) => set('status', value)} />}>
          <SearchInput value={search} onChange={(value) => set('q', value)} placeholder="Receipt, reference, name" label="Search payments" />
        </TableToolbar>
        <DataTable caption="Payments" columns={columns} rows={payments.data ?? []} loading={payments.isLoading} error={payments.error} onRetry={payments.refetch} paginate defaultPageSize={20}
          onRowClick={(row) => set('open', String(row.id))}
          empty={<EmptyState icon={HandCoins} title={status === 'pending_verification' ? 'Nothing to verify' : 'No payments'} description="Payments recorded at the counter or imported from the bank file appear here." />} />
      </TableCard>
      <PaymentDrawer id={openId} onClose={() => set('open', '')} />
      <RecordPaymentDialog open={recording} onOpenChange={setRecording} />
    </div>
  );
}

function PaymentDrawer({ id, onClose }) {
  const payment = usePayment(id);
  const data = payment.data;
  const act = useFinanceMutation(paymentAction);
  const me = useMe().data;
  // F12 maker-checker: only an approver who did not record the payment may verify, reject or reverse it (the API enforces it too).
  const canCheck = hasPermission(me, 'finance.payments.approve');
  const isMaker = Boolean(data && me && data.recordedByUsername === me.user.username);
  const [dialog, setDialog] = useState(null);
  const [note, setNote] = useState('');
  const run = (action, body, done) => act.mutate({ id: data.id, action, ...body }, { onSuccess: () => { toast.success(done); setDialog(null); setNote(''); }, onError: (error) => toast.error(error.message) });
  return (
    <Drawer open={Boolean(id)} onOpenChange={(value) => !value && onClose()} title={data?.receiptNo ?? 'Payment'} size="preview" formTitle="Payment" formHint={data ? data.status.replace('_', ' ') : undefined}
      description={data ? `${data.payerName ?? '—'} · ${methodLabel(data.method)} · paid ${formatDate(data.paidOn)}` : undefined}
      footer={data && <>
        {data.status === 'verified' && <Button variant="secondary" asChild><a href={`/print/receipt/${data.id}`} target="_blank" rel="noreferrer"><Printer className="size-4" />Print receipt</a></Button>}
        {data.status === 'verified' && canCheck && <Button variant="secondary" onClick={() => setDialog('reverse')}><Undo2 className="size-4" />Reverse</Button>}
        {data.status === 'pending_verification' && (!canCheck || isMaker) && <p className="mr-auto text-[12.5px] text-ink-500">{isMaker ? 'You recorded this payment — another Finance manager must verify it.' : 'Waiting for a Finance manager to verify it.'}</p>}
        {data.status === 'pending_verification' && canCheck && !isMaker && <><Button variant="secondary" onClick={() => setDialog('reject')}><X className="size-4" />Reject</Button><Button loading={act.isPending} onClick={() => run('verify', {}, 'Payment verified and posted')}><CheckCheck className="size-4" />Verify</Button></>}
      </>}>
      {data && (
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-xl bg-brand-50 px-5 py-4"><span className="text-sm font-medium text-brand-800">Amount received{Number(data.lateFee) ? ` (incl. late fee ${rupees(data.lateFee)})` : ''}</span><span className="font-display text-2xl font-semibold text-brand-800">{rupees(data.amount)}</span></div>
          <Facts items={[
            ['Payer', data.payerName], [data.payerType === 'student' ? 'Registration no.' : 'Application no.', <span className="font-mono">{data.payerReference}</span>],
            ['Method', methodLabel(data.method)], ['Reference', <span className="font-mono">{data.bankReference ?? '—'}</span>],
            ['Recorded by', `${data.recordedByName ?? '—'} · ${formatDateTime(data.createdAt)}`], ['Verified by', data.verifiedByName ? `${data.verifiedByName} · ${formatDateTime(data.verifiedAt)}` : '—'],
            data.notes && ['Note', data.notes], data.reversalReason && ['Reversed because', data.reversalReason],
          ]} />
          {data.status === 'pending_verification' && <p className="rounded-lg bg-warning-50 px-3 py-2 text-[13px] text-warning-700">Check the bank stamp or statement before verifying. {data.recordedByName} recorded this, so someone else must verify it.</p>}
          <div>
            <h3 className="mb-2 text-[13px] font-semibold text-ink-900">Applied to</h3>
            <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200 text-[13px]">{data.allocations.map((row, index) => <li key={index} className="flex justify-between gap-3 px-3 py-2"><Link to={`/admin/finance/invoices/${row.invoiceId}`} className="text-brand-700 hover:underline"><span className="font-mono">{row.challanNo}</span> · {row.invoiceNo}{row.installments > 1 ? ` · ${row.sequence}/${row.installments}` : ''} · {row.termCode ?? 'Admissions'}</Link><span className="tabular-nums">{rupees(row.amount)}</span></li>)}</ul>
          </div>
          {data.journals.length > 0 && <p className="text-[13px] text-ink-600">Ledger: {data.journals.map((row) => <Link key={row.id} to={`/admin/finance/accounting?journal=${row.id}`} className="mr-2 font-mono text-brand-700 hover:underline">{row.entryNo}</Link>)}</p>}
        </div>
      )}
      <ActionDialog open={dialog === 'reject'} onOpenChange={(value) => !value && setDialog(null)} title="Reject payment?" description="Use when the bank has no record of it or the stamp is not genuine. Vouchers stay unpaid."
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button variant="danger" loading={act.isPending} disabled={note.trim().length < 3} onClick={() => run('reject', { note }, 'Payment rejected')}>Reject</Button></>}>
        <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />}</Field>
      </ActionDialog>
      <ActionDialog open={dialog === 'reverse'} onOpenChange={(value) => !value && setDialog(null)} title="Reverse payment?" description="For a bounced cheque or a payment recorded against the wrong student. Vouchers reopen and a reversing journal is posted. Not possible after a refund."
        footer={<><Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button variant="danger" loading={act.isPending} disabled={note.trim().length < 5} onClick={() => run('reverse', { reason: note }, 'Payment reversed')}>Reverse</Button></>}>
        <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Cheque returned unpaid — insufficient funds" />}</Field>
      </ActionDialog>
    </Drawer>
  );
}
