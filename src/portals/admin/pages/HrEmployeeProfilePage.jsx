import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BookOpen, CalendarDays, Copy, Crown, KeyRound, Pencil, Plane, Wallet } from 'lucide-react';
import { useEmployee, useHrLookups, useHrMutation } from '@/features/hr/queries';
import { activateEmployee, appointHead, applyPayPackage, setEmployeeStatus } from '@/features/hr/api';
import { ActionDialog, Avatar, Progress, Section, Tile, rupees, today, typeLabel } from '@/features/hr/components/HrUi';
import { Badge, Button, ConfirmDialog, DescriptionList, EmptyState, Field, Input, QueryState, Select, Skeleton, StatusBadge, Tabs } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime, formatNumber, humanize, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const years = (days) => (days >= 365 ? `${Math.floor(days / 365)} yr ${Math.floor((days % 365) / 30)} mo` : `${days} days`);
const DAY_TONE = { present: 'bg-success-700', late: 'bg-warning-700', absent: 'bg-danger-700', on_leave: 'bg-info-700' };

/** A-704 Employee profile — docs/13 §11.0 (design ref 03: header + tiles + tabs). */
export default function HrEmployeeProfilePage() {
  const { id } = useParams();
  const employee = useEmployee(id);
  useDocumentTitle(employee.data?.fullName ?? 'Employee');
  return <QueryState query={employee} loading={<Skeleton className="h-[560px] rounded-xl" />}>{(record) => <Profile record={record} />}</QueryState>;
}

function Profile({ record }) {
  const [dialog, setDialog] = useState(null);
  const leaveLeft = record.leaveBalances.reduce((sum, row) => sum + Number(row.available), 0);
  const load = record.teaching.load;
  const lastSlip = record.payslips[0];
  const heads = [...record.headOf.map((row) => `Head, ${row.name}`), ...record.deanOf.map((row) => `Dean, ${row.name}`)];

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={record.fullName} size="lg" />
            <div className="min-w-0">
              <p className="font-mono text-[12px] text-ink-500">{record.employeeNo}</p>
              <h1 className="font-display text-[24px] font-semibold leading-tight text-ink-900">{record.fullName}</h1>
              <p className="mt-0.5 text-sm text-ink-600">{record.designationTitle}{record.bpsGrade ? ` (${record.bpsGrade})` : ''} · {record.departmentName}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatusBadge status={record.status} />
                <Badge>{typeLabel(record.employmentType)}</Badge>
                <Badge intent={record.isFaculty ? 'brand' : 'neutral'}>{record.isFaculty ? 'Faculty' : 'Staff'}</Badge>
                {heads.map((label) => <Badge key={label} intent="gold"><Crown className="size-3" aria-hidden="true" />{label}</Badge>)}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary"><Link to={`/admin/hr/employees/${record.id}/edit`}><Pencil className="size-4" />Edit</Link></Button>
            {record.status === 'onboarding' && !record.userId && (
              <Button onClick={() => setDialog('activate')} disabled={!record.activationReady} title={record.activationReady ? undefined : 'Complete the joining report, appointment letter and medical first'}><KeyRound className="size-4" />Activate account</Button>
            )}
            {record.isFaculty && ['active', 'on_leave'].includes(record.status) && <Button variant="secondary" onClick={() => setDialog('appoint')}><Crown className="size-4" />Appoint as head</Button>}
            {record.status === 'active' && <Button variant="ghost" onClick={() => setDialog('suspend')}>Suspend</Button>}
            {record.status === 'suspended' && <Button variant="ghost" onClick={() => setDialog('reinstate')}>Reinstate</Button>}
            {['active', 'on_leave', 'suspended'].includes(record.status) && <Button asChild variant="ghost"><Link to={`/admin/hr/separations?employeeId=${record.id}`}>Start separation</Link></Button>}
          </div>
        </div>
        {record.status === 'onboarding' && (
          <div className="mt-4 rounded-xl bg-ink-50 px-4 py-3">
            <Progress value={(record.onboarding.filter((task) => task.status !== 'pending').length / Math.max(1, record.onboarding.length)) * 100} label="Joining checklist" />
            <p className="mt-2 text-[12.5px] text-ink-600">{record.activationReady ? 'The joining gate is complete — the portal account can be activated.' : <>Activation waits for the joining report, signed appointment letter and medical certificate. <Link className="font-semibold text-brand-700 hover:underline" to="/admin/hr/onboarding">Open onboarding</Link></>}</p>
          </div>
        )}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Service" value={years(record.daysInService ?? 0)} foot={`Joined ${formatDate(record.joiningDate)}`} icon={CalendarDays} />
        <Tile label="Leave available" value={`${formatNumber(leaveLeft)} days`} foot={`${new Date().getFullYear()} balances, all types`} icon={Plane} />
        <Tile label={`Teaching load${record.teaching.term ? ` · ${record.teaching.term.code}` : ''}`} value={record.isFaculty && load ? `${load.creditHours} / ${load.maxCreditHours ?? '—'}` : '—'} foot={record.isFaculty ? `${plural(load?.sections ?? 0, 'section')} · credit hours` : 'Not a teaching post'} icon={BookOpen} tone={load?.maxCreditHours && load.creditHours > load.maxCreditHours ? 'warn' : 'default'} />
        <Tile label="Last net pay" value={lastSlip ? rupees(lastSlip.net) : '—'} foot={lastSlip ? `${lastSlip.month} · ${lastSlip.status}` : 'No payslip yet'} icon={Wallet} />
      </div>

      <Tabs label="Employee record" tabs={[
        { value: 'overview', label: 'Overview', content: <OverviewTab record={record} /> },
        { value: 'contracts', label: 'Contracts', count: record.contracts.length, content: <ContractsTab record={record} /> },
        { value: 'qualifications', label: 'Qualifications', count: record.qualifications.length, content: <QualificationsTab record={record} /> },
        ...(record.isFaculty ? [{ value: 'teaching', label: 'Teaching', content: <TeachingTab record={record} /> }] : []),
        { value: 'leave', label: 'Leave', content: <LeaveTab record={record} /> },
        { value: 'attendance', label: 'Attendance', content: <AttendanceTab record={record} /> },
        { value: 'pay', label: 'Pay', content: <PayTab record={record} onApply={() => setDialog('pay')} /> },
        { value: 'activity', label: 'Activity', content: <ActivityTab record={record} /> },
      ]} />

      <ActivateDialog record={record} open={dialog === 'activate'} onOpenChange={(open) => setDialog(open ? 'activate' : null)} />
      <AppointDialog record={record} open={dialog === 'appoint'} onOpenChange={(open) => setDialog(open ? 'appoint' : null)} />
      <PayDialog record={record} open={dialog === 'pay'} onOpenChange={(open) => setDialog(open ? 'pay' : null)} />
      <StatusDialog record={record} next={dialog === 'suspend' ? 'suspended' : 'active'} open={dialog === 'suspend' || dialog === 'reinstate'} onOpenChange={(open) => !open && setDialog(null)} />
    </div>
  );
}

function OverviewTab({ record }) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Section title="Job">
        <DescriptionList columns={2} items={[
          { label: 'Department', value: record.departmentName }, { label: 'Designation', value: `${record.designationTitle}${record.bpsGrade ? ` · ${record.bpsGrade}` : ''}` },
          { label: 'Employment type', value: typeLabel(record.employmentType) }, { label: 'Joining date', value: formatDate(record.joiningDate) },
          { label: 'Reports to', value: record.reportingToName }, { label: 'Office', value: record.roomCode },
          { label: 'Portal sign-in', value: record.username ?? 'Not activated' }, { label: 'Pay scale', value: record.payScaleCode ? `${record.payScaleCode} · stage ${record.payStage}` : null },
        ]} />
      </Section>
      <Section title="Personal">
        <DescriptionList columns={2} items={[
          { label: 'Father’s name', value: record.fatherName }, { label: 'CNIC', value: record.cnicMasked },
          { label: 'Date of birth', value: formatDate(record.dob) }, { label: 'Gender', value: humanize(record.gender) },
          { label: 'Marital status', value: humanize(record.maritalStatus) }, { label: 'Mobile', value: record.phone },
          { label: 'Email', value: record.personalEmail }, { label: 'Address', value: record.address },
          { label: 'Bank', value: record.bankName }, { label: 'IBAN', value: record.bankIban ? `${record.bankIban.slice(0, 8)}••••••••${record.bankIban.slice(-4)}` : null },
        ]} />
      </Section>
    </div>
  );
}

function ContractsTab({ record }) {
  if (!record.contracts.length) return <EmptyState title="No contracts recorded" description="Add one from Contracts." action={<Button asChild variant="secondary"><Link to="/admin/hr/contracts">Contracts</Link></Button>} />;
  return (
    <Section title="Contracts" bodyClassName="p-0">
      <table className="w-full text-sm"><thead className="bg-ink-25 text-left text-[12.5px] text-ink-500"><tr><th className="px-5 py-2.5 font-medium">Type</th><th className="px-5 py-2.5 font-medium">From</th><th className="px-5 py-2.5 font-medium">To</th><th className="px-5 py-2.5 font-medium">Status</th></tr></thead>
        <tbody className="divide-y divide-ink-100">{record.contracts.map((row) => (
          <tr key={row.id}><td className="px-5 py-3">{typeLabel(row.contractType)}</td><td className="px-5 py-3">{formatDate(row.startsOn)}</td>
            <td className="px-5 py-3">{row.endsOn ? <>{formatDate(row.endsOn)}{row.status === 'active' && row.daysLeft !== null && row.daysLeft <= 60 && <span className="ml-2 text-[12px] font-medium text-warning-700">ends in {row.daysLeft} days</span>}</> : 'Open-ended'}</td>
            <td className="px-5 py-3"><StatusBadge status={row.status} /></td></tr>))}</tbody></table>
    </Section>
  );
}

function QualificationsTab({ record }) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Section title="Qualifications">
        {record.qualifications.length ? <ul className="space-y-3">{record.qualifications.map((row) => (
          <li key={row.id} className="flex items-start justify-between gap-3"><span><span className="block text-sm font-medium text-ink-900">{row.degree}</span><span className="block text-[12.5px] text-ink-500">{row.institution}{row.year ? ` · ${row.year}` : ''}{row.result ? ` · ${row.result}` : ''}</span></span>
            {row.hecAttested ? <Badge intent="success">HEC attested</Badge> : <Badge intent="warning">Not attested</Badge>}</li>))}</ul> : <p className="text-sm text-ink-500">None recorded.</p>}
      </Section>
      <Section title="Experience">
        {record.experiences.length ? <ul className="space-y-3">{record.experiences.map((row) => (
          <li key={row.id}><span className="block text-sm font-medium text-ink-900">{row.title}</span><span className="block text-[12.5px] text-ink-500">{row.employer} · {formatDate(row.startsOn)} – {row.endsOn ? formatDate(row.endsOn) : 'present'}</span></li>))}</ul> : <p className="text-sm text-ink-500">No previous employment recorded.</p>}
      </Section>
    </div>
  );
}

function TeachingTab({ record }) {
  const { terms, advising } = record.teaching;
  return (
    <div className="space-y-5">
      {terms.map(({ term, sections, load }) => (
        <Section key={term.id} title={`${term.name} (${term.code})`} description="Sections from Academics → Sections; the load limit comes from the designation (HR14)"
          action={<span className="text-sm font-semibold tabular-nums text-ink-900">{load.creditHours} / {load.maxCreditHours ?? '—'} cr</span>}>
          {load.maxCreditHours ? <div className="mb-4"><Progress value={(load.creditHours / load.maxCreditHours) * 100} label="Teaching load" /></div> : null}
          {sections.length ? (
            <ul className="divide-y divide-ink-100">{sections.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5"><span><span className="font-mono text-[13px] font-semibold text-ink-900">{row.courseCode}-{row.code}</span> <span className="text-sm text-ink-700">{row.courseTitle}</span>
                <span className="block text-[12.5px] text-ink-500">{row.creditHours} cr · {row.role} · {row.schedule ?? 'not timetabled'} · {row.enrolledCount}/{row.maxSeats} enrolled</span></span></li>))}</ul>
          ) : <p className="text-sm text-ink-500">No sections assigned this term. Assign them in Academics → Sections.</p>}
        </Section>
      ))}
      <Section title="Batch advising" description="Batch sections this employee advises">
        {advising.length ? <div className="flex flex-wrap gap-2">{advising.map((row) => <Badge key={row.id} intent="brand">{row.batchCode} · section {row.code}</Badge>)}</div> : <p className="text-sm text-ink-500">Not an advisor.</p>}
      </Section>
    </div>
  );
}

function LeaveTab({ record }) {
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_1.4fr]">
      <Section title={`Balances ${new Date().getFullYear()}`}>
        <ul className="space-y-3">{record.leaveBalances.map((row) => (
          <li key={row.leaveTypeId}><div className="flex justify-between text-sm"><span className="text-ink-800">{row.name}</span><span className="tabular-nums text-ink-600"><span className="font-semibold text-ink-900">{Number(row.available)}</span> of {Number(row.entitledDays)} left</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${Number(row.entitledDays) ? (Number(row.available) / Number(row.entitledDays)) * 100 : 0}%` }} /></div></li>))}</ul>
      </Section>
      <Section title="Requests" action={<Link className="text-sm font-semibold text-brand-700 hover:underline" to="/admin/hr/leave">Leave desk</Link>}>
        {record.leaveRequests.length ? <ul className="divide-y divide-ink-100">{record.leaveRequests.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 py-2.5"><span><span className="block text-sm font-medium text-ink-900">{row.leaveType} · {plural(Number(row.days), 'day')}</span><span className="block text-[12.5px] text-ink-500">{formatDate(row.fromDate)} – {formatDate(row.toDate)} · {row.reason}</span></span><StatusBadge status={row.status} /></li>))}</ul> : <p className="text-sm text-ink-500">No leave requested.</p>}
      </Section>
    </div>
  );
}

function AttendanceTab({ record }) {
  const counts = record.attendance.reduce((acc, row) => ({ ...acc, [row.status]: (acc[row.status] ?? 0) + 1 }), {});
  return (
    <Section title="This month" description="From the attendance register (biometric or manual)" action={<Link className="text-sm font-semibold text-brand-700 hover:underline" to="/admin/hr/attendance">Register</Link>}>
      {record.attendance.length ? (
        <>
          <div className="flex flex-wrap gap-1.5">{record.attendance.map((row) => (
            <span key={row.attendanceDate} title={`${formatDate(row.attendanceDate)} · ${humanize(row.status)}${row.checkIn ? ` · in ${row.checkIn.slice(0, 5)}` : ''}`}
              className="flex w-10 flex-col items-center rounded-lg border border-ink-200 py-1.5 text-[11px] text-ink-600">
              {new Date(`${row.attendanceDate}T00:00:00`).getDate()}<span className={cn('mt-1 size-2 rounded-full', DAY_TONE[row.status] ?? 'bg-ink-300')} aria-hidden="true" />
            </span>))}</div>
          <p className="mt-4 text-[13px] text-ink-600">{['present', 'late', 'absent', 'on_leave'].map((key) => `${counts[key] ?? 0} ${humanize(key).toLowerCase()}`).join(' · ')}</p>
        </>
      ) : <p className="text-sm text-ink-500">No attendance marked this month yet.</p>}
    </Section>
  );
}

function PayTab({ record, onApply }) {
  const basic = Number(record.salary.find((row) => row.code === 'BASIC')?.amount ?? 0);
  const amountOf = (row) => (row.calculation === 'percent' ? (basic * Number(row.amount)) / 100 : Number(row.amount));
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Section title="Salary structure" description={record.payScaleCode ? `${record.payScaleCode} stage ${record.payStage} · basic ${rupees(record.basicPay)}` : 'No pay scale set'} action={<Button size="sm" variant="secondary" onClick={onApply}>Apply BPS package</Button>}>
        {record.salary.length ? <ul className="divide-y divide-ink-100">{record.salary.map((row) => (
          <li key={row.id} className="flex justify-between gap-3 py-2 text-sm"><span className="text-ink-800">{row.name}{row.calculation === 'percent' && <span className="text-ink-500"> · {Number(row.amount)}%</span>}</span>
            <span className={cn('tabular-nums', row.componentType === 'deduction' ? 'text-danger-700' : 'text-ink-900')}>{row.componentType === 'deduction' ? '−' : ''}{rupees(amountOf(row))}</span></li>))}</ul> : <p className="text-sm text-ink-500">No salary structure yet — apply the BPS package.</p>}
      </Section>
      <Section title="Payslips" bodyClassName="p-0">
        {record.payslips.length ? <table className="w-full text-sm"><thead className="bg-ink-25 text-left text-[12.5px] text-ink-500"><tr><th className="px-5 py-2.5 font-medium">Month</th><th className="px-5 py-2.5 text-right font-medium">Gross</th><th className="px-5 py-2.5 text-right font-medium">Tax</th><th className="px-5 py-2.5 text-right font-medium">Net</th><th className="px-5 py-2.5 font-medium">Status</th></tr></thead>
          <tbody className="divide-y divide-ink-100">{record.payslips.map((row) => <tr key={row.id}><td className="px-5 py-2.5 font-mono text-[13px]">{row.month}</td><td className="px-5 py-2.5 text-right tabular-nums">{rupees(row.gross)}</td><td className="px-5 py-2.5 text-right tabular-nums">{rupees(row.tax)}</td><td className="px-5 py-2.5 text-right font-semibold tabular-nums">{rupees(row.net)}</td><td className="px-5 py-2.5"><StatusBadge status={row.status} /></td></tr>)}</tbody></table>
          : <p className="p-5 text-sm text-ink-500">No payslips yet.</p>}
      </Section>
    </div>
  );
}

function ActivityTab({ record }) {
  return (
    <Section title="Activity" description="Audit trail of changes to this record">
      {record.activity.length ? <ol className="space-y-3">{record.activity.map((row, index) => (
        <li key={index} className="flex gap-3 text-sm"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" aria-hidden="true" /><span><span className="font-medium text-ink-900">{humanize(row.action)}</span><span className="block text-[12.5px] text-ink-500">{row.actorName ?? 'System'} · {formatDateTime(row.createdAt)}</span></span></li>))}</ol>
        : <p className="text-sm text-ink-500">No activity yet.</p>}
    </Section>
  );
}

function ActivateDialog({ record, open, onOpenChange }) {
  const activate = useHrMutation(() => activateEmployee(record.id));
  const [result, setResult] = useState(null);
  const close = (next) => { if (!next) setResult(null); onOpenChange(next); };
  return (
    <ActionDialog open={open} onOpenChange={close} title={result ? 'Portal account created' : `Activate ${record.fullName}`}
      description={result ? 'Share these sign-in details with the employee in person. The password is shown only once and must be changed at first sign-in.' : `Creates the ${record.isFaculty ? 'teacher and staff' : 'staff'} portal account and sets the employee to active.`}
      footer={result ? <Button onClick={() => close(false)}>Done</Button> : <><Button variant="secondary" onClick={() => close(false)}>Cancel</Button><Button loading={activate.isPending} onClick={() => activate.mutate(undefined, { onSuccess: setResult, onError: (error) => toast.error(error.message) })}>Activate account</Button></>}>
      {result && (
        <dl className="space-y-3 rounded-xl bg-ink-50 p-4 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-ink-500">Sign-in</dt><dd className="font-mono font-semibold text-ink-900">{result.username}</dd></div>
          <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Temporary password</dt><dd className="flex items-center gap-2 font-mono font-semibold text-ink-900">{result.initialPassword}
            <Button size="icon-sm" variant="ghost" aria-label="Copy password" onClick={() => navigator.clipboard?.writeText(result.initialPassword).then(() => toast.success('Copied'))}><Copy /></Button></dd></div>
        </dl>
      )}
    </ActionDialog>
  );
}

function AppointDialog({ record, open, onOpenChange }) {
  const lookups = useHrLookups();
  const [kind, setKind] = useState('hod');
  const [target, setTarget] = useState('');
  const appoint = useHrMutation((body) => appointHead(record.id, body));
  const options = kind === 'hod' ? (lookups.data?.departments ?? []) : (lookups.data?.faculties ?? []);
  const submit = () => appoint.mutate(kind === 'hod' ? { kind, departmentId: Number(target) } : { kind, facultyId: Number(target) }, {
    onSuccess: () => { toast.success(`${record.fullName} appointed`, { description: 'The public site and Academics now show the new head.' }); onOpenChange(false); setTarget(''); },
    onError: (error) => toast.error(error.message),
  });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title={`Appoint ${record.fullName}`} description="Replaces the current head or dean. The previous holder keeps their post as faculty."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} disabled={!target} loading={appoint.isPending}>Appoint</Button></>}>
      <div className="grid gap-4">
        <Field label="Post">{(field) => <Select id={field.id} value={kind} onChange={(event) => { setKind(event.target.value); setTarget(''); }}><option value="hod">Head of department</option><option value="dean">Dean of faculty</option></Select>}</Field>
        <Field label={kind === 'hod' ? 'Department' : 'Faculty'} required>{(field) => (
          <Select id={field.id} value={target} onChange={(event) => setTarget(event.target.value)}><option value="">Choose</option>{options.map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>
        )}</Field>
      </div>
    </ActionDialog>
  );
}

function PayDialog({ record, open, onOpenChange }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState({ payScaleId: String(record.payScaleId ?? ''), payStage: String(record.payStage ?? 0), startsOn: today() });
  const apply = useHrMutation((body) => applyPayPackage(record.id, body));
  const scale = (lookups.data?.payScales ?? []).find((row) => String(row.id) === form.payScaleId);
  const basic = scale ? Math.min(Number(scale.maxSalary), Number(scale.minSalary) + Number(scale.annualIncrement) * Number(form.payStage || 0)) : null;
  const submit = () => apply.mutate({ payScaleId: Number(form.payScaleId), payStage: Number(form.payStage || 0), startsOn: form.startsOn }, {
    onSuccess: () => { toast.success('Pay package applied'); onOpenChange(false); }, onError: (error) => toast.error(error.message),
  });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Apply BPS package" description="Sets basic pay from the scale and stage, with house rent 45 %, medical 10 %, conveyance, provident fund (permanent and tenure-track) and EOBI."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} disabled={!form.payScaleId} loading={apply.isPending}>Apply package</Button></>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Pay scale" required>{(field) => <Select id={field.id} value={form.payScaleId} onChange={(event) => setForm({ ...form, payScaleId: event.target.value })}><option value="">Choose</option>{(lookups.data?.payScales ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
        <Field label="Stage">{(field) => <Input id={field.id} inputMode="numeric" value={form.payStage} onChange={(event) => setForm({ ...form, payStage: event.target.value.replace(/\D/g, '') })} />}</Field>
        <Field label="From">{(field) => <Input id={field.id} type="date" value={form.startsOn} onChange={(event) => setForm({ ...form, startsOn: event.target.value })} />}</Field>
      </div>
      {basic !== null && <p className="mt-4 rounded-lg bg-ink-50 px-4 py-3 text-[13px] text-ink-700">Basic pay {rupees(basic)} · gross about {rupees(basic * 1.55 + 5000)} a month before tax.</p>}
    </ActionDialog>
  );
}

function StatusDialog({ record, next, open, onOpenChange }) {
  const change = useHrMutation(() => setEmployeeStatus(record.id, next));
  return (
    <ConfirmDialog open={open} onOpenChange={onOpenChange} intent={next === 'suspended' ? 'danger' : 'primary'}
      title={next === 'suspended' ? `Suspend ${record.fullName}?` : `Reinstate ${record.fullName}?`}
      description={next === 'suspended' ? 'The teacher portal closes for this employee and payroll skips them until they are reinstated.' : 'The employee becomes active and can sign in again.'}
      confirmLabel={next === 'suspended' ? 'Suspend' : 'Reinstate'} loading={change.isPending}
      onConfirm={() => change.mutate(undefined, { onSuccess: () => { toast.success(next === 'suspended' ? 'Employee suspended' : 'Employee reinstated'); onOpenChange(false); }, onError: (error) => toast.error(error.message) })} />
  );
}
