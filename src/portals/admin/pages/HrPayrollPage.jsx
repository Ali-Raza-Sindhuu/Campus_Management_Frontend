import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, Calculator, CheckCheck, Landmark, Plus, Settings2, Wallet } from 'lucide-react';
import { useHrMutation, usePayrollRun, usePayrollRuns } from '@/features/hr/queries';
import { createPayrollRun, payrollAction } from '@/features/hr/api';
import { ActionDialog, EmployeeCell, Section, Stepper, Tile, rupees, thisMonth } from '@/features/hr/components/HrUi';
import { Badge, Button, ConfirmDialog, Drawer, EmptyState, Field, Input, PageHeader, QueryState, SegmentedControl, Skeleton, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDateTime, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const STEPS = ['Draft', 'Calculated', 'Approved', 'Posted'];
const STEP_INDEX = { draft: 0, calculated: 1, approved: 2, posted: 3 };
const monthName = (month) => new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** A-710 Payroll runs — docs/13 §11.0 (design ref 09: run in steps, variance, second approver, post). HR11–HR13. */
export default function HrPayrollPage() {
  const { runId } = useParams();
  return runId ? <RunDetail id={runId} /> : <RunList />;
}

function RunList() {
  useDocumentTitle('Payroll');
  const navigate = useNavigate();
  const runs = usePayrollRuns();
  const [creating, setCreating] = useState(false);
  const columns = [
    { key: 'month', header: 'Month', cell: (row) => <span><span className="block font-medium text-ink-900">{monthName(row.month)}</span><span className="block text-[12px] text-ink-500">FY {row.fiscalYear}</span></span> },
    { key: 'employeeCount', header: 'Employees', align: 'right' },
    { key: 'grossTotal', header: 'Gross', align: 'right', cell: (row) => rupees(row.grossTotal) },
    { key: 'deductionsTotal', header: 'Deductions', align: 'right', cell: (row) => rupees(row.deductionsTotal) },
    { key: 'taxTotal', header: 'Income tax', align: 'right', cell: (row) => rupees(row.taxTotal) },
    { key: 'netTotal', header: 'Net pay', align: 'right', cell: (row) => <span className="font-semibold text-ink-900">{rupees(row.netTotal)}</span> },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Payroll" description="One run per month: calculate from salary structures and the attendance register, review variances, approve by a second person, then post to Finance."
        actions={<><Button asChild variant="secondary"><Link to="/admin/hr/payroll/setup"><Settings2 className="size-4" />Pay setup</Link></Button><Button onClick={() => setCreating(true)}><Plus className="size-4" />New run</Button></>} />
      <TableCard className="mt-6">
        <DataTable caption="Payroll runs" columns={columns} rows={runs.data ?? []} loading={runs.isLoading} error={runs.error} onRetry={runs.refetch} onRowClick={(row) => navigate(`/admin/hr/payroll/runs/${row.id}`)}
          empty={<EmptyState icon={Wallet} title="No payroll runs yet" description="Create the first monthly run." />} />
      </TableCard>
      <NewRunDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}

function NewRunDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const [month, setMonth] = useState(thisMonth());
  const create = useHrMutation(createPayrollRun);
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="New payroll run" description="Pays every active employee with a salary structure. Joiners are prorated; absences in the register are deducted."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={create.isPending} disabled={!month} onClick={() => create.mutate({ month }, { onSuccess: (run) => { toast.success(`Run for ${monthName(run.month)} created`); onOpenChange(false); navigate(`/admin/hr/payroll/runs/${run.id}`); }, onError: (error) => toast.error(error.message) })}>Create run</Button></>}>
      <Field label="Month" required>{(field) => <Input id={field.id} type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="w-48" />}</Field>
    </ActionDialog>
  );
}

function RunDetail({ id }) {
  const run = usePayrollRun(id);
  useDocumentTitle(run.data ? `Payroll ${run.data.month}` : 'Payroll run');
  return <QueryState query={run} loading={<Skeleton className="h-[560px] rounded-xl" />}>{(data) => <Run run={data} />}</QueryState>;
}

function Run({ run }) {
  const [filter, setFilter] = useState('all');
  const [slipId, setSlipId] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const action = useHrMutation(({ name, body }) => payrollAction(run.id, name, body));
  const go = (name, done) => action.mutate({ name, body: name === 'approve' ? { version: run.version } : undefined }, { onSuccess: () => { toast.success(done); setConfirm(null); }, onError: (error) => { toast.error(error.message); setConfirm(null); } });
  const rows = filter === 'flagged' ? run.payslips.filter((row) => row.flagged) : run.payslips;
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} hint={row.designationTitle} /> },
    { key: 'paidDays', header: 'Days', align: 'right', cell: (row) => <span>{Number(row.paidDays)}{Number(row.absentDays) > 0 && <span className="block text-[11px] text-danger-700">{Number(row.absentDays)} absent</span>}</span> },
    { key: 'gross', header: 'Gross', align: 'right', cell: (row) => rupees(row.gross) },
    { key: 'deductions', header: 'Deductions', align: 'right', cell: (row) => rupees(row.deductions) },
    { key: 'tax', header: 'Tax', align: 'right', cell: (row) => rupees(row.tax) },
    { key: 'net', header: 'Net', align: 'right', cell: (row) => <span className="font-semibold text-ink-900">{rupees(row.net)}</span> },
    { key: 'variance', header: 'vs last month', align: 'right', cell: (row) => (row.variance === null ? <span className="text-ink-400">New</span> : <span className={cn('tabular-nums', row.flagged ? 'font-semibold text-warning-700' : 'text-ink-600')}>{row.flagged && <AlertTriangle className="mr-1 inline size-3.5" aria-hidden="true" />}{row.variance > 0 ? '+' : ''}{(row.variance * 100).toFixed(1)}%</span>) },
  ];
  const slip = run.payslips.find((row) => row.id === slipId);
  return (
    <div className="space-y-5">
      <PageHeader title={`Payroll · ${monthName(run.month)}`} description={`Fiscal year ${run.fiscalYear}`} breadcrumbs={[{ label: 'Payroll', to: '/admin/hr/payroll' }]}
        actions={<>
          {['draft', 'calculated'].includes(run.status) && <Button variant={run.status === 'draft' ? 'primary' : 'secondary'} loading={action.isPending && action.variables?.name === 'calculate'} onClick={() => go('calculate', 'Payroll calculated')}><Calculator className="size-4" />{run.status === 'draft' ? 'Calculate' : 'Recalculate'}</Button>}
          {run.status === 'calculated' && <Button onClick={() => setConfirm('approve')}><CheckCheck className="size-4" />Approve</Button>}
          {run.status === 'approved' && <Button onClick={() => setConfirm('post')}><Landmark className="size-4" />Post to Finance</Button>}
        </>} />
      <Section bodyClassName="p-5">
        <Stepper steps={STEPS} current={run.status === 'posted' ? 4 : STEP_INDEX[run.status]} label="Payroll run progress" />
        <dl className="mt-4 grid gap-x-8 gap-y-2 text-[13px] text-ink-600 sm:grid-cols-3">
          <div>Calculated: <span className="text-ink-900">{run.calculatedAt ? `${run.calculatedByName ?? '—'} · ${formatDateTime(run.calculatedAt)}` : '—'}</span></div>
          <div>Approved: <span className="text-ink-900">{run.approvedAt ? `${run.approvedByName ?? '—'} · ${formatDateTime(run.approvedAt)}` : '—'}</span></div>
          <div>Journal: <span className="text-ink-900">{run.journal ? `${run.journal.entryNo} (${run.journal.status})` : 'Not posted'}</span></div>
        </dl>
        {run.status === 'calculated' && <p className="mt-3 text-[12.5px] text-ink-500">Approval must come from someone other than {run.calculatedByName ?? 'the person who calculated it'} (segregation of duties).</p>}
      </Section>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Employees paid" value={run.employeeCount} />
        <Tile label="Gross" value={rupees(run.grossTotal)} />
        <Tile label="Tax and deductions" value={rupees(Number(run.taxTotal) + Number(run.deductionsTotal))} foot={`Tax ${rupees(run.taxTotal)}`} />
        <Tile label="Net pay" value={rupees(run.netTotal)} foot={run.flagged ? `${plural(run.flagged, 'payslip')} changed more than 10%` : 'No unusual changes'} tone={run.flagged ? 'warn' : 'default'} icon={run.flagged ? AlertTriangle : undefined} />
      </div>
      {run.status === 'draft' ? <EmptyState icon={Calculator} title="Not calculated yet" description="Calculate to create a payslip for every active employee with a salary structure." /> : (
        <TableCard>
          <TableToolbar actions={<SegmentedControl label="Payslips" size="sm" value={filter} onChange={setFilter} items={[{ value: 'all', label: `All ${run.payslips.length}` }, { value: 'flagged', label: `Changed > 10% · ${run.flagged}` }]} />}><span /></TableToolbar>
          <DataTable caption="Payslips" columns={columns} rows={rows} onRowClick={(row) => setSlipId(row.id)} paginate defaultPageSize={15}
            empty={<EmptyState title="No payslips in this view" description="No payslip changed by more than 10% from last month." />} />
        </TableCard>
      )}
      <PayslipDrawer slip={slip} month={run.month} onClose={() => setSlipId(null)} />
      <ConfirmDialog open={confirm === 'approve'} onOpenChange={(open) => !open && setConfirm(null)} intent="primary" title={`Approve payroll for ${monthName(run.month)}?`}
        description={`Net pay ${rupees(run.netTotal)} for ${run.employeeCount} employees. Payslips lock and loan installments are recovered.`} confirmLabel="Approve" loading={action.isPending} onConfirm={() => go('approve', 'Payroll approved')} />
      <ConfirmDialog open={confirm === 'post'} onOpenChange={(open) => !open && setConfirm(null)} intent="primary" title="Post to Finance?"
        description="Creates the payroll journal (salaries expense to salaries payable) for Finance to review. The run becomes read-only." confirmLabel="Post" loading={action.isPending} onConfirm={() => go('post', 'Payroll posted to Finance')} />
    </div>
  );
}

function PayslipDrawer({ slip, month, onClose }) {
  const earnings = slip?.lines.filter((line) => line.lineType === 'earning' || line.lineType === 'allowance') ?? [];
  const deductions = slip?.lines.filter((line) => !earnings.includes(line)) ?? [];
  return (
    <Drawer open={Boolean(slip)} onOpenChange={(value) => !value && onClose()} title={slip?.fullName ?? 'Payslip'} size="preview" formTitle="Payslip" formHint={slip?.payslipNo}
      description={slip ? `${monthName(month)} · ${slip.designationTitle} · ${slip.departmentName}` : undefined}>
      {slip && (
        <div className="grid gap-5 md:grid-cols-2">
          <Lines title="Earnings" lines={earnings} total={slip.gross} totalLabel="Gross" />
          <Lines title="Deductions" lines={deductions} total={Number(slip.deductions) + Number(slip.tax)} totalLabel="Total deducted" negative />
          <div className="flex items-center justify-between rounded-xl bg-brand-50 px-5 py-4 md:col-span-2">
            <span className="text-sm font-medium text-brand-800">Net pay · {plural(Number(slip.paidDays), 'paid day')}{Number(slip.absentDays) ? `, ${Number(slip.absentDays)} absent` : ''}</span>
            <span className="font-display text-2xl font-semibold text-brand-800">{rupees(slip.net)}</span>
          </div>
          {slip.previousNet !== null && <p className="text-[12.5px] text-ink-500 md:col-span-2">Last month net {rupees(slip.previousNet)} {slip.flagged && <Badge intent="warning">changed {(slip.variance * 100).toFixed(1)}%</Badge>}</p>}
        </div>
      )}
    </Drawer>
  );
}

const Lines = ({ title, lines, total, totalLabel, negative }) => (
  <Section title={title}>
    <ul className="divide-y divide-ink-100 text-sm">{lines.map((line, index) => <li key={index} className="flex justify-between gap-3 py-2"><span className="text-ink-700">{line.description}</span><span className="tabular-nums text-ink-900">{negative ? '−' : ''}{rupees(line.amount)}</span></li>)}</ul>
    <p className="mt-2 flex justify-between border-t border-ink-200 pt-2 text-sm font-semibold"><span>{totalLabel}</span><span className="tabular-nums">{negative ? '−' : ''}{rupees(total)}</span></p>
  </Section>
);
