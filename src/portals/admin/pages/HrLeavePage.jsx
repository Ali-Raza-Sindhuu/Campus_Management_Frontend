import { useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, BookOpen, CalendarOff, Plus } from 'lucide-react';
import { useHrLookups, useHrMutation, useLeaveBalances, useLeaveRequests, useLeaveReview } from '@/features/hr/queries';
import { createLeaveRequest, decideLeave } from '@/features/hr/api';
import { ActionDialog, EmployeeCell, Section } from '@/features/hr/components/HrUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Drawer, EmptyState, Field, FilterSelect, Input, PageHeader, Select, Skeleton, StatusBadge, Tabs, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatNumber, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const iso = (date) => date.toISOString().slice(0, 10);
const range = (from, to) => { const out = []; const d = new Date(`${from}T00:00:00Z`); const end = new Date(`${to}T00:00:00Z`); while (d <= end) { out.push(iso(d)); d.setUTCDate(d.getUTCDate() + 1); } return out; };

/** A-708 Leave — docs/13 §11.0 (design ref 06: balance + team overlap before deciding). HR6–HR9. */
export default function HrLeavePage() {
  useDocumentTitle('Leave');
  const [status, setStatus] = useState('submitted');
  const [departmentId, setDepartmentId] = useState('');
  const [reviewId, setReviewId] = useState(null);
  const [creating, setCreating] = useState(false);
  const { data: me } = useMe();
  const lookups = useHrLookups();
  const requests = useLeaveRequests({ ...(status ? { status } : {}), ...(departmentId ? { departmentId } : {}) });
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} hint={row.isFaculty ? 'Faculty' : 'Staff'} /> },
    { key: 'departmentName', header: 'Department', priority: 1 },
    { key: 'leaveType', header: 'Leave' },
    { key: 'dates', header: 'Dates', cell: (row) => `${formatDate(row.fromDate)} – ${formatDate(row.toDate)}` },
    { key: 'days', header: 'Working days', align: 'right', cell: (row) => formatNumber(Number(row.days)) },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'open', header: '', cell: (row) => <Button size="sm" variant={row.status === 'submitted' ? 'soft' : 'ghost'} onClick={(event) => { event.stopPropagation(); setReviewId(row.id); }}>{row.status === 'submitted' ? 'Review' : 'View'}</Button> },
  ];
  return (
    <div>
      <PageHeader title="Leave" description="Requests are counted in working days (weekends and Academic holidays excluded). Check balance and class cover before approving."
        actions={hasPermission(me, 'hr.leave-requests.create') && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Record leave</Button>} />
      <Tabs className="mt-6" label="Leave" tabs={[
        { value: 'requests', label: 'Requests', content: (
          <TableCard>
            <TableToolbar actions={<div className="flex flex-wrap gap-2">
              <FilterSelect label="Status" value={status} onChange={setStatus} options={['submitted', 'approved', 'rejected', 'cancelled'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} allLabel="All" />
              {lookups.data && <FilterSelect label="Department" value={departmentId} onChange={setDepartmentId} options={(lookups.data?.departments ?? []).map((row) => ({ value: String(row.id), label: row.code }))} allLabel="All" />}
            </div>}><span /></TableToolbar>
            <DataTable caption="Leave requests" columns={columns} rows={requests.data ?? []} loading={requests.isLoading} error={requests.error} onRetry={requests.refetch} onRowClick={(row) => setReviewId(row.id)} paginate defaultPageSize={15}
              empty={<EmptyState icon={CalendarOff} title={status === 'submitted' ? 'Nothing to review' : 'No leave requests'} description="Requests from the teacher portal and the HR office appear here." />} />
          </TableCard>
        ) },
        { value: 'balances', label: 'Balances', content: <BalancesGrid /> },
      ]} />
      <ReviewDrawer id={reviewId} onClose={() => setReviewId(null)} />
      <NewLeaveDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}

function ReviewDrawer({ id, onClose }) {
  const { data: me } = useMe();
  const review = useLeaveReview(id);
  const [note, setNote] = useState('');
  const decide = useHrMutation(({ decision }) => decideLeave(id, decision, note));
  const act = (decision) => decide.mutate({ decision }, { onSuccess: () => { toast.success(`Leave ${decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'cancelled'}`); setNote(''); onClose(); }, onError: (error) => toast.error(error.message) });
  const data = review.data;
  const request = data?.request;
  return (
    <Drawer open={Boolean(id)} onOpenChange={(value) => !value && onClose()} title={request ? `${request.fullName} · ${request.leaveType}` : 'Leave request'} size="preview" formTitle="Review"
      description={request ? `${formatDate(request.fromDate)} – ${formatDate(request.toDate)} · ${plural(Number(request.days), 'working day')}` : undefined}
      footer={({ requestClose }) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={requestClose}>Close</Button>
          {request?.status === 'submitted' && data.mayDecide && <><Button variant="danger" disabled={!note.trim()} title={note.trim() ? undefined : 'Write a note to reject'} loading={decide.isPending} onClick={() => act('reject')}>Reject</Button><Button loading={decide.isPending} onClick={() => act('approve')}>Approve</Button></>}
          {request?.status === 'approved' && hasPermission(me, 'hr.leave-requests.update') && <Button variant="ghost" loading={decide.isPending} onClick={() => act('cancel')}>Cancel leave</Button>}
        </div>
      )}>
      {!data ? <Skeleton className="h-80 rounded-xl" /> : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact label="Working days" value={data.workingDates.length} />
            <Fact label={`${data.balance?.name ?? 'Balance'} left`} value={data.balance ? Number(data.balance.available) : '—'} warn={data.balance && Number(data.balance.available) < data.workingDates.length && request.status === 'submitted'} />
            <Fact label="Status" value={<StatusBadge status={request.status} />} />
          </div>
          <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13.5px] text-ink-700">“{request.reason}”</p>
          <Timeline data={data} />
          <Section title="Classes affected" description="Sections this employee teaches on those weekdays — arrange cover before approving">
            {data.sections.length ? <ul className="space-y-2">{data.sections.map((row) => <li key={row.id} className="flex items-center gap-3 text-sm"><BookOpen className="size-4 text-brand-600" aria-hidden="true" /><span className="font-mono text-[13px] font-semibold">{row.courseCode}-{row.code}</span><span className="text-ink-700">{row.courseTitle}</span><span className="ml-auto text-[12.5px] text-ink-500">{row.meets}</span></li>)}</ul>
              : <p className="text-sm text-ink-500">No classes fall on these days.</p>}
          </Section>
          {request.status === 'submitted' && data.mayDecide && <Field label="Note to the employee" helper="Required to reject">{(field) => <Textarea id={field.id} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />}</Field>}
          {request.reviewNote && <p className="text-[13px] text-ink-600">Reviewer note: {request.reviewNote}</p>}
        </div>
      )}
    </Drawer>
  );
}

const Fact = ({ label, value, warn }) => (
  <div className={cn('rounded-xl px-4 py-3', warn ? 'bg-danger-50' : 'bg-ink-50')}>
    <p className="text-[12px] text-ink-500">{label}</p>
    <div className={cn('mt-1 font-display text-xl font-semibold', warn ? 'text-danger-700' : 'text-ink-900')}>{value}</div>
    {warn && <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-danger-700"><AlertTriangle className="size-3" aria-hidden="true" />Not enough balance</p>}
  </div>
);

/** Department overlap: one row per colleague with leave in the ±7-day window; the request's days are highlighted. */
function Timeline({ data }) {
  const days = range(data.window.from, data.window.to);
  const working = new Set(data.workingDates);
  const people = [...new Map(data.overlaps.map((row) => [row.employeeId, row.fullName])).entries()];
  const covered = (employeeId, day) => data.overlaps.some((row) => row.employeeId === employeeId && day >= row.fromDate && day <= row.toDate);
  const statusOf = (employeeId, day) => data.overlaps.find((row) => row.employeeId === employeeId && day >= row.fromDate && day <= row.toDate)?.status;
  return (
    <Section title="Department overlap" description={`${people.length - 1 > 0 ? `${plural(people.length - 1, 'colleague')} also away` : 'No colleague away'} around these dates`} bodyClassName="overflow-x-auto p-4">
      <table className="text-[11px]">
        <thead><tr><th className="w-40" />{days.map((day) => { const d = new Date(`${day}T00:00:00Z`); const weekend = [0, 6].includes(d.getUTCDay()); return <th key={day} className={cn('w-7 pb-1 text-center font-medium', working.has(day) ? 'text-brand-700' : weekend ? 'text-ink-300' : 'text-ink-500')}>{d.getUTCDate()}</th>; })}</tr></thead>
        <tbody>{people.map(([employeeId, name]) => (
          <tr key={employeeId}><td className="truncate pr-3 text-[12.5px] text-ink-800">{name}{employeeId === data.request.employeeId ? ' (this request)' : ''}</td>
            {days.map((day) => <td key={day} className="p-0.5"><span className={cn('block h-5 rounded', covered(employeeId, day) ? (statusOf(employeeId, day) === 'approved' ? 'bg-brand-600' : 'bg-brand-300') : working.has(day) ? 'bg-brand-50' : 'bg-ink-50')} /></td>)}
          </tr>))}</tbody>
      </table>
      <p className="mt-3 flex flex-wrap gap-4 text-[11.5px] text-ink-500"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded bg-brand-600" />Approved</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded bg-brand-300" />Requested</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded bg-brand-50 ring-1 ring-brand-100" />Days asked for</span></p>
    </Section>
  );
}

function BalancesGrid() {
  const [year, setYear] = useState(new Date().getFullYear());
  const balances = useLeaveBalances(year);
  const data = balances.data;
  return (
    <TableCard>
      <TableToolbar actions={<FilterSelect label="Year" value={String(year)} onChange={(value) => setYear(Number(value))} options={[year - 1, new Date().getFullYear(), new Date().getFullYear() + 1].filter((v, i, a) => a.indexOf(v) === i).map((value) => ({ value: String(value), label: String(value) }))} allLabel={String(year)} />}><span /></TableToolbar>
      {!data ? <Skeleton className="m-4 h-64 rounded-xl" /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-25 text-left text-[12.5px] text-ink-500"><tr><th className="px-5 py-2.5 font-medium">Employee</th>{data.types.map((type) => <th key={type.id} className="px-4 py-2.5 text-right font-medium">{type.name}<span className="block text-[11px] font-normal">{Number(type.annualDays)} / yr</span></th>)}</tr></thead>
            <tbody className="divide-y divide-ink-100">{data.employees.map((row) => (
              <tr key={row.employeeId}><td className="px-5 py-2.5"><EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} /></td>
                {data.types.map((type) => { const cell = row.balances[type.id]; const left = cell ? Number(cell.entitled) - Number(cell.used) : null; return <td key={type.id} className="px-4 py-2.5 text-right tabular-nums">{cell ? <><span className={cn('font-semibold', left <= 0 ? 'text-danger-700' : 'text-ink-900')}>{formatNumber(left)}</span><span className="text-ink-400"> / {formatNumber(Number(cell.entitled))}</span></> : <span className="text-ink-300">—</span>}</td>; })}
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </TableCard>
  );
}

function NewLeaveDialog({ open, onOpenChange }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState({ employeeId: '', leaveTypeId: '', fromDate: '', toDate: '', reason: '' });
  const create = useHrMutation(createLeaveRequest);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = () => create.mutate({ ...form, employeeId: Number(form.employeeId), leaveTypeId: Number(form.leaveTypeId), toDate: form.toDate || form.fromDate }, {
    onSuccess: (row) => { toast.success(`Leave recorded · ${plural(Number(row.days), 'working day')}`, { description: 'It waits in Requests for approval.' }); setForm({ employeeId: '', leaveTypeId: '', fromDate: '', toDate: '', reason: '' }); onOpenChange(false); },
    onError: (error) => toast.error(error.message),
  });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Record leave" description="For an application received on paper. The days are counted by the system; casual leave is at most 5 working days at a time."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={create.isPending} disabled={!form.employeeId || !form.leaveTypeId || !form.fromDate || form.reason.trim().length < 3} onClick={submit}>Record request</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Employee" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.employeeId} onChange={set('employeeId')}><option value="">Choose</option>{(lookups.data?.employees ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.employeeNo}</option>)}</Select>}</Field>
        <Field label="Leave type" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.leaveTypeId} onChange={set('leaveTypeId')}><option value="">Choose</option>{(lookups.data?.leaveTypes ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.name} · {Number(row.annualDays)} days a year</option>)}</Select>}</Field>
        <Field label="From" required>{(field) => <Input id={field.id} type="date" value={form.fromDate} onChange={set('fromDate')} />}</Field>
        <Field label="To">{(field) => <Input id={field.id} type="date" value={form.toDate} min={form.fromDate} onChange={set('toDate')} />}</Field>
        <Field label="Reason" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={2} value={form.reason} onChange={set('reason')} />}</Field>
      </div>
    </ActionDialog>
  );
}
