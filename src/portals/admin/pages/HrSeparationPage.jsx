import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, CircleDashed, DoorOpen, Plus, XCircle } from 'lucide-react';
import { useHrLookups, useHrMutation, useSeparation, useSeparations } from '@/features/hr/queries';
import { completeSeparation, requestSeparation, reviewSeparation, updateClearance } from '@/features/hr/api';
import { ActionDialog, EmployeeCell, Section, Stepper, rupees, today } from '@/features/hr/components/HrUi';
import { Button, ConfirmDialog, EmptyState, Field, Input, PageHeader, QueryState, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const STEPS = ['Requested', 'Approved', 'Clearing', 'Cleared', 'Completed'];
const STEP = { requested: 0, approved: 2, clearing: 2, cleared: 4, completed: 5, rejected: 0 };
const fail = (error) => toast.error(error.message);

/** A-713 Separations — docs/13 §11.0 HR19–HR20 (design ref 10: exit steps + clearance checklist). */
export default function HrSeparationPage() {
  const { id } = useParams();
  return id ? <Detail id={id} /> : <List />;
}

function List() {
  useDocumentTitle('Separations');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const separations = useSeparations();
  const [creating, setCreating] = useState(Boolean(params.get('employeeId')));
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell name={row.fullName} no={row.employeeNo} hint={row.departmentName} /> },
    { key: 'separationType', header: 'Type', cell: (row) => humanize(row.separationType) },
    { key: 'requestedOn', header: 'Requested', cell: (row) => formatDate(row.requestedOn) },
    { key: 'lastWorkingDay', header: 'Last day', cell: (row) => formatDate(row.lastWorkingDay) },
    { key: 'clearance', header: 'Clearance', cell: (row) => `${row.clearedCount}/${row.clearanceCount}` },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Separations" description="Resignation, retirement or termination: approval, no-demand clearance from each office, final settlement, then access is revoked."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Start separation</Button>} />
      <TableCard className="mt-6">
        <DataTable caption="Separations" columns={columns} rows={separations.data ?? []} loading={separations.isLoading} error={separations.error} onRetry={separations.refetch} onRowClick={(row) => navigate(`/admin/hr/separations/${row.id}`)}
          empty={<EmptyState icon={DoorOpen} title="No separations" description="Start one from here or from an employee profile." />} />
      </TableCard>
      {creating && <StartDialog employeeId={params.get('employeeId') ?? ''} onClose={() => { setCreating(false); if (params.get('employeeId')) setParams({}, { replace: true }); }} />}
    </div>
  );
}

function StartDialog({ employeeId, onClose }) {
  const navigate = useNavigate();
  const lookups = useHrLookups();
  const [form, setForm] = useState({ employeeId, separationType: 'resigned', requestedOn: today(), lastWorkingDay: '', reason: '' });
  useEffect(() => setForm((current) => ({ ...current, employeeId })), [employeeId]);
  const save = useHrMutation(requestSeparation);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="Start separation" description="The request goes for approval; then each office clears the employee."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.employeeId || !form.lastWorkingDay || form.reason.trim().length < 5} onClick={() => save.mutate({ ...form, employeeId: Number(form.employeeId) }, { onSuccess: (row) => { toast.success('Separation requested'); onClose(); if (row?.id) navigate(`/admin/hr/separations/${row.id}`); }, onError: fail })}>Submit request</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Employee" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.employeeId} onChange={set('employeeId')}><option value="">Choose</option>{(lookups.data?.employees ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.employeeNo}</option>)}</Select>}</Field>
        <Field label="Type" required>{(field) => <Select id={field.id} value={form.separationType} onChange={set('separationType')}><option value="resigned">Resignation</option><option value="retired">Retirement</option><option value="terminated">Termination</option></Select>}</Field>
        <Field label="Request date" required>{(field) => <Input id={field.id} type="date" value={form.requestedOn} onChange={set('requestedOn')} />}</Field>
        <Field label="Last working day" required>{(field) => <Input id={field.id} type="date" value={form.lastWorkingDay} min={form.requestedOn} onChange={set('lastWorkingDay')} />}</Field>
        <Field label="Reason" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={form.reason} onChange={set('reason')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function Detail({ id }) {
  const separation = useSeparation(id);
  useDocumentTitle(separation.data ? `Separation · ${separation.data.fullName}` : 'Separation');
  return <QueryState query={separation} loading={<Skeleton className="h-[520px] rounded-xl" />}>{(data) => <SeparationDetail data={data} />}</QueryState>;
}

function SeparationDetail({ data }) {
  const [confirm, setConfirm] = useState(null);
  const review = useHrMutation((decision) => reviewSeparation(data.id, { decision, version: data.version }));
  const clear = useHrMutation(({ clearance, status }) => updateClearance(data.id, clearance.id, { status, version: clearance.version }));
  const complete = useHrMutation(() => completeSeparation(data.id, data.version));
  const { impact, settlement } = data;
  const blockers = [
    ...impact.sections.map((row) => `Teaches ${row.courseCode ?? row.code ?? 'a section'} — reassign it in Academics → Sections`),
    ...(impact.advising ?? []).map((row) => `Advises ${row.batchCode ?? ''} section ${row.code} — name a new advisor`),
    ...(impact.headOf ?? []).map((row) => `Holds the post of ${row.name ?? row.code} — appoint a successor`),
    ...impact.loans.map((row) => `Loan ${row.loanNo} has ${rupees(row.remainingBalance)} outstanding — recovered from the settlement`),
  ];
  const hardBlocked = impact.sections.length + (impact.advising?.length ?? 0) + (impact.headOf?.length ?? 0) > 0;
  const allCleared = data.clearances.every((row) => row.status === 'cleared');
  return (
    <div className="space-y-5">
      <PageHeader title={data.fullName} description={`${data.employeeNo} · ${data.departmentName} · ${humanize(data.separationType)}, last working day ${formatDate(data.lastWorkingDay)}`} breadcrumbs={[{ label: 'Separations', to: '/admin/hr/separations' }]}
        actions={<>
          {data.status === 'requested' && <><Button variant="ghost" loading={review.isPending} onClick={() => review.mutate('reject', { onSuccess: () => toast.success('Request rejected'), onError: fail })}>Reject</Button><Button loading={review.isPending} onClick={() => review.mutate('approve', { onSuccess: () => toast.success('Approved — clearance started'), onError: fail })}>Approve</Button></>}
          {['clearing', 'cleared'].includes(data.status) && <Button disabled={!allCleared || hardBlocked} onClick={() => setConfirm(true)} title={!allCleared ? 'Every office must clear first' : hardBlocked ? 'Resolve the academic handover first' : undefined}>Complete separation</Button>}
        </>} />
      <Section><Stepper steps={STEPS} current={STEP[data.status] ?? 0} label="Separation progress" />{data.status === 'rejected' && <p className="mt-3 text-sm text-danger-700">This request was rejected.</p>}</Section>
      <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13.5px] text-ink-700">“{data.reason}”</p>
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Section title="Office clearances" description="No-demand from each office (handing/taking-over, library, accounts, IT, HR)">
          <ul className="divide-y divide-ink-100">{data.clearances.map((row) => {
            const Icon = row.status === 'cleared' ? CheckCircle2 : row.status === 'blocked' ? XCircle : CircleDashed;
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-3 py-3">
                <Icon className={cn('size-5', row.status === 'cleared' ? 'text-success-700' : row.status === 'blocked' ? 'text-danger-700' : 'text-ink-300')} aria-hidden="true" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-ink-900">{row.officeName}</span><span className="block text-[12px] text-ink-500">{row.status === 'cleared' ? `Cleared ${formatDate(row.clearedAt)}` : row.status === 'blocked' ? `Blocked${row.note ? ` — ${row.note}` : ''}` : 'Pending'}</span></span>
                {['approved', 'clearing'].includes(data.status) && row.status !== 'cleared' && <span className="flex gap-1">{row.status !== 'blocked' && <Button size="sm" variant="ghost" onClick={() => clear.mutate({ clearance: row, status: 'blocked' }, { onError: fail })}>Block</Button>}<Button size="sm" variant="soft" onClick={() => clear.mutate({ clearance: row, status: 'cleared' }, { onSuccess: () => toast.success(`${row.officeName} cleared`), onError: fail })}>Clear</Button></span>}
              </li>
            );
          })}</ul>
        </Section>
        <div className="space-y-5">
          <Section title="Impact" description="Links in Academics and Payroll">
            {blockers.length ? <ul className="space-y-2">{blockers.map((text) => <li key={text} className="flex gap-2 text-[13px] text-ink-700"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden="true" />{text}</li>)}</ul>
              : <p className="flex items-center gap-2 text-sm text-success-700"><CheckCircle2 className="size-4" aria-hidden="true" />No sections, advisees, head posts or loans outstanding.</p>}
          </Section>
          <Section title="Final settlement" description="Estimate; Finance pays the final amount">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-600">Salary for {plural(settlement.salaryDays, 'day')} of the final month</dt><dd className="tabular-nums">{rupees(settlement.salaryAmount)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-600">Earned leave encashment ({settlement.earnedLeaveDays} days)</dt><dd className="tabular-nums">{rupees(settlement.leaveEncashment)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-600">Loan recovery</dt><dd className="tabular-nums text-danger-700">−{rupees(settlement.loanRecovery)}</dd></div>
              <div className="flex justify-between border-t border-ink-200 pt-2 font-semibold"><dt>Payable</dt><dd className="tabular-nums">{rupees(data.settlementAmount ?? settlement.total)}</dd></div>
            </dl>
          </Section>
        </div>
      </div>
      <ConfirmDialog open={Boolean(confirm)} onOpenChange={(open) => !open && setConfirm(null)} title={`Complete separation of ${data.fullName}?`}
        description={`The employee is marked ${data.separationType}, portal access is revoked and open sessions end. Settlement ${rupees(settlement.total)} is recorded.`} confirmLabel="Complete separation" confirmText={data.employeeNo}
        loading={complete.isPending} onConfirm={() => complete.mutate(undefined, { onSuccess: () => { toast.success('Separation completed; access revoked'); setConfirm(null); }, onError: (error) => { fail(error); setConfirm(null); } })} />
    </div>
  );
}
