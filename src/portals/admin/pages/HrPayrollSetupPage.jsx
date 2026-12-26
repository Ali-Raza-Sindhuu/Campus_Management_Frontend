import { useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { useHrLookups, useHrMutation, usePayrollSetup } from '@/features/hr/queries';
import { applyPayPackage, createLoan, createTaxSlab, savePayScale } from '@/features/hr/api';
import { ActionDialog, EmployeeCell, Section, rupees, today, typeLabel } from '@/features/hr/components/HrUi';
import { Badge, Button, EmptyState, Field, Input, PageHeader, QueryState, Select, Skeleton, StatusBadge, Tabs } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const pct = (rate) => `${(Number(rate) * 100).toFixed(Number(rate) * 100 % 1 ? 1 : 0)}%`;

/** A-710b Pay setup — docs/13 §11.0: BPS-2026 scales, salary components, structures, TY2027 tax slabs, loans. */
export default function HrPayrollSetupPage() {
  useDocumentTitle('Pay setup');
  const setup = usePayrollSetup();
  const [dialog, setDialog] = useState(null);
  return (
    <div>
      <PageHeader title="Pay setup" description="Basic Pay Scales 2026, the allowance package, income-tax slabs and staff loans used by every payroll run." breadcrumbs={[{ label: 'Payroll', to: '/admin/hr/payroll' }, { label: 'Pay setup' }]} />
      <QueryState query={setup} loading={<Skeleton className="h-96 rounded-xl" />}>{(data) => (
        <Tabs label="Pay setup" tabs={[
          { value: 'scales', label: 'Pay scales', count: data.scales.length, content: <Scales data={data} onEdit={(scale) => setDialog({ kind: 'scale', scale })} /> },
          { value: 'structures', label: 'Employee pay', count: data.employees.length, content: <Structures data={data} onApply={(employee) => setDialog({ kind: 'package', employee })} /> },
          { value: 'components', label: 'Components', count: data.components.length, content: <Components data={data} /> },
          { value: 'tax', label: 'Tax slabs', content: <TaxSlabs data={data} onAdd={() => setDialog({ kind: 'slab' })} /> },
          { value: 'loans', label: 'Loans', count: data.loans.length, content: <Loans data={data} onAdd={() => setDialog({ kind: 'loan' })} /> },
        ]} />
      )}</QueryState>
      {dialog?.kind === 'scale' && <ScaleDialog scale={dialog.scale} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'package' && <PackageDialog employee={dialog.employee} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'slab' && <SlabDialog onClose={() => setDialog(null)} />}
      {dialog?.kind === 'loan' && <LoanDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

function Scales({ data, onEdit }) {
  const columns = [
    { key: 'code', header: 'Scale', cell: (row) => <span className="font-semibold text-ink-900">{row.code}</span> },
    { key: 'minSalary', header: 'Minimum', align: 'right', cell: (row) => rupees(row.minSalary) },
    { key: 'annualIncrement', header: 'Increment', align: 'right', cell: (row) => rupees(row.annualIncrement) },
    { key: 'maxSalary', header: 'Maximum', align: 'right', cell: (row) => rupees(row.maxSalary) },
    { key: 'stages', header: 'Stages', align: 'right', cell: (row) => (Number(row.annualIncrement) ? Math.round((Number(row.maxSalary) - Number(row.minSalary)) / Number(row.annualIncrement)) : '—') },
    { key: 'effectiveFrom', header: 'Effective', cell: (row) => formatDate(row.effectiveFrom) },
    { key: 'employees', header: 'Employees', align: 'right' },
    { key: 'edit', header: '', cell: (row) => <Button size="sm" variant="ghost" onClick={() => onEdit(row)}>Edit</Button> },
  ];
  return (
    <TableCard>
      <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3"><p className="text-[13px] text-ink-500">Federal Basic Pay Scales 2026 (Finance Division, effective 1 July 2026). Basic pay = minimum + increment × stage, capped at the maximum.</p><Button size="sm" onClick={() => onEdit(null)}><Plus className="size-4" />Add scale</Button></div>
      <DataTable caption="Pay scales" columns={columns} rows={data.scales} />
    </TableCard>
  );
}

function Structures({ data, onApply }) {
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.id} name={row.fullName} no={row.employeeNo} /> },
    { key: 'employmentType', header: 'Type', cell: (row) => typeLabel(row.employmentType) },
    { key: 'payScaleCode', header: 'Scale · stage', cell: (row) => (row.payScaleCode ? `${row.payScaleCode} · ${row.payStage}` : <span className="text-ink-400">Not set</span>) },
    { key: 'basicPay', header: 'Basic pay', align: 'right', cell: (row) => rupees(row.basicPay) },
    { key: 'components', header: 'Components', align: 'right', cell: (row) => (Number(row.components) ? row.components : <Badge intent="warning">None</Badge>) },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'apply', header: '', cell: (row) => <Button size="sm" variant={Number(row.components) ? 'ghost' : 'soft'} onClick={() => onApply(row)}>Apply package</Button> },
  ];
  return <TableCard><DataTable caption="Employee pay" columns={columns} rows={data.employees} paginate defaultPageSize={15} /></TableCard>;
}

function Components({ data }) {
  return (
    <Section title="Salary components" description="The BPS package: basic, house rent 45 % of basic, medical 10 % (tax-exempt), conveyance; provident fund 8.33 % for permanent and tenure-track staff; EOBI 1 % of the minimum wage.">
      <ul className="divide-y divide-ink-100">{data.components.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm"><span className="w-28 font-mono text-[13px] font-semibold text-ink-900">{row.code}</span><span className="flex-1 text-ink-700">{row.name}</span>
          <Badge intent={row.componentType === 'deduction' ? 'danger' : 'success'}>{row.componentType}</Badge><span className="w-36 text-right text-[12.5px] text-ink-500">{row.calculation === 'percent' ? `% of ${row.baseCode ?? 'basic'}` : 'fixed amount'}</span><span className="w-20 text-right text-[12.5px] text-ink-500">{row.taxable ? 'taxable' : 'exempt'}</span></li>))}</ul>
    </Section>
  );
}

function TaxSlabs({ data, onAdd }) {
  const years = [...new Set(data.taxSlabs.map((row) => row.fiscalYear))].sort().reverse();
  return (
    <div className="space-y-5">
      {years.map((year) => (
        <Section key={year} title={`Salaried income tax · ${year}`} description="Annual taxable income → fixed amount + rate on the part above the slab start. Payroll divides the annual tax by 12." action={<Button size="sm" variant="secondary" onClick={onAdd}><Plus className="size-4" />Add slab</Button>} bodyClassName="p-0">
          <table className="w-full text-sm"><thead className="bg-ink-25 text-left text-[12.5px] text-ink-500"><tr><th className="px-5 py-2.5 font-medium">Annual income from</th><th className="px-5 py-2.5 font-medium">to</th><th className="px-5 py-2.5 text-right font-medium">Fixed</th><th className="px-5 py-2.5 text-right font-medium">Rate above start</th></tr></thead>
            <tbody className="divide-y divide-ink-100">{data.taxSlabs.filter((row) => row.fiscalYear === year).map((row) => <tr key={row.id}><td className="px-5 py-2.5 tabular-nums">{rupees(row.minAmount)}</td><td className="px-5 py-2.5 tabular-nums">{row.maxAmount ? rupees(row.maxAmount) : 'and above'}</td><td className="px-5 py-2.5 text-right tabular-nums">{rupees(row.fixedAmount)}</td><td className="px-5 py-2.5 text-right tabular-nums">{pct(row.rate)}</td></tr>)}</tbody></table>
        </Section>
      ))}
      {!years.length && <EmptyState title="No tax slabs" description="Add the salaried slabs for the fiscal year." action={<Button onClick={onAdd}>Add slab</Button>} />}
    </div>
  );
}

function Loans({ data, onAdd }) {
  const columns = [
    { key: 'loanNo', header: 'Loan', cell: (row) => <span className="font-mono text-[13px]">{row.loanNo}</span> },
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} /> },
    { key: 'principal', header: 'Principal', align: 'right', cell: (row) => rupees(row.principal) },
    { key: 'monthlyInstallment', header: 'Monthly', align: 'right', cell: (row) => rupees(row.monthlyInstallment) },
    { key: 'remainingBalance', header: 'Outstanding', align: 'right', cell: (row) => <span className="font-semibold">{rupees(row.remainingBalance)}</span> },
    { key: 'startsOn', header: 'From', cell: (row) => formatDate(row.startsOn) },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  return (
    <TableCard>
      <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3"><p className="text-[13px] text-ink-500">Advances recovered in monthly installments by payroll.</p><Button size="sm" onClick={onAdd}><Plus className="size-4" />New loan</Button></div>
      <DataTable caption="Loans" columns={columns} rows={data.loans} empty={<EmptyState title="No loans" description="Staff advances appear here." />} />
    </TableCard>
  );
}

function useForm(initial) {
  const [form, setForm] = useState(initial);
  return [form, (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))];
}
const fail = (error) => toast.error(error.message);

function ScaleDialog({ scale, onClose }) {
  const [form, set] = useForm(scale ? { code: scale.code, name: scale.name, minSalary: scale.minSalary, annualIncrement: scale.annualIncrement, maxSalary: scale.maxSalary, effectiveFrom: scale.effectiveFrom } : { code: '', name: '', minSalary: '', annualIncrement: '', maxSalary: '', effectiveFrom: today() });
  const save = useHrMutation(savePayScale);
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title={scale ? `Edit ${scale.code}` : 'Add pay scale'} description="Changing a scale does not alter salary structures already applied; re-apply the package to move employees to the new figures."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate({ id: scale?.id, ...form }, { onSuccess: () => { toast.success('Pay scale saved'); onClose(); }, onError: fail })}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={set('code')} disabled={Boolean(scale)} placeholder="BPS-18" />}</Field>
        <Field label="Name" required>{(field) => <Input id={field.id} value={form.name} onChange={set('name')} />}</Field>
        <Field label="Minimum (PKR)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.minSalary} onChange={set('minSalary')} />}</Field>
        <Field label="Annual increment (PKR)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.annualIncrement} onChange={set('annualIncrement')} />}</Field>
        <Field label="Maximum (PKR)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.maxSalary} onChange={set('maxSalary')} />}</Field>
        <Field label="Effective from" required>{(field) => <Input id={field.id} type="date" value={form.effectiveFrom} onChange={set('effectiveFrom')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function PackageDialog({ employee, onClose }) {
  const lookups = useHrLookups();
  const [form, set] = useForm({ payScaleId: String(employee.payScaleId ?? ''), payStage: String(employee.payStage ?? 0), startsOn: today() });
  const apply = useHrMutation((body) => applyPayPackage(employee.id, body));
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title={`Apply BPS package · ${employee.fullName}`} description="Ends the current structure the day before and starts the new one."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={apply.isPending} disabled={!form.payScaleId} onClick={() => apply.mutate({ payScaleId: Number(form.payScaleId), payStage: Number(form.payStage || 0), startsOn: form.startsOn }, { onSuccess: () => { toast.success('Pay package applied'); onClose(); }, onError: fail })}>Apply</Button></>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Pay scale" required>{(field) => <Select id={field.id} value={form.payScaleId} onChange={set('payScaleId')}><option value="">Choose</option>{(lookups.data?.payScales ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
        <Field label="Stage">{(field) => <Input id={field.id} inputMode="numeric" value={form.payStage} onChange={set('payStage')} />}</Field>
        <Field label="From">{(field) => <Input id={field.id} type="date" value={form.startsOn} onChange={set('startsOn')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function SlabDialog({ onClose }) {
  const [form, set] = useForm({ fiscalYear: '2026-2027', minAmount: '', maxAmount: '', fixedAmount: '0', rate: '' });
  const save = useHrMutation(createTaxSlab);
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="Add tax slab" description="Amounts are annual. Enter the rate as a percentage."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate({ fiscalYear: form.fiscalYear, minAmount: form.minAmount, maxAmount: form.maxAmount || null, fixedAmount: form.fixedAmount, rate: Number(form.rate) / 100 }, { onSuccess: () => { toast.success('Tax slab added'); onClose(); }, onError: fail })}>Add slab</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Fiscal year" required>{(field) => <Input id={field.id} value={form.fiscalYear} onChange={set('fiscalYear')} placeholder="2026-2027" />}</Field>
        <Field label="Rate (%)" required>{(field) => <Input id={field.id} inputMode="decimal" value={form.rate} onChange={set('rate')} />}</Field>
        <Field label="From (PKR a year)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.minAmount} onChange={set('minAmount')} />}</Field>
        <Field label="To (PKR a year)" helper="Empty for the top slab">{(field) => <Input id={field.id} inputMode="numeric" value={form.maxAmount} onChange={set('maxAmount')} />}</Field>
        <Field label="Fixed amount (PKR)">{(field) => <Input id={field.id} inputMode="numeric" value={form.fixedAmount} onChange={set('fixedAmount')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function LoanDialog({ onClose }) {
  const lookups = useHrLookups();
  const [form, set] = useForm({ employeeId: '', loanNo: `LN-${new Date().getFullYear()}-`, principal: '', monthlyInstallment: '', startsOn: today() });
  const save = useHrMutation(createLoan);
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="New staff loan" description="Recovered from net pay each month from the start date until repaid."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.employeeId} onClick={() => save.mutate({ ...form, employeeId: Number(form.employeeId) }, { onSuccess: () => { toast.success('Loan recorded'); onClose(); }, onError: fail })}>Save loan</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Employee" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.employeeId} onChange={set('employeeId')}><option value="">Choose</option>{(lookups.data?.employees ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.employeeNo}</option>)}</Select>}</Field>
        <Field label="Loan no." required>{(field) => <Input id={field.id} value={form.loanNo} onChange={set('loanNo')} />}</Field>
        <Field label="Starts" required>{(field) => <Input id={field.id} type="date" value={form.startsOn} onChange={set('startsOn')} />}</Field>
        <Field label="Principal (PKR)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.principal} onChange={set('principal')} />}</Field>
        <Field label="Monthly installment (PKR)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.monthlyInstallment} onChange={set('monthlyInstallment')} />}</Field>
      </div>
    </ActionDialog>
  );
}
