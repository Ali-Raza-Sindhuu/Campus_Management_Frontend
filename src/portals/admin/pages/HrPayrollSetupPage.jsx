import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { get, post } from '@/shared/api/httpClient';
import { Button, Field, Input, PageHeader, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const year = new Date().getFullYear();
const fiscalYear = `${year}-${year + 1}`;
export default function HrPayrollSetupPage() {
  useDocumentTitle('Payroll setup — Admin');
  const client = useQueryClient();
  const [tax, setTax] = useState({ fiscalYear, minAmount: '', maxAmount: '', fixedAmount: '0', rate: '0' });
  const [loan, setLoan] = useState({
    employeeId: '',
    loanNo: '',
    principal: '',
    monthlyInstallment: '',
    startsOn: new Date().toISOString().slice(0, 10),
  });
  const query = useQuery({
    queryKey: ['hr', 'payroll', 'setup'],
    queryFn: ({ signal }) => get('admin/hr/payroll/setup', undefined, signal).then((r) => r.data),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['hr', 'payroll', 'setup'] });
  const addTax = useMutation({
    mutationFn: () =>
      post('admin/hr/payroll/tax-slabs', {
        ...tax,
        minAmount: Number(tax.minAmount),
        maxAmount: tax.maxAmount === '' ? null : Number(tax.maxAmount),
        fixedAmount: Number(tax.fixedAmount),
        rate: Number(tax.rate),
      }),
    onSuccess: () => {
      toast.success('Tax slab created');
      refresh();
    },
  });
  const addLoan = useMutation({
    mutationFn: () =>
      post('admin/hr/payroll/loans', {
        ...loan,
        employeeId: Number(loan.employeeId),
        principal: Number(loan.principal),
        monthlyInstallment: Number(loan.monthlyInstallment),
      }),
    onSuccess: () => {
      toast.success('Loan recorded');
      refresh();
    },
  });
  const addScale = useMutation({
    mutationFn: () =>
      post('admin/hr/payroll/pay-scales', { ...scale, minSalary: Number(scale.minSalary), maxSalary: Number(scale.maxSalary) }),
    onSuccess: () => {
      toast.success('Pay scale added');
      refresh();
    },
  });
  const [scale, setScale] = useState({
    code: '',
    name: '',
    minSalary: '',
    maxSalary: '',
    effectiveFrom: new Date().toISOString().slice(0, 10),
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Payroll setup"
        description="Configure pay scales, income tax bands and employee loan recovery."
        actions={
          <Link className="rounded-lg border px-4 py-2 text-sm font-medium" to="/admin/hr/payroll">
            Back to payroll
          </Link>
        }
      />
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Pay scales</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <Field label="Code">
            <Input value={scale.code} onChange={(e) => setScale({ ...scale, code: e.target.value })} />
          </Field>
          <Field label="Name">
            <Input value={scale.name} onChange={(e) => setScale({ ...scale, name: e.target.value })} />
          </Field>
          <Field label="Minimum salary">
            <Input type="number" value={scale.minSalary} onChange={(e) => setScale({ ...scale, minSalary: e.target.value })} />
          </Field>
          <Field label="Maximum salary">
            <Input type="number" value={scale.maxSalary} onChange={(e) => setScale({ ...scale, maxSalary: e.target.value })} />
          </Field>
          <Field label="Effective from">
            <Input
              type="date"
              value={scale.effectiveFrom}
              onChange={(e) => setScale({ ...scale, effectiveFrom: e.target.value })}
            />
          </Field>
        </div>
        <Button className="mt-3" onClick={() => addScale.mutate()}>
          Add pay scale
        </Button>
        <div className="mt-3">
          {(query.data?.scales ?? []).map((s) => (
            <p className="border-b py-2" key={s.id}>
              {s.code} · {s.name} · {s.minSalary}–{s.maxSalary}
            </p>
          ))}
        </div>
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Tax slabs · fiscal year {fiscalYear}</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-5">
          <Field label="Fiscal year">
            <Input value={tax.fiscalYear} onChange={(e) => setTax({ ...tax, fiscalYear: e.target.value })} />
          </Field>
          <Field label="Minimum annual taxable">
            <Input type="number" value={tax.minAmount} onChange={(e) => setTax({ ...tax, minAmount: e.target.value })} />
          </Field>
          <Field label="Maximum (blank = no upper limit)">
            <Input type="number" value={tax.maxAmount} onChange={(e) => setTax({ ...tax, maxAmount: e.target.value })} />
          </Field>
          <Field label="Fixed annual tax">
            <Input type="number" value={tax.fixedAmount} onChange={(e) => setTax({ ...tax, fixedAmount: e.target.value })} />
          </Field>
          <Field label="Rate above minimum (0–1)">
            <Input type="number" step="0.0001" value={tax.rate} onChange={(e) => setTax({ ...tax, rate: e.target.value })} />
          </Field>
        </div>
        <Button className="mt-3" onClick={() => addTax.mutate()}>
          Add tax slab
        </Button>
        <div className="mt-3">
          {(query.data?.taxSlabs ?? []).map((t) => (
            <p className="border-b py-2" key={t.id}>
              {t.fiscalYear} · {t.minAmount}–{t.maxAmount ?? '∞'} · fixed {t.fixedAmount} · rate {t.rate}
            </p>
          ))}
        </div>
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Employee loans</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-5">
          <Field label="Employee">
            <Select value={loan.employeeId} onChange={(e) => setLoan({ ...loan, employeeId: e.target.value })}>
              <option value="">Choose</option>
              {(query.data?.employees ?? []).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeNo} · {e.fullName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Loan number">
            <Input value={loan.loanNo} onChange={(e) => setLoan({ ...loan, loanNo: e.target.value })} />
          </Field>
          <Field label="Principal">
            <Input type="number" value={loan.principal} onChange={(e) => setLoan({ ...loan, principal: e.target.value })} />
          </Field>
          <Field label="Monthly recovery">
            <Input
              type="number"
              value={loan.monthlyInstallment}
              onChange={(e) => setLoan({ ...loan, monthlyInstallment: e.target.value })}
            />
          </Field>
          <Field label="First recovery month">
            <Input type="date" value={loan.startsOn} onChange={(e) => setLoan({ ...loan, startsOn: e.target.value })} />
          </Field>
        </div>
        <Button className="mt-3" onClick={() => addLoan.mutate()}>
          Record loan
        </Button>
        <div className="mt-3">
          {(query.data?.loans ?? []).map((l) => (
            <p className="border-b py-2" key={l.id}>
              {l.employeeNo} · {l.loanNo} · Remaining {l.remainingBalance} · {l.monthlyInstallment}/month · {l.status}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
