import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAttendance, useHrLookups, useHrMutation } from '@/features/hr/queries';
import { markDayPresent, recordAttendance } from '@/features/hr/api';
import { ActionDialog, Avatar, thisMonth, today } from '@/features/hr/components/HrUi';
import { Button, Field, FilterSelect, Input, PageHeader, Select, Skeleton, Textarea } from '@/shared/ui';
import { TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const CELL = {
  present: { label: 'P', className: 'bg-success-50 text-success-700' },
  late: { label: 'L', className: 'bg-warning-50 text-warning-700' },
  absent: { label: 'A', className: 'bg-danger-50 text-danger-700' },
  on_leave: { label: 'Lv', className: 'bg-info-50 text-info-700' },
};
const shiftMonth = (month, by) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + by); return d.toISOString().slice(0, 7); };

/** A-709 Attendance — docs/13 §11.0 (design refs 07/08: day strip + employee × day heatmap). HR10: late after 09:15. */
export default function HrAttendancePage() {
  useDocumentTitle('Staff attendance');
  const [month, setMonth] = useState(thisMonth());
  const [departmentId, setDepartmentId] = useState('');
  const [editing, setEditing] = useState(null);
  const [markDate, setMarkDate] = useState(today());
  const lookups = useHrLookups();
  const register = useAttendance({ month, ...(departmentId ? { departmentId } : {}) });
  const mark = useHrMutation(markDayPresent);
  const data = register.data;
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const markAll = () => mark.mutate({ date: markDate, departmentId: departmentId ? Number(departmentId) : null }, {
    onSuccess: (result) => toast.success(`${formatDate(markDate)} marked`, { description: result?.marked !== undefined ? `${plural(result.marked, 'employee')} marked present; existing entries kept.` : 'Unmarked employees set to present.' }),
    onError: (error) => toast.error(error.message),
  });
  return (
    <div>
      <PageHeader title="Attendance" description="Monthly register from biometric check-ins and manual entries. Arrival after 09:15 counts as late; approved leave fills in automatically."
        actions={<div className="flex items-center gap-2"><Input type="date" aria-label="Day to mark" value={markDate} max={today()} onChange={(event) => setMarkDate(event.target.value)} className="w-40" /><Button onClick={markAll} loading={mark.isPending}><CalendarCheck className="size-4" />Mark unmarked present</Button></div>} />
      <TableCard className="mt-6">
        <TableToolbar actions={<FilterSelect label="Department" value={departmentId} onChange={setDepartmentId} options={(lookups.data?.departments ?? []).map((row) => ({ value: String(row.id), label: row.code }))} allLabel="All" />}>
          <div className="flex items-center gap-1">
            <Button size="icon-sm" variant="ghost" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft /></Button>
            <span className="min-w-36 text-center text-sm font-semibold text-ink-900">{monthLabel}</span>
            <Button size="icon-sm" variant="ghost" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= thisMonth()}><ChevronRight /></Button>
          </div>
        </TableToolbar>
        {!data ? <Skeleton className="m-4 h-96 rounded-xl" /> : (
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-[12px]">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 min-w-56 border-b border-ink-200 bg-white px-4 py-2 text-left text-[12.5px] font-medium text-ink-500">Employee</th>
                  {data.days.map((day) => (
                    <th key={day.date} title={day.holiday ?? undefined} className={cn('min-w-8 border-b border-ink-200 px-0.5 py-2 text-center font-medium', day.weekend || day.holiday ? 'bg-ink-50 text-ink-400' : 'text-ink-600', day.date === today() && 'text-brand-700')}>
                      <span className="block text-[10px] uppercase">{day.weekday.slice(0, 2)}</span>{day.day}
                    </th>
                  ))}
                  {['P', 'L', 'A', 'Lv'].map((label) => <th key={label} className="border-b border-ink-200 px-2 py-2 text-center font-semibold text-ink-600">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.employees.map((row) => (
                  <tr key={row.id}>
                    <td className="sticky left-0 z-10 border-b border-ink-100 bg-white px-4 py-1.5">
                      <span className="flex items-center gap-2"><Avatar name={row.fullName} size="sm" /><span className="min-w-0"><span className="block truncate text-[13px] font-medium text-ink-900">{row.fullName}</span><span className="block truncate text-[11px] text-ink-500">{row.departmentName}</span></span></span>
                    </td>
                    {data.days.map((day) => {
                      const cell = row.cells[day.date];
                      const style = cell ? CELL[cell.status] : null;
                      const closed = day.weekend || day.holiday || day.date > today() || day.date < row.joiningDate;
                      return (
                        <td key={day.date} className={cn('border-b border-ink-100 p-0.5 text-center', (day.weekend || day.holiday) && 'bg-ink-50')}>
                          {closed && !cell ? <span className="block h-7" /> : (
                            <button type="button" onClick={() => setEditing({ employee: row, day, cell })} title={`${row.fullName} · ${formatDate(day.date)}${cell ? ` · ${cell.status.replace('_', ' ')}${cell.checkIn ? ` · in ${cell.checkIn.slice(0, 5)}` : ''}` : ' · not marked'}`}
                              className={cn('block h-7 w-full rounded-md text-[11px] font-semibold transition hover:ring-1 hover:ring-brand-300 focus-visible:shadow-focus focus-visible:outline-none', style?.className ?? 'text-ink-300 hover:bg-ink-50')}>
                              {style?.label ?? '·'}
                            </button>
                          )}
                        </td>
                      );
                    })}
                    {['present', 'late', 'absent', 'onLeave'].map((key) => <td key={key} className={cn('border-b border-ink-100 px-2 text-center font-semibold tabular-nums', key === 'late' && row.summary.late >= 2 ? 'text-warning-700' : 'text-ink-800')}>{row.summary[key]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="flex flex-wrap gap-4 px-4 py-3 text-[11.5px] text-ink-500">
              {Object.entries(CELL).map(([key, value]) => <span key={key} className="flex items-center gap-1.5"><span className={cn('rounded px-1 font-semibold', value.className)}>{value.label}</span>{key.replace('_', ' ')}</span>)}
              <span>Shaded columns are weekends and holidays from the Academic calendar.</span>
            </p>
          </div>
        )}
      </TableCard>
      <MarkDialog entry={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function MarkDialog({ entry, onClose }) {
  const [form, setForm] = useState(null);
  const save = useHrMutation(recordAttendance);
  if (!entry) return null;
  const value = form ?? { status: entry.cell?.status ?? 'present', checkIn: entry.cell?.checkIn?.slice(0, 5) ?? '08:30', checkOut: entry.cell?.checkOut?.slice(0, 5) ?? '', note: entry.cell?.note ?? '' };
  const set = (key) => (event) => setForm({ ...value, [key]: event.target.value });
  const close = () => { setForm(null); onClose(); };
  const timed = ['present', 'late'].includes(value.status);
  const submit = () => save.mutate({ employeeId: entry.employee.id, date: entry.day.date, status: value.status, checkIn: timed ? value.checkIn || null : null, checkOut: timed ? value.checkOut || null : null, note: value.note || undefined }, {
    onSuccess: () => { toast.success('Attendance saved'); close(); }, onError: (error) => toast.error(error.message),
  });
  return (
    <ActionDialog open onOpenChange={(open) => !open && close()} title={`${entry.employee.fullName} · ${formatDate(entry.day.date)}`} description="A check-in after 09:15 is saved as late."
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Status" required>{(field) => <Select id={field.id} value={value.status} onChange={set('status')}><option value="present">Present</option><option value="late">Late</option><option value="absent">Absent</option>{entry.cell?.status === 'on_leave' && <option value="on_leave">On leave</option>}</Select>}</Field>
        {timed && <Field label="Check-in">{(field) => <Input id={field.id} type="time" value={value.checkIn} onChange={set('checkIn')} />}</Field>}
        {timed && <Field label="Check-out">{(field) => <Input id={field.id} type="time" value={value.checkOut} onChange={set('checkOut')} />}</Field>}
        <Field label="Note" className="sm:col-span-3">{(field) => <Textarea id={field.id} rows={2} value={value.note} onChange={set('note')} />}</Field>
      </div>
    </ActionDialog>
  );
}
