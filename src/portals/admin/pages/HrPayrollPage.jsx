import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get, post } from '@/shared/api/httpClient';
import { Button, Field, Input, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const currentMonth = new Date().toISOString().slice(0, 7);
const currentFiscal = `${currentMonth.slice(0, 4)}-${String(Number(currentMonth.slice(0, 4)) + 1)}`;
export default function HrPayrollPage() {
  useDocumentTitle('Payroll — Admin');
  const client = useQueryClient();
  const [runId, setRunId] = useState('');
  const [runForm, setRunForm] = useState({ month: currentMonth, fiscalYear: currentFiscal });
  const [component, setComponent] = useState({
    code: '',
    name: '',
    componentType: 'allowance',
    calculation: 'fixed',
    defaultAmount: '0',
    taxable: false,
  });
  const [structure, setStructure] = useState({ employeeId: '', componentId: '', amount: '', startsOn: `${currentMonth}-01` });
  const runs = useQuery({
    queryKey: ['hr', 'payroll-runs'],
    queryFn: ({ signal }) => get('admin/hr/payroll-runs', undefined, signal).then((r) => r.data),
  });
  const setup = useQuery({
    queryKey: ['hr', 'payroll', 'setup'],
    queryFn: ({ signal }) => get('admin/hr/payroll/setup', undefined, signal).then((r) => r.data),
  });
  const detail = useQuery({
    queryKey: ['hr', 'payroll-run', runId],
    queryFn: ({ signal }) => get(`admin/hr/payroll-runs/${runId}`, undefined, signal).then((r) => r.data),
    enabled: Boolean(runId),
  });
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['hr', 'payroll-runs'] });
    if (runId) client.invalidateQueries({ queryKey: ['hr', 'payroll-run', runId] });
    client.invalidateQueries({ queryKey: ['hr', 'payroll', 'setup'] });
  };
  const createRun = useMutation({
    mutationFn: () => post('admin/hr/payroll-runs', runForm),
    onSuccess: (r) => {
      setRunId(String(r.data.id));
      toast.success('Payroll run created');
      refresh();
    },
  });
  const calculate = useMutation({
    mutationFn: () => post(`admin/hr/payroll-runs/${runId}/calculate`),
    onSuccess: () => {
      toast.success('Payroll calculated');
      refresh();
    },
  });
  const approve = useMutation({
    mutationFn: () => post(`admin/hr/payroll-runs/${runId}/approve`, { version: detail.data.version }),
    onSuccess: () => {
      toast.success('Payroll approved');
      refresh();
    },
  });
  const sendToFinance = useMutation({
    mutationFn: () => post(`admin/hr/payroll-runs/${runId}/post`),
    onSuccess: () => {
      toast.success('Finance journal draft created');
      refresh();
      client.invalidateQueries({ queryKey: ['finance', 'accounting'] });
    },
  });
  const addComponent = useMutation({
    mutationFn: () =>
      post('admin/hr/payroll/salary-components', { ...component, defaultAmount: Number(component.defaultAmount) }),
    onSuccess: () => {
      toast.success('Salary component created');
      refresh();
    },
  });
  const assign = useMutation({
    mutationFn: () =>
      post('admin/hr/payroll/salary-structures', {
        ...structure,
        employeeId: Number(structure.employeeId),
        componentId: Number(structure.componentId),
        amount: Number(structure.amount),
      }),
    onSuccess: () => {
      toast.success('Salary component assigned');
      refresh();
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Payroll"
        description="Set employee pay components, calculate monthly payslips, review totals and approve a run."
        actions={
          <a href="/admin/hr/payroll/setup" className="rounded-lg border px-4 py-2 text-sm font-medium">
            Tax, loans &amp; pay scales
          </a>
        }
      />
      <section className="rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="font-semibold">Payroll setup</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Field label="Component code">
            <Input value={component.code} onChange={(e) => setComponent({ ...component, code: e.target.value.toUpperCase() })} />
          </Field>
          <Field label="Name">
            <Input value={component.name} onChange={(e) => setComponent({ ...component, name: e.target.value })} />
          </Field>
          <Field label="Type">
            <Select
              value={component.componentType}
              onChange={(e) => setComponent({ ...component, componentType: e.target.value })}
            >
              <option value="allowance">Allowance</option>
              <option value="deduction">Deduction</option>
            </Select>
          </Field>
          <Field label="Calculation">
            <Select value={component.calculation} onChange={(e) => setComponent({ ...component, calculation: e.target.value })}>
              <option value="fixed">Fixed amount</option>
              <option value="percent">Percent of basic or selected base</option>
            </Select>
          </Field>
          <Field label="Default amount">
            <Input
              type="number"
              min="0"
              value={component.defaultAmount}
              onChange={(e) => setComponent({ ...component, defaultAmount: e.target.value })}
            />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2">
            <input
              type="checkbox"
              checked={component.taxable}
              onChange={(e) => setComponent({ ...component, taxable: e.target.checked })}
            />{' '}
            Taxable earning
          </label>
        </div>
        <Button className="mt-3" onClick={() => addComponent.mutate()}>
          Add component
        </Button>
        <div className="mt-4 flex flex-wrap gap-2">
          {(setup.data?.components ?? []).map((c) => (
            <span key={c.id} className="rounded-full bg-ink-100 px-3 py-1 text-xs">
              {c.code} · {c.componentType} · {c.calculation}
            </span>
          ))}
        </div>
        <div className="mt-6 border-t pt-4">
          <h3 className="font-medium">Assign pay to an employee</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-4">
            <Field label="Employee">
              <Select value={structure.employeeId} onChange={(e) => setStructure({ ...structure, employeeId: e.target.value })}>
                <option value="">Choose</option>
                {(setup.data?.employees ?? []).map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeNo} · {e.fullName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Component">
              <Select value={structure.componentId} onChange={(e) => setStructure({ ...structure, componentId: e.target.value })}>
                <option value="">Choose</option>
                {(setup.data?.components ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Amount">
              <Input
                type="number"
                min="0"
                value={structure.amount}
                onChange={(e) => setStructure({ ...structure, amount: e.target.value })}
              />
            </Field>
            <Field label="Effective from">
              <Input
                type="date"
                value={structure.startsOn}
                onChange={(e) => setStructure({ ...structure, startsOn: e.target.value })}
              />
            </Field>
          </div>
          <Button
            className="mt-3"
            variant="secondary"
            disabled={!structure.employeeId || !structure.componentId || !structure.amount}
            onClick={() => assign.mutate()}
          >
            Assign component
          </Button>
        </div>
      </section>
      <section className="rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="font-semibold">Create monthly payroll run</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Month">
            <Input type="month" value={runForm.month} onChange={(e) => setRunForm({ ...runForm, month: e.target.value })} />
          </Field>
          <Field label="Fiscal year">
            <Input value={runForm.fiscalYear} onChange={(e) => setRunForm({ ...runForm, fiscalYear: e.target.value })} />
          </Field>
          <Button onClick={() => createRun.mutate()}>Create draft run</Button>
        </div>
      </section>
      <section className="overflow-auto rounded-xl border border-ink-200 bg-white">
        <h2 className="border-b px-5 py-4 font-semibold">Payroll runs</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-500">
              <th className="p-3">Month</th>
              <th>Status</th>
              <th>Employees</th>
              <th>Gross</th>
              <th>Deductions</th>
              <th>Tax</th>
              <th>Net</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(runs.data ?? []).map((r) => (
              <tr key={r.id} className="border-b">
                <td className="p-3">{r.month}</td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td>{r.employeeCount}</td>
                <td>{Number(r.grossTotal).toFixed(2)}</td>
                <td>{Number(r.deductionsTotal).toFixed(2)}</td>
                <td>{Number(r.taxTotal).toFixed(2)}</td>
                <td>{Number(r.netTotal).toFixed(2)}</td>
                <td>
                  <Button size="sm" variant="secondary" onClick={() => setRunId(String(r.id))}>
                    Review
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {detail.data && (
        <section className="space-y-4 rounded-xl border border-ink-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Review · {detail.data.month}</h2>
              <p className="text-sm text-ink-500">
                Fiscal year {detail.data.fiscalYear} · {detail.data.payslips.length} payslips
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={detail.data.status} />
              {detail.data.status === 'draft' && (
                <Button loading={calculate.isPending} onClick={() => calculate.mutate()}>
                  Calculate
                </Button>
              )}
              {detail.data.status === 'calculated' && (
                <Button loading={approve.isPending} onClick={() => approve.mutate()}>
                  Approve
                </Button>
              )}
              {detail.data.status === 'approved' && (
                <Button loading={sendToFinance.isPending} onClick={() => sendToFinance.mutate()}>
                  Send to Finance
                </Button>
              )}
            </div>
          </div>
          <div className="space-y-3">
            {detail.data.payslips.map((s) => (
              <details key={s.id} className="rounded-lg border p-3">
                <summary className="cursor-pointer">
                  <span className="font-mono">{s.employeeNo}</span> · {s.fullName} · Gross {Number(s.gross).toFixed(2)} · Net{' '}
                  {Number(s.net).toFixed(2)}
                </summary>
                <div className="mt-3 space-y-1">
                  {(s.lines ?? []).map((line, index) => (
                    <p className="flex justify-between text-sm" key={`${line.lineCode}-${index}`}>
                      <span>
                        {line.description} · {line.lineType}
                      </span>
                      <span>{Number(line.amount).toFixed(2)}</span>
                    </p>
                  ))}
                </div>
              </details>
            ))}
          </div>
          <p className="text-xs text-ink-500">
            Approved payroll must be sent to Finance, where an authorized Finance user posts its balanced journal.
          </p>
        </section>
      )}
    </div>
  );
}
