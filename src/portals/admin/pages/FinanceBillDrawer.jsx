import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Banknote, CheckCheck, Undo2 } from 'lucide-react';
import { useBill, useFinanceMutation } from '@/features/finance/queries';
import { approveBill, cancelBill, payBill } from '@/features/finance/api';
import { ActionDialog, Facts, Section, methodLabel, rupees, today } from '@/features/finance/components/FinanceUi';
import { Button, Drawer, Field, Input, Select, StatusBadge } from '@/shared/ui';
import { hasPermission, useMe } from '@/features/identity/queries';
import { PageLink } from '@/shared/ui/PageLink';
import { formatDate } from '@/shared/lib/format';

const line = (label, value, strong) => <div className={`flex justify-between py-1 ${strong ? 'border-t border-ink-200 pt-2 font-semibold' : ''}`}><dt className={strong ? undefined : 'text-ink-500'}>{label}</dt><dd className="tabular-nums">{rupees(value)}</dd></div>;

/** One vendor bill with its lines and payments — docs/13 §10.0 F25: entered → approved by another person → paid by someone else than the approver. */
export function FinanceBillDrawer({ id, onClose }) {
  const { data: me } = useMe();
  const { data: bill } = useBill(id);
  const approve = useFinanceMutation(approveBill);
  const cancel = useFinanceMutation(cancelBill);
  const [paying, setPaying] = useState(false);
  const canUpdate = hasPermission(me, 'finance.vendors.update');
  const failed = (error) => toast.error(error.message);
  const open = bill && ['approved', 'partially_paid'].includes(bill.status);
  return (
    <Drawer open={Boolean(id)} onOpenChange={(value) => !value && onClose()} title={bill?.billNo ?? 'Vendor bill'} formTitle="Vendor bill" size="preview" description={bill ? `${bill.vendorName} · ${formatDate(bill.billDate)}` : undefined}
      footer={bill && canUpdate && (bill.status === 'draft' || open) ? <>
        {bill.status === 'draft' && <Button variant="secondary" loading={cancel.isPending} onClick={() => cancel.mutate(bill.id, { onSuccess: () => toast.success('Bill cancelled'), onError: failed })}><Undo2 className="size-4" />Cancel bill</Button>}
        {bill.status === 'draft' && <Button loading={approve.isPending} onClick={() => approve.mutate(bill.id, { onSuccess: () => toast.success('Bill approved and booked'), onError: failed })}><CheckCheck className="size-4" />Approve and book</Button>}
        {open && <Button onClick={() => setPaying(true)}><Banknote className="size-4" />Pay</Button>}
      </> : undefined}>
      {bill && (
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-4"><p className="text-[14px] text-ink-800">{bill.description}</p><StatusBadge status={bill.status} /></div>
          <Facts items={[['Due', bill.dueDate ? formatDate(bill.dueDate) : '—'], ['Entered by', bill.createdByName], ['Approved by', bill.approvedByName ?? 'Waiting for another person'], ...(bill.costCenterName ? [['Cost centre', bill.costCenterName]] : []), ...(bill.orderNo ? [['Purchase order', <PageLink key="order" can="finance.vendors.view" to={`/admin/finance/purchase-orders?order=${bill.purchaseOrderId}`} className="text-brand-700 hover:underline">{bill.orderNo}</PageLink>]] : [])]} />
          <Section title="Lines">
            <table className="stack-rows w-full text-[13px]">
              <thead className="border-b border-ink-200 text-left text-ink-500"><tr><th className="py-2 font-medium">For</th><th className="py-2 font-medium">Account</th><th className="py-2 text-right font-medium">Amount</th></tr></thead>
              <tbody className="divide-y divide-ink-100">{bill.lines.map((row) => <tr key={row.id}><td data-label="For" className="py-2">{row.description}</td><td data-label="Account" className="py-2 text-ink-500">{row.accountCode ? `${row.accountCode} ${row.accountName}` : '5140 Operating expenses'}</td><td data-label="Amount" className="py-2 text-right tabular-nums">{rupees(row.amount)}</td></tr>)}</tbody>
            </table>
            <dl className="ml-auto mt-3 max-w-64 text-[13px]">{line('Tax', bill.tax)}{line('Total', bill.total, true)}{Number(bill.paid) > 0 && line('Paid', bill.paid)}{open && line('Open', bill.balance, true)}</dl>
          </Section>
          {bill.payments.length > 0 && (
            <Section title="Payments">
              <ul className="divide-y divide-ink-100 text-[13px]">{bill.payments.map((row) => (
                <li key={row.id} className="flex items-start justify-between gap-4 py-2.5"><span>{formatDate(row.paidOn)}, {methodLabel(row.method).toLowerCase()}<span className="block text-ink-500">{[row.bankName, row.reference, row.paidByName].filter(Boolean).join(', ')}</span></span><span className="font-medium tabular-nums">{rupees(row.amount)}</span></li>
              ))}</ul>
            </Section>
          )}
        </div>
      )}
      {bill && <PayBillDialog bill={bill} open={paying} onOpenChange={setPaying} />}
    </Drawer>
  );
}

function PayBillDialog({ bill, open, onOpenChange }) {
  const pay = useFinanceMutation(payBill);
  const banks = bill.banks ?? [];
  const [form, setForm] = useState({});
  useEffect(() => { if (open) setForm({ amount: String(bill.balance), paidOn: today(), bankAccountId: banks.length === 1 ? String(banks[0].id) : '', method: 'bank_transfer', reference: '' }); }, [open]);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const tooMuch = Number(form.amount) > Number(bill.balance);
  const submit = () => pay.mutate({ id: bill.id, amount: Number(form.amount), paidOn: form.paidOn, bankAccountId: Number(form.bankAccountId), method: form.method, reference: form.reference?.trim() || undefined },
    { onSuccess: () => { toast.success('Payment recorded and booked'); onOpenChange(false); }, onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title={`Pay ${bill.billNo}`} description={`${bill.vendorName}, ${rupees(bill.balance)} open`}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={pay.isPending} disabled={!(Number(form.amount) > 0) || tooMuch || !form.paidOn || !form.bankAccountId} onClick={submit}>Record payment</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (PKR)" required error={tooMuch ? `At most ${rupees(bill.balance)}` : undefined}>{(field) => <Input id={field.id} type="number" min="1" className="text-right" value={form.amount ?? ''} onChange={set('amount')} />}</Field>
        <Field label="Paid on" required>{(field) => <Input id={field.id} type="date" max={today()} value={form.paidOn ?? ''} onChange={set('paidOn')} />}</Field>
        <Field label="From account" required>{(field) => <Select id={field.id} value={form.bankAccountId ?? ''} onChange={set('bankAccountId')}><option value="">Choose</option>{banks.map((row) => <option key={row.id} value={String(row.id)}>{row.bankName} · {row.accountNo}</option>)}</Select>}</Field>
        <Field label="Method" required>{(field) => <Select id={field.id} value={form.method ?? ''} onChange={set('method')}><option value="bank_transfer">Bank transfer</option><option value="cheque">Cheque</option><option value="cash">Cash</option></Select>}</Field>
        <Field label="Cheque or transfer number" className="sm:col-span-2">{(field) => <Input id={field.id} value={form.reference ?? ''} onChange={set('reference')} />}</Field>
      </div>
    </ActionDialog>
  );
}
