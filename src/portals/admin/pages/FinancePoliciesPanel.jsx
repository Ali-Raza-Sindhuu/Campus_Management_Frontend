import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Landmark, Pencil, Plus, Trash2 } from 'lucide-react';
import { useFinanceLookups, useFinanceMutation, usePolicies } from '@/features/finance/queries';
import { saveBankAccount, savePolicies } from '@/features/finance/api';
import { ActionDialog, Section, VOUCHER_TEMPLATES, rupees } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, Field, Input, QueryState, Select, Skeleton, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';

/** A-602 “Policies, banks & vouchers” tab — F10 late fee, F11 validity, F17 refund schedule, F18 236I, F20 default voucher template. */
export default function FinancePoliciesPanel() {
  const policies = usePolicies();
  return <QueryState query={policies} loading={<Skeleton className="h-[640px] rounded-xl" />}>{(data) => <Policies data={data} />}</QueryState>;
}

function Policies({ data }) {
  const save = useFinanceMutation(savePolicies);
  const [form, setForm] = useState(data);
  const [bank, setBank] = useState(null);
  useEffect(() => setForm(data), [data]);
  const set = (path, value) => setForm((current) => { const next = structuredClone(current); const keys = path.split('.'); let node = next; keys.slice(0, -1).forEach((key) => { node = node[key]; }); node[keys.at(-1)] = value; return next; });
  const dirty = JSON.stringify({ ...form, bankAccounts: undefined }) !== JSON.stringify({ ...data, bankAccounts: undefined });
  const submit = () => {
    const { bankAccounts: _banks, ...body } = form;
    save.mutate({ ...body, validityDays: Number(body.validityDays), holdGraceDays: Number(body.holdGraceDays),
      lateFee: { graceDays: Number(body.lateFee.graceDays), perDay: Number(body.lateFee.perDay), cap: Number(body.lateFee.cap) },
      tax236i: { ...body.tax236i, rate: Number(body.tax236i.rate), threshold: Number(body.tax236i.threshold) },
      refundSchedule: body.refundSchedule.map((row) => ({ uptoDay: Number(row.uptoDay), percent: Number(row.percent) })).sort((a, b) => a.uptoDay - b.uptoDay) },
    { onSuccess: () => toast.success('Policies saved — new vouchers use them'), onError: (error) => toast.error(error.message) });
  };
  const exampleDays = 7;
  const example = Math.min(Number(form.lateFee.cap) || Infinity, Math.max(0, exampleDays - Number(form.lateFee.graceDays)) * Number(form.lateFee.perDay));
  return (
    <div className="space-y-5">
      <Section title="Default voucher template" description="Staff, students and applicants can still pick another template when printing.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" role="radiogroup" aria-label="Default voucher template">
          {VOUCHER_TEMPLATES.map((template) => (
            <button key={template.value} type="button" role="radio" aria-checked={form.voucherTemplate === template.value} onClick={() => set('voucherTemplate', template.value)}
              className={cn('rounded-xl border p-3 text-left transition focus-visible:shadow-focus focus-visible:outline-none', form.voucherTemplate === template.value ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-ink-200 bg-white hover:border-ink-300')}>
              <TemplateThumb kind={template.value} />
              <span className="mt-2.5 block text-[13.5px] font-semibold text-ink-900">{template.label}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-ink-500">{template.hint}</span>
            </button>
          ))}
        </div>
      </Section>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Voucher and collection" description="1Bill / Kuickpay consumer number = biller prefix + year + serial.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Biller prefix" required helper="4 digits given by the collection aggregator.">{(field) => <Input id={field.id} inputMode="numeric" maxLength={4} value={form.billerPrefix} onChange={(event) => set('billerPrefix', event.target.value.replace(/\D/g, ''))} />}</Field>
            <Field label="Valid after due date (days)" required helper="Banks refuse the voucher after this; reissue it.">{(field) => <Input id={field.id} type="number" min="0" max="90" value={form.validityDays} onChange={(event) => set('validityDays', event.target.value)} />}</Field>
            <Field label="Note printed on every voucher" className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={form.voucherNotes} onChange={(event) => set('voucherNotes', event.target.value)} />}</Field>
          </div>
        </Section>
        <Section title="Late payment" description="Added when a payment dated after the due date is verified (F10). Applicants are never charged.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Grace days">{(field) => <Input id={field.id} type="number" min="0" value={form.lateFee.graceDays} onChange={(event) => set('lateFee.graceDays', event.target.value)} />}</Field>
            <Field label="Per day (PKR)">{(field) => <Input id={field.id} type="number" min="0" value={form.lateFee.perDay} onChange={(event) => set('lateFee.perDay', event.target.value)} />}</Field>
            <Field label="Cap (PKR)">{(field) => <Input id={field.id} type="number" min="0" value={form.lateFee.cap} onChange={(event) => set('lateFee.cap', event.target.value)} />}</Field>
          </div>
          <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[12.5px] text-ink-600">Example: paid {exampleDays} days late → late fee <span className="font-semibold text-ink-900">{rupees(example)}</span>.</p>
          <Field label="Place holds after (days overdue)" className="mt-4 max-w-56" helper="Defaulters list suggests a Finance hold after this many days.">{(field) => <Input id={field.id} type="number" min="0" value={form.holdGraceDays} onChange={(event) => set('holdGraceDays', event.target.value)} />}</Field>
        </Section>
        <Section title="Refund schedule" description="HEC 2024 policy by default — percentage of tuition refunded by days after classes start (F17). Security deposit is always refunded in full.">
          <table className="w-full text-[13px]">
            <thead className="text-left text-ink-500"><tr><th className="pb-2 font-medium">Up to day</th><th className="pb-2 font-medium">Refund %</th><th /></tr></thead>
            <tbody>
              {form.refundSchedule.map((row, index) => (
                <tr key={index}>
                  <td className="py-1 pr-3"><Input aria-label={`Up to day ${index + 1}`} type="number" min="1" value={row.uptoDay} onChange={(event) => set('refundSchedule', form.refundSchedule.map((item, i) => (i === index ? { ...item, uptoDay: event.target.value } : item)))} /></td>
                  <td className="py-1 pr-3"><Input aria-label={`Refund percent ${index + 1}`} type="number" min="0" max="100" value={row.percent} onChange={(event) => set('refundSchedule', form.refundSchedule.map((item, i) => (i === index ? { ...item, percent: event.target.value } : item)))} /></td>
                  <td className="w-10">{form.refundSchedule.length > 1 && <Button variant="ghost" size="icon-sm" aria-label="Remove row" onClick={() => set('refundSchedule', form.refundSchedule.filter((_, i) => i !== index))}><Trash2 /></Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12.5px] text-ink-500">After the last row: no tuition refund.</p>
          {form.refundSchedule.length < 8 && <Button variant="secondary" size="sm" className="mt-2" onClick={() => set('refundSchedule', [...form.refundSchedule, { uptoDay: '', percent: '' }])}><Plus />Add row</Button>}
        </Section>
        <Section title="Advance tax u/s 236I" description="Collected on the voucher when the annual fee exceeds the threshold and the guardian is not on the Active Taxpayers List (set per student in Student accounts).">
          <Checkbox label="Collect 236I advance tax" checked={form.tax236i.enabled} onChange={(event) => set('tax236i.enabled', event.target.checked)} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Rate (%)">{(field) => <Input id={field.id} type="number" min="0" max="50" step="0.5" disabled={!form.tax236i.enabled} value={form.tax236i.rate} onChange={(event) => set('tax236i.rate', event.target.value)} />}</Field>
            <Field label="Annual fee threshold (PKR)">{(field) => <Input id={field.id} type="number" min="0" disabled={!form.tax236i.enabled} value={form.tax236i.threshold} onChange={(event) => set('tax236i.threshold', event.target.value)} />}</Field>
          </div>
        </Section>
      </div>
      <div className="flex justify-end gap-2">
        {dirty && <Button variant="secondary" onClick={() => setForm(data)}>Discard changes</Button>}
        <Button loading={save.isPending} disabled={!dirty} onClick={submit}>Save policies</Button>
      </div>

      <Section title="Collection bank accounts" description="Printed on vouchers in this order. Receipts post to the account’s ledger code." action={<Button size="sm" onClick={() => setBank({})}><Plus />Add bank</Button>}>
        {data.bankAccounts.length === 0 ? <p className="text-sm text-ink-500">No bank accounts yet — vouchers need at least one.</p> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {data.bankAccounts.map((row) => (
              <li key={row.id} className="flex items-start gap-3 rounded-xl border border-ink-200 p-4">
                <Landmark className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden="true" />
                <div className="min-w-0 flex-1 text-[13px]">
                  <p className="font-semibold text-ink-900">{row.bankName} {row.status !== 'active' && <Badge>Inactive</Badge>} {!row.showOnVoucher && <Badge intent="warning">Hidden on vouchers</Badge>}</p>
                  <p className="text-ink-600">{row.branchName}{row.branchCode ? ` (${row.branchCode})` : ''}</p>
                  <p className="mt-1 font-mono text-[12px] text-ink-700">{row.accountNo} · {row.iban}</p>
                  <p className="text-ink-500">{row.accountTitle} · GL {row.accountCode}</p>
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${row.bankName}`} onClick={() => setBank(row)}><Pencil /></Button>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <BankDialog bank={bank} onClose={() => setBank(null)} />
    </div>
  );
}

function BankDialog({ bank, onClose }) {
  const lookups = useFinanceLookups();
  const save = useFinanceMutation(saveBankAccount);
  const [form, setForm] = useState({});
  useEffect(() => { if (bank) setForm({ bankName: '', branchName: '', branchCode: '', accountTitle: '', accountNo: '', iban: '', showOnVoucher: true, sortOrder: 0, status: 'active', ...bank, glAccountId: bank.glAccountId ? String(bank.glAccountId) : '' }); }, [bank]);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });
  const submit = () => save.mutate({ id: bank.id, bankName: form.bankName, branchName: form.branchName || undefined, branchCode: form.branchCode || undefined, accountTitle: form.accountTitle, accountNo: form.accountNo, iban: form.iban || undefined,
    glAccountId: Number(form.glAccountId), isCollection: true, showOnVoucher: Boolean(form.showOnVoucher), sortOrder: Number(form.sortOrder) || 0, status: form.status },
  { onSuccess: () => { toast.success('Bank account saved'); onClose(); }, onError: (error) => toast.error(error.message) });
  const assets = (lookups.data?.accounts ?? []).filter((row) => row.accountType === 'asset' && row.isPostable);
  return (
    <ActionDialog open={Boolean(bank)} onOpenChange={(open) => !open && onClose()} title={bank?.id ? `Edit ${bank.bankName}` : 'Add collection bank'} className="max-w-2xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.bankName || !form.accountTitle || !form.accountNo || !form.glAccountId} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bank" required>{(field) => <Input id={field.id} value={form.bankName ?? ''} onChange={set('bankName')} placeholder="Habib Bank Limited" />}</Field>
        <Field label="Account title" required>{(field) => <Input id={field.id} value={form.accountTitle ?? ''} onChange={set('accountTitle')} />}</Field>
        <Field label="Branch">{(field) => <Input id={field.id} value={form.branchName ?? ''} onChange={set('branchName')} />}</Field>
        <Field label="Branch code">{(field) => <Input id={field.id} value={form.branchCode ?? ''} onChange={set('branchCode')} />}</Field>
        <Field label="Account number" required>{(field) => <Input id={field.id} value={form.accountNo ?? ''} onChange={set('accountNo')} />}</Field>
        <Field label="IBAN">{(field) => <Input id={field.id} value={form.iban ?? ''} onChange={(event) => setForm({ ...form, iban: event.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="PK00XXXX0000000000000000" />}</Field>
        <Field label="Ledger account" required>{(field) => <Select id={field.id} value={form.glAccountId ?? ''} onChange={set('glAccountId')}><option value="">Choose</option>{assets.map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
        <Field label="Order on voucher">{(field) => <Input id={field.id} type="number" min="0" value={form.sortOrder ?? 0} onChange={set('sortOrder')} />}</Field>
        <Checkbox label="Show on vouchers" checked={Boolean(form.showOnVoucher)} onChange={set('showOnVoucher')} />
        <Checkbox label="Active" checked={form.status === 'active'} onChange={(event) => setForm({ ...form, status: event.target.checked ? 'active' : 'inactive' })} />
      </div>
    </ActionDialog>
  );
}

/** Schematic thumbnail of a template's layout (not a rendering). */
function TemplateThumb({ kind }) {
  const copy = (key) => <span key={key} className="flex flex-1 flex-col gap-1 rounded-sm border border-ink-200 bg-white p-1"><span className="h-1.5 w-3/4 rounded-sm bg-brand-600" /><span className="h-1 rounded-sm bg-ink-200" /><span className="h-1 rounded-sm bg-ink-200" /><span className="mt-auto h-1.5 w-1/2 self-end rounded-sm bg-ink-400" /></span>;
  const body = {
    bank3: <span className="flex h-full gap-1">{[1, 2, 3].map(copy)}</span>,
    bank4: <span className="flex h-full gap-1">{[1, 2, 3, 4].map(copy)}</span>,
    digital: <span className="mx-auto flex h-full w-2/3 flex-col gap-1 rounded-sm border border-ink-200 bg-white p-1.5"><span className="h-1.5 w-1/2 rounded-sm bg-brand-600" /><span className="h-3 rounded-sm bg-gold-300" /><span className="h-1 rounded-sm bg-ink-200" /><span className="h-1 rounded-sm bg-ink-200" /><span className="h-1 w-2/3 rounded-sm bg-ink-200" /></span>,
    statement: <span className="mx-auto flex h-full w-2/3 flex-col gap-1 rounded-sm border border-ink-200 bg-white p-1.5"><span className="h-1.5 w-1/2 rounded-sm bg-brand-600" /><span className="h-1 rounded-sm bg-ink-200" /><span className="h-1 rounded-sm bg-ink-200" /><span className="h-1 rounded-sm bg-ink-200" /><span className="mt-auto h-3 rounded-sm border-t border-dashed border-ink-400 bg-ink-50" /></span>,
    compact: <span className="mx-auto flex h-2/3 w-3/4 flex-col gap-1 self-center rounded-sm border border-ink-200 bg-white p-1.5"><span className="h-1.5 w-1/2 rounded-sm bg-brand-600" /><span className="h-1 rounded-sm bg-ink-200" /><span className="mt-auto h-1.5 w-1/3 self-end rounded-sm bg-ink-400" /></span>,
  }[kind];
  return <span aria-hidden="true" className="flex h-20 items-stretch rounded-lg bg-ink-100 p-2">{body}</span>;
}
