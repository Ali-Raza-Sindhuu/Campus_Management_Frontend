import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FilePlus2, FileStack, ReceiptText } from 'lucide-react';
import { useFinanceLookups, useFinanceMutation, usePayers, useVouchers } from '@/features/finance/queries';
import { createInvoice, generateBilling, previewBilling } from '@/features/finance/api';
import { ActionDialog, Money, PayerCell, PrintVoucherMenu, Stepper, rupees, sourceLabel, today } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, Drawer, EmptyState, Field, Input, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, plural } from '@/shared/lib/format';

/** A-603 Vouchers & invoices — docs/13 §10.0 F5–F9: voucher-centric list, Bill a term wizard, ad hoc invoice. */
export default function FinanceVouchersPage() {
  useDocumentTitle('Vouchers & invoices');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filters = { termId: params.get('term') || undefined, payerType: params.get('payer') || undefined, programId: params.get('program') || undefined, status: params.get('status') || undefined, search: params.get('q') || undefined };
  const setFilter = (key) => (value) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }); };
  const vouchers = useVouchers(filters);
  const lookups = useFinanceLookups();
  const [adhoc, setAdhoc] = useState(false);
  const billing = params.get('bill') === '1';
  const columns = [
    { key: 'challanNo', header: 'Consumer no.', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.challanNo}</span><span className="block text-[11.5px] text-ink-500">{row.invoiceNo}{row.installments > 1 ? ` · instalment ${row.sequence}/${row.installments}` : ''}</span></span> },
    { key: 'payerName', header: 'Payer', cell: (row) => <PayerCell payerType={row.payerType} payerId={row.payerId} name={row.payerName} reference={row.payerReference} hint={row.programCode} /> },
    { key: 'sourceType', header: 'For', cell: (row) => <span>{sourceLabel(row.sourceType)}<span className="block text-[11.5px] text-ink-500">{row.termCode ?? '—'}</span></span> },
    { key: 'dueDate', header: 'Due', cell: (row) => <span>{formatDate(row.dueDate)}<span className="block text-[11.5px] text-ink-500">valid to {formatDate(row.validUntil)}</span></span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} sub={Number(row.paid) > 0 && Number(row.paid) < Number(row.amount) ? `${rupees(row.paid)} paid` : undefined} /> },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'print', header: <span className="sr-only">Print</span>, cell: (row) => <PrintVoucherMenu voucherNo={row.challanNo} label="Print" size="sm" variant="ghost" /> },
  ];
  const chips = [filters.termId && 'term', filters.payerType && 'payer', filters.programId && 'program', filters.status && 'status', filters.search && 'q'].filter(Boolean);
  return (
    <div>
      <PageHeader title="Vouchers & invoices" description="Every fee voucher issued — term fees, Admissions processing and admission fees, fines. Click a row for the invoice, its instalments, payments and journal."
        actions={<><Button variant="secondary" onClick={() => setAdhoc(true)}><FilePlus2 className="size-4" />New invoice</Button><Button onClick={() => setFilter('bill')('1')}><FileStack className="size-4" />Bill a term</Button></>} />
      <TableCard className="mt-6">
        <TableToolbar chips={chips.map((key) => ({ key, label: {
          q: `“${filters.search}”`, payer: filters.payerType === 'student' ? 'Students' : 'Applicants', status: filters.status?.replace('_', ' '),
          term: (lookups.data?.terms ?? []).find((row) => String(row.id) === filters.termId)?.code ?? 'Term',
          program: (lookups.data?.programs ?? []).find((row) => String(row.id) === filters.programId)?.code ?? 'Programme',
        }[key], onRemove: () => setFilter(key)('') }))} onClearAll={() => setParams({}, { replace: true })}>
          <SearchInput value={filters.search ?? ''} onChange={setFilter('q')} placeholder="Consumer no, invoice, name, reg. no" label="Search vouchers" />
          <FilterSelect label="Term" value={filters.termId ?? ''} onChange={setFilter('term')} options={(lookups.data?.terms ?? []).map((row) => ({ value: String(row.id), label: row.code }))} />
          <FilterSelect label="Payer" value={filters.payerType ?? ''} onChange={setFilter('payer')} options={[{ value: 'student', label: 'Students' }, { value: 'applicant', label: 'Applicants' }]} />
          <FilterSelect label="Programme" value={filters.programId ?? ''} onChange={setFilter('program')} options={(lookups.data?.programs ?? []).map((row) => ({ value: String(row.id), label: row.code }))} />
          <FilterSelect label="Status" value={filters.status ?? ''} onChange={setFilter('status')} options={['unpaid', 'partially_paid', 'paid', 'overdue', 'expired'].map((value) => ({ value, label: value.replace('_', ' ').replace(/^\w/, (c) => c.toUpperCase()) }))} />
        </TableToolbar>
        <DataTable caption="Vouchers" columns={columns} rows={vouchers.data ?? []} loading={vouchers.isLoading} error={vouchers.error} onRetry={vouchers.refetch} paginate defaultPageSize={20}
          onRowClick={(row) => navigate(`/admin/finance/invoices/${row.invoiceId}`)} filtered={chips.length > 0} onClearFilters={() => setParams({}, { replace: true })}
          empty={<EmptyState icon={ReceiptText} title="No vouchers" description="Bill a term to issue the semester vouchers, or create an ad hoc invoice." />} />
      </TableCard>
      <BillingWizard open={billing} onClose={() => setFilter('bill')('')} />
      <AdhocDialog open={adhoc} onOpenChange={setAdhoc} />
    </div>
  );
}

const plusDays = (days) => { const date = new Date(); date.setDate(date.getDate() + days); return date.toISOString().slice(0, 10); };

function BillingWizard({ open, onClose }) {
  const navigate = useNavigate();
  const lookups = useFinanceLookups();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ termId: '', batchIds: [], issueDate: today(), dueDate: plusDays(14) });
  const [preview, setPreview] = useState(null);
  const runPreview = useFinanceMutation(previewBilling);
  const generate = useFinanceMutation(generateBilling);
  const close = () => { setStep(0); setPreview(null); onClose(); };
  const body = { termId: Number(form.termId), batchIds: form.batchIds.map(Number), issueDate: form.issueDate, dueDate: form.dueDate };
  const toPreview = () => runPreview.mutate(body, { onSuccess: (data) => { setPreview(data); setStep(2); }, onError: (error) => toast.error(error.message) });
  const toggle = (id) => setForm((current) => ({ ...current, batchIds: current.batchIds.includes(id) ? current.batchIds.filter((value) => value !== id) : [...current.batchIds, id] }));
  const batches = lookups.data?.batches ?? [];
  const byProgram = Object.entries(batches.reduce((groups, batch) => ({ ...groups, [batch.programCode]: [...(groups[batch.programCode] ?? []), batch] }), {}));
  const term = (lookups.data?.terms ?? []).find((row) => String(row.id) === form.termId);
  return (
    <Drawer open={open} onOpenChange={(value) => !value && close()} title="Bill a term" formTitle="Term billing" formHint={term?.code ?? 'Choose a term'} size="wide"
      description="Issues one invoice and voucher per active student from the approved fee structure, with scholarships as concessions. Students already billed are skipped."
      footer={<>
        {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
        {step === 0 && <Button disabled={!form.termId || !form.dueDate || form.dueDate < form.issueDate} onClick={() => setStep(1)}>Next: choose batches</Button>}
        {step === 1 && <Button loading={runPreview.isPending} disabled={!form.batchIds.length} onClick={toPreview}>Preview vouchers</Button>}
        {step === 2 && <Button loading={generate.isPending} disabled={!preview?.billable} onClick={() => generate.mutate(body, { onSuccess: (result) => { toast.success(`${plural(result.created, 'voucher')} issued · ${rupees(result.total)}`); close(); navigate(`/admin/finance/invoices?term=${form.termId}`); }, onError: (error) => toast.error(error.message) })}>Issue {plural(preview?.billable ?? 0, 'voucher')}</Button>}
      </>}>
      <Stepper steps={['Term and dates', 'Batches', 'Preview and issue']} current={step} label="Billing steps" />
      <div className="mt-6">
        {step === 0 && (
          <div className="grid max-w-2xl gap-4 sm:grid-cols-3">
            <Field label="Term" required className="sm:col-span-3">{(field) => <Select id={field.id} value={form.termId} onChange={(event) => setForm({ ...form, termId: event.target.value })}><option value="">Choose</option>{(lookups.data?.terms ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name} ({row.yearLabel})</option>)}</Select>}</Field>
            <Field label="Issue date" required>{(field) => <Input id={field.id} type="date" value={form.issueDate} onChange={(event) => setForm({ ...form, issueDate: event.target.value })} />}</Field>
            <Field label="Due date" required helper="Late fee runs from the day after.">{(field) => <Input id={field.id} type="date" min={form.issueDate} value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} />}</Field>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-[13px] text-ink-600">Choose the batches to bill for <span className="font-semibold text-ink-900">{term?.name}</span>. Only active students are billed.</p>
            {byProgram.map(([program, rows]) => (
              <fieldset key={program} className="rounded-xl border border-ink-200 p-4">
                <legend className="px-1 text-[13px] font-semibold text-ink-900">{program}</legend>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{rows.map((batch) => <Checkbox key={batch.id} checked={form.batchIds.includes(batch.id)} onChange={() => toggle(batch.id)} label={<span>{batch.code} <span className="text-ink-500">· {plural(batch.students, 'student')}</span></span>} />)}</div>
              </fieldset>
            ))}
          </div>
        )}
        {step === 2 && preview && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              {[['To issue', preview.billable], ['Skipped', preview.skipped], ['Total billed', rupees(preview.total)], ['Concessions', rupees(preview.concessions)]].map(([label, value]) => <div key={label} className="rounded-xl bg-ink-50 px-4 py-3"><p className="text-[12.5px] text-ink-500">{label}</p><p className="mt-1 font-display text-xl font-semibold tabular-nums text-ink-900">{value}</p></div>)}
            </div>
            <div className="overflow-hidden rounded-xl border border-ink-200">
              <table className="w-full text-[13px]">
                <thead className="bg-ink-50 text-left text-ink-500"><tr><th className="px-3 py-2 font-medium">Student</th><th className="px-3 py-2 font-medium">Lines</th><th className="px-3 py-2 text-right font-medium">Total</th></tr></thead>
                <tbody className="divide-y divide-ink-100">
                  {preview.students.map((row) => (
                    <tr key={row.studentId} className={row.skip ? 'bg-ink-50/60 text-ink-500' : undefined}>
                      <td className="px-3 py-2 align-top"><span className="block font-medium text-ink-900">{row.fullName}</span><span className="font-mono text-[11.5px]">{row.registrationNo}</span> <span className="text-[11.5px]">· {row.batchCode}</span></td>
                      <td className="px-3 py-2 align-top">{row.skip ? <Badge intent="neutral">{row.skip}</Badge> : (
                        <span className="flex flex-wrap gap-1.5">{row.lines.map((line, index) => <Badge key={index} intent={line.amount < 0 ? 'success' : line.code === 'TAX_236I' ? 'warning' : 'neutral'}>{line.amount < 0 ? line.description : line.code} {rupees(line.amount)}</Badge>)}{row.structure?.basis === 'per_credit_hour' && <Badge intent="info">{row.credits} credits</Badge>}</span>
                      )}</td>
                      <td className="px-3 py-2 text-right align-top font-semibold tabular-nums">{row.skip ? '—' : rupees(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!preview.billable && <p className="text-[13px] text-ink-600">Nothing to issue — every student in these batches is already billed or has no approved fee structure.</p>}
          </div>
        )}
      </div>
    </Drawer>
  );
}

function AdhocDialog({ open, onOpenChange }) {
  const lookups = useFinanceLookups();
  const [term, setTerm] = useState('');
  const payers = usePayers(term);
  const create = useFinanceMutation(createInvoice);
  const navigate = useNavigate();
  const [form, setForm] = useState({ payer: null, termId: '', dueDate: plusDays(14), notes: '', lines: [{ feeHeadId: '', description: '', amount: '' }] });
  const heads = (lookups.data?.feeHeads ?? []).filter((head) => !['CONCESSION', 'TAX_236I', 'LATE_FEE'].includes(head.code));
  const lines = form.lines.filter((line) => line.feeHeadId && Number(line.amount) > 0);
  const submit = () => create.mutate({ payerType: form.payer.payerType, payerId: form.payer.id, termId: form.termId ? Number(form.termId) : null, issueDate: today(), dueDate: form.dueDate, notes: form.notes || undefined,
    lines: lines.map((line) => ({ feeHeadId: Number(line.feeHeadId), description: line.description || heads.find((head) => String(head.id) === line.feeHeadId)?.name, amount: Number(line.amount) })) },
  { onSuccess: (invoice) => { toast.success(`Invoice ${invoice.invoiceNo} issued`); onOpenChange(false); navigate(`/admin/finance/invoices/${invoice.id}`); }, onError: (error) => toast.error(error.message) });
  const setLine = (index, key, value) => setForm({ ...form, lines: form.lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)) });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="New ad hoc invoice" description="For charges outside term billing: hostel, transcript, ID card replacement, re-sit fee." className="max-w-3xl"
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={create.isPending} disabled={!form.payer || !lines.length} onClick={submit}>Issue invoice · {rupees(lines.reduce((sum, line) => sum + Number(line.amount), 0))}</Button></>}>
      <div className="space-y-4">
        {form.payer ? (
          <div className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-[13px]"><span><span className="font-semibold text-ink-900">{form.payer.name}</span> · <span className="font-mono">{form.payer.reference}</span> · {form.payer.payerType}</span><Button variant="ghost" size="sm" onClick={() => setForm({ ...form, payer: null })}>Change</Button></div>
        ) : (
          <Field label="Student or applicant" required>{(field) => (
            <div>
              <Input id={field.id} value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Name, registration or application number" autoComplete="off" />
              {term.length >= 2 && <ul className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-ink-200">{(payers.data ?? []).map((row) => <li key={`${row.payerType}${row.id}`}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => setForm({ ...form, payer: row })}>{row.name} <span className="font-mono text-ink-500">{row.reference}</span> <span className="text-ink-500">· {row.payerType}</span></button></li>)}{payers.data?.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-500">No match</li>}</ul>}
            </div>
          )}</Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Term">{(field) => <Select id={field.id} value={form.termId} onChange={(event) => setForm({ ...form, termId: event.target.value })}><option value="">Not term-specific</option>{(lookups.data?.terms ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
          <Field label="Due date" required>{(field) => <Input id={field.id} type="date" min={today()} value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} />}</Field>
        </div>
        {form.lines.map((line, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_9rem]">
            <Select aria-label={`Head ${index + 1}`} value={line.feeHeadId} onChange={(event) => setLine(index, 'feeHeadId', event.target.value)}><option value="">Fee head</option>{heads.map((head) => <option key={head.id} value={String(head.id)}>{head.name}</option>)}</Select>
            <Input aria-label={`Description ${index + 1}`} value={line.description} onChange={(event) => setLine(index, 'description', event.target.value)} placeholder="Description on the voucher" />
            <Input aria-label={`Amount ${index + 1}`} type="number" min="1" className="text-right" value={line.amount} onChange={(event) => setLine(index, 'amount', event.target.value)} placeholder="PKR" />
          </div>
        ))}
        <Button variant="secondary" size="sm" onClick={() => setForm({ ...form, lines: [...form.lines, { feeHeadId: '', description: '', amount: '' }] })}>Add line</Button>
      </div>
    </ActionDialog>
  );
}
