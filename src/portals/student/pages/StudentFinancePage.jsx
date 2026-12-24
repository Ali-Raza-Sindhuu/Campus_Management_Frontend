import { useState } from 'react';
import { toast } from 'sonner';
import { GraduationCap, Printer, ShieldAlert } from 'lucide-react';
import { useApplyForScholarship, useMyAccount, useMyScholarships } from '@/features/finance/queries';
import { PrintVoucherMenu, Section, Tile, methodLabel, sourceLabel } from '@/features/finance/components/FinanceUi';
import { Badge, Button, EmptyState, Field, PageHeader, QueryState, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatMoney, humanize } from '@/shared/lib/format';

/** S-08 Fees & challans — docs/14: balance, open vouchers to print (5 templates), statement, receipts, holds, scholarships. */
export default function StudentFinancePage() {
  useDocumentTitle('Fees & challans');
  const account = useMyAccount();
  return (
    <div className="space-y-5">
      <PageHeader title="Fees & challans" description="Print your fee voucher, pay at any listed bank or through 1Bill / Kuickpay, and see your receipts once Finance confirms the payment (usually the next working day)." />
      <QueryState query={account} loading={<Skeleton className="h-[520px] rounded-xl" />}>{(data) => <Account data={data} />}</QueryState>
      <Scholarships />
    </div>
  );
}

function Account({ data }) {
  return (
    <>
      {data.holds.length > 0 && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger-200 bg-danger-50 p-4 text-[13.5px] text-danger-800">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p><span className="font-semibold">Finance hold on your account.</span> Course registration, result cards and transcripts are blocked until the overdue balance of {formatMoney(data.overdue)} is paid. The hold lifts automatically once Finance confirms the payment.</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Total charged" value={formatMoney(data.billed)} />
        <Tile label="Paid" value={formatMoney(data.received)} />
        <Tile label="Balance" value={formatMoney(data.outstanding)} tone={Number(data.overdue) > 0 ? 'warn' : 'default'} foot={Number(data.overdue) ? `${formatMoney(data.overdue)} is past due — late fee applies` : 'Nothing past due'} />
        <Tile label="Scholarships" value={data.awards.filter((row) => row.status === 'active').length} foot={data.awards.filter((row) => row.status === 'active').map((row) => row.schemeName).join(', ') || 'None active'} />
      </div>
      <Section title="Vouchers to pay" description="Choose a layout when printing — bank challan with copies, a 1Bill / Kuickpay page, or a full fee statement.">
        {data.vouchers.length === 0 ? <p className="text-sm text-ink-500">Nothing to pay right now.</p> : (
          <ul className="divide-y divide-ink-100 text-[13.5px]">
            {data.vouchers.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><span className="block font-semibold text-ink-900">{formatMoney(Number(row.amount) - Number(row.paid))}{row.installments > 1 && <span className="font-normal text-ink-500"> · instalment {row.sequence} of {row.installments}</span>}</span><span className="text-ink-500">Consumer no. <span className="font-mono text-ink-800">{row.challanNo}</span> · due {formatDate(row.dueDate)}</span></span>
                <span className="flex items-center gap-2"><StatusBadge status={row.status} /><PrintVoucherMenu voucherNo={row.challanNo} scope="student" label="Print voucher" /></span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Invoices">
          {data.invoices.length === 0 ? <p className="text-sm text-ink-500">No invoices yet.</p> : (
            <ul className="divide-y divide-ink-100 text-[13px]">{data.invoices.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><span><span className="font-mono">{row.invoiceNo}</span> · {sourceLabel(row.sourceType)} {row.termCode ?? ''}<span className="block text-ink-500">due {formatDate(row.dueDate)}{Number(row.balance) > 0 ? ` · ${formatMoney(row.balance)} open` : ''}</span></span><span className="flex items-center gap-2"><span className="tabular-nums">{formatMoney(row.total)}</span><StatusBadge status={row.status} /></span></li>)}</ul>
          )}
        </Section>
        <Section title="Receipts">
          {data.payments.length === 0 ? <p className="text-sm text-ink-500">No payments yet.</p> : (
            <ul className="divide-y divide-ink-100 text-[13px]">{data.payments.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><span><span className="font-mono">{row.receiptNo}</span><span className="block text-ink-500">{formatDate(row.paidOn)} · {methodLabel(row.method)}</span></span><span className="flex items-center gap-2"><span className="tabular-nums">{formatMoney(row.amount)}</span><StatusBadge status={row.status} label={row.status === 'pending_verification' ? 'Being checked' : undefined} />{row.status === 'verified' && <a href={`/print/receipt/${row.id}?as=student`} target="_blank" rel="noreferrer" className="rounded-md p-1 text-brand-700 hover:bg-brand-50" aria-label={`Print receipt ${row.receiptNo}`}><Printer className="size-4" /></a>}</span></li>)}</ul>
          )}
        </Section>
      </div>
      <Section title="Statement of account" description="Charges and payments in date order with your running balance." bodyClassName={data.statement.length ? 'p-0' : undefined}>
        {!data.statement.length ? <p className="text-sm text-ink-500">No charges or payments yet.</p> : <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="border-b border-ink-200 bg-ink-50 text-left text-ink-500"><tr><th className="px-5 py-2 font-medium">Date</th><th className="py-2 font-medium">Description</th><th className="py-2 text-right font-medium">Charged</th><th className="py-2 text-right font-medium">Paid</th><th className="px-5 py-2 text-right font-medium">Balance</th></tr></thead>
            <tbody className="divide-y divide-ink-100">{data.statement.map((row, index) => <tr key={index}><td className="px-5 py-2">{formatDate(row.date)}</td><td className="py-2">{row.description} <span className="font-mono text-[11.5px] text-ink-500">{row.reference}</span></td><td className="py-2 text-right tabular-nums">{Number(row.debit) ? formatMoney(row.debit) : ''}</td><td className="py-2 text-right tabular-nums text-success-700">{Number(row.credit) ? formatMoney(row.credit) : ''}</td><td className="px-5 py-2 text-right font-semibold tabular-nums">{formatMoney(row.balance)}</td></tr>)}</tbody>
          </table>
        </div>}
      </Section>
    </>
  );
}

function Scholarships() {
  const query = useMyScholarships();
  const apply = useApplyForScholarship();
  const [form, setForm] = useState({ schemeId: '', statement: '' });
  const applyable = (query.data?.schemes ?? []).filter((row) => !/automatic/i.test(row.howToApply ?? ''));
  return (
    <Section title="Scholarships" description="Apply for need-based, sports, Hafiz-e-Quran or employee-ward schemes. Merit scholarships are awarded automatically at admission.">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-3">
          <Field label="Scheme" required>{(field) => <Select id={field.id} value={form.schemeId} onChange={(event) => setForm({ ...form, schemeId: event.target.value })}><option value="">Choose a scheme</option>{applyable.map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
          <Field label="Why you qualify" required helper="At least 10 characters. Attach documents at the Finance office if asked.">{(field) => <Textarea id={field.id} rows={4} value={form.statement} onChange={(event) => setForm({ ...form, statement: event.target.value })} />}</Field>
          <Button loading={apply.isPending} disabled={!form.schemeId || form.statement.trim().length < 10} onClick={() => apply.mutate({ schemeId: Number(form.schemeId), statement: form.statement }, { onSuccess: () => { toast.success('Application submitted — Finance will review it'); setForm({ schemeId: '', statement: '' }); }, onError: (error) => toast.error(error.message) })}>Apply</Button>
        </div>
        <div>
          <h4 className="mb-2 text-[13px] font-semibold text-ink-900">Your applications</h4>
          {(query.data?.applications ?? []).length === 0 ? <EmptyState icon={GraduationCap} title="No applications" className="py-6" /> : (
            <ul className="divide-y divide-ink-100 text-[13px]">{query.data.applications.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><span>{row.schemeName}<span className="block text-ink-500">{formatDate(row.createdAt)}</span></span><StatusBadge status={row.status} label={humanize(row.status)} /></li>)}</ul>
          )}
          {applyable.length > 0 && <p className="mt-3 text-[12.5px] text-ink-500">{applyable.map((row) => <Badge key={row.id} className="mb-1 mr-1">{row.name}</Badge>)}</p>}
        </div>
      </div>
    </Section>
  );
}
