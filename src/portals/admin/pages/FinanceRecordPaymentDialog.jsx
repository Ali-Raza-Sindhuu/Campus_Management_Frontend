import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Search } from 'lucide-react';
import { useFinanceLookups, useFinanceMutation, useOpenVouchers, usePayers } from '@/features/finance/queries';
import { recordPayment } from '@/features/finance/api';
import { ActionDialog, rupees, today } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, Field, Input, Select, Textarea } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const METHODS = [['bank_challan', 'Bank challan (stamped copy)'], ['online_gateway', '1Bill / Kuickpay'], ['bank_transfer', 'Bank transfer / IBFT'], ['cheque', 'Cheque / pay order'], ['cash', 'Cash at counter']];

/**
 * A-604 Record payment (F11–F13): find the payer or consumer number → tick open vouchers → method, date, reference.
 * Saved as “waiting for verification”; a second person verifies.
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, preset?: { payerType, payerId, name, reference } | null }} props
 */
export default function RecordPaymentDialog({ open, onOpenChange, preset = null }) {
  const lookups = useFinanceLookups();
  const [term, setTerm] = useState('');
  const [payer, setPayer] = useState(preset);
  const [form, setForm] = useState({ paidOn: today(), method: 'bank_challan', bankReference: '', bankAccountId: '', waiveLateFee: false, notes: '' });
  const [picked, setPicked] = useState({});
  const [key, setKey] = useState(() => crypto.randomUUID());
  useEffect(() => { if (open) { setPayer(preset); setTerm(''); setPicked({}); setKey(crypto.randomUUID()); setForm({ paidOn: today(), method: 'bank_challan', bankReference: '', bankAccountId: '', waiveLateFee: false, notes: '' }); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const looksLikeConsumer = /^\d{8,}$/.test(term.trim());
  const payers = usePayers(payer || looksLikeConsumer ? '' : term);
  const vouchers = useOpenVouchers(payer ? { payerType: payer.payerType, payerId: payer.payerId, paidOn: form.paidOn } : { search: looksLikeConsumer ? term.trim() : '', paidOn: form.paidOn });
  const rows = vouchers.data ?? [];
  useEffect(() => { // a consumer number selects its payer and ticks the voucher
    if (!payer && looksLikeConsumer && rows.length === 1) { const row = rows[0]; setPayer({ payerType: row.payerType, payerId: row.payerId, name: row.payerName, reference: row.payerReference }); setPicked({ [row.id]: String(row.open) }); }
  }, [rows, payer, looksLikeConsumer]);
  const save = useFinanceMutation(recordPayment);
  const allocations = Object.entries(picked).filter(([, amount]) => Number(amount) > 0).map(([challanId, amount]) => ({ challanId: Number(challanId), amount: Number(amount) }));
  const lateFee = useMemo(() => (form.waiveLateFee ? 0 : rows.filter((row) => picked[row.id]).reduce((sum, row) => sum + Number(row.lateFee || 0), 0)), [rows, picked, form.waiveLateFee]);
  const principal = allocations.reduce((sum, row) => sum + row.amount, 0);
  const banks = lookups.data?.bankAccounts ?? [];
  const needsRef = form.method !== 'cash';
  const submit = () => save.mutate({ idempotencyKey: key, allocations, amount: principal + lateFee, method: form.method, bankReference: form.bankReference || undefined, bankAccountId: form.bankAccountId ? Number(form.bankAccountId) : undefined, paidOn: form.paidOn, waiveLateFee: form.waiveLateFee, notes: form.notes || undefined },
    { onSuccess: (payment) => { toast.success(`${payment.receiptNo} recorded — another person must verify it`); onOpenChange(false); }, onError: (error) => toast.error(error.message) });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Record payment" className="max-w-3xl" description="For stamped bank copies, cheques and cash brought to the Finance office. Online 1Bill / Kuickpay payments arrive through Reconciliation."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={save.isPending} disabled={!allocations.length || (needsRef && !form.bankReference.trim()) || !form.paidOn} onClick={submit}>Record {rupees(principal + lateFee)}</Button></>}>
      <div className="space-y-5">
        {payer ? (
          <div className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-[13px]"><span><span className="font-semibold text-ink-900">{payer.name}</span> · <span className="font-mono">{payer.reference}</span> · {payer.payerType}</span>{!preset && <Button variant="ghost" size="sm" onClick={() => { setPayer(null); setPicked({}); }}>Change</Button>}</div>
        ) : (
          <Field label="Consumer number, student or applicant" required helper="Type the 12-digit consumer number from the voucher, or a name / registration number.">{(field) => (
            <div>
              <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" /><Input id={field.id} className="pl-9" value={term} onChange={(event) => setTerm(event.target.value)} autoComplete="off" placeholder="100126000031 or Zainab" /></div>
              {!looksLikeConsumer && term.length >= 2 && <ul className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-ink-200">{(payers.data ?? []).map((row) => <li key={`${row.payerType}${row.id}`}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => setPayer({ payerType: row.payerType, payerId: row.id, name: row.name, reference: row.reference })}>{row.name} <span className="font-mono text-ink-500">{row.reference}</span> <span className="text-ink-500">· {row.payerType}{row.programCode ? ` · ${row.programCode}` : ''}</span></button></li>)}{payers.data?.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-500">No match</li>}</ul>}
              {looksLikeConsumer && !vouchers.isFetching && rows.length === 0 && <p className="mt-1 text-[13px] text-danger-700">No open voucher with this consumer number.</p>}
            </div>
          )}</Field>
        )}
        {payer && (
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-ink-700">Open vouchers</legend>
            {rows.length === 0 ? <p className="text-[13px] text-ink-500">{vouchers.isLoading ? 'Loading…' : 'Nothing outstanding for this payer.'}</p> : (
              <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200">
                {rows.map((row) => {
                  const on = picked[row.id] !== undefined;
                  return (
                    <li key={row.id} className={cn('grid items-center gap-3 px-3 py-2.5 text-[13px] sm:grid-cols-[auto_1fr_9rem]', on && 'bg-brand-50/40')}>
                      <Checkbox aria-label={`Pay ${row.challanNo}`} checked={on} onChange={(event) => setPicked((current) => { const next = { ...current }; if (event.target.checked) next[row.id] = String(row.open); else delete next[row.id]; return next; })} label="" />
                      <span><span className="font-mono text-ink-900">{row.challanNo}</span> · {row.invoiceNo}{row.installments > 1 ? ` · ${row.sequence}/${row.installments}` : ''} <span className="block text-ink-500">{row.termCode ?? 'Admissions'} · due {formatDate(row.dueDate)} · open {rupees(row.open)} {Number(row.lateFee) > 0 && <Badge intent="warning">late fee {rupees(row.lateFee)}</Badge>}</span></span>
                      <Input aria-label={`Amount for ${row.challanNo}`} type="number" className="text-right" disabled={!on} value={picked[row.id] ?? ''} max={row.open} onChange={(event) => setPicked({ ...picked, [row.id]: event.target.value })} />
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Paid on" required helper="Date on the bank stamp — decides the late fee.">{(field) => <Input id={field.id} type="date" max={today()} value={form.paidOn} onChange={(event) => setForm({ ...form, paidOn: event.target.value })} />}</Field>
          <Field label="Method" required>{(field) => <Select id={field.id} value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })}>{METHODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field>
          <Field label={form.method === 'cheque' ? 'Cheque number and bank' : 'Bank / transaction reference'} required={needsRef}>{(field) => <Input id={field.id} value={form.bankReference} onChange={(event) => setForm({ ...form, bankReference: event.target.value })} placeholder={form.method === 'cash' ? 'Optional' : 'e.g. HBL-GUL-778120'} />}</Field>
          <Field label="Deposited into">{(field) => <Select id={field.id} value={form.bankAccountId} onChange={(event) => setForm({ ...form, bankAccountId: event.target.value })}><option value="">{form.method === 'cash' ? 'Cash in hand' : 'Fee collection (default)'}</option>{banks.map((row) => <option key={row.id} value={String(row.id)}>{row.bankName} · {row.accountNo}</option>)}</Select>}</Field>
          <Field label="Note" className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />}</Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-ink-50 px-4 py-3 text-[13px]">
          <span>Fee {rupees(principal)}{lateFee > 0 && <> + late fee <span className="font-semibold">{rupees(lateFee)}</span></>} = <span className="font-semibold text-ink-900">{rupees(principal + lateFee)}</span></span>
          {rows.some((row) => Number(row.lateFee) > 0 && picked[row.id]) && <Checkbox label="Waive late fee (needs fines permission)" checked={form.waiveLateFee} onChange={(event) => setForm({ ...form, waiveLateFee: event.target.checked })} />}
        </div>
      </div>
    </ActionDialog>
  );
}
