import { useState } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, DoorOpen, Plus, Printer } from 'lucide-react';
import { bookRoom, cancelBooking, requestLeave, useFreeRooms, useLeaveBalances, useMyAttendance, useMyBookings, useMyLeave, usePayslip, usePayslips, useTeacherMutation, useTeacherProfile } from '@/features/teaching/api';
import { ActionDialog, Section } from '@/features/hr/components/HrUi';
import { DAYS, Fact, Ring, clock, nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatTime, humanize } from '@/shared/lib/format';

const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);
const monthName = (value) => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`));
const shiftMonth = (value, by) => { const date = new Date(`${value}-01T00:00:00Z`); date.setUTCMonth(date.getUTCMonth() + by); return date.toISOString().slice(0, 7); };
/** Calendar days without Sundays: the count offered as the default; HR rules decide the final figure. */
const workingDays = (from, to) => { if (!from || !to || to < from) return 0; let days = 0; for (let at = new Date(`${from}T00:00:00Z`); at <= new Date(`${to}T00:00:00Z`) && days < 90; at.setUTCDate(at.getUTCDate() + 1)) if (at.getUTCDay() !== 0) days += 1; return days; };

/** T-10 */
export function LeavePage() {
  useDocumentTitle('Leave');
  const balances = useLeaveBalances(); const list = useMyLeave();
  const send = useTeacherMutation(requestLeave);
  const [form, setForm] = useState(null);
  const set = (patch) => setForm((current) => { const next = { ...current, ...patch }; if ('fromDate' in patch && (!next.toDate || next.toDate < next.fromDate)) next.toDate = next.fromDate; if ('fromDate' in patch || 'toDate' in patch) next.days = workingDays(next.fromDate, next.toDate); return next; });
  const submit = (event) => { event.preventDefault(); send.mutate({ ...form, leaveTypeId: Number(form.leaveTypeId), days: Number(form.days), reason: form.reason.trim() }, { onSuccess: () => { setForm(null); toast.success('Leave request sent to HR'); }, onError: fail }); };
  const picked = balances.data?.find((row) => String(row.leaveTypeId) === String(form?.leaveTypeId));
  return (
    <>
      <PageHeader title="Leave" description="Your balance for this year and the requests you have made." actions={<Button onClick={() => setForm({ leaveTypeId: balances.data?.[0]?.leaveTypeId ?? '', fromDate: '', toDate: '', days: '', reason: '' })}><Plus />Request leave</Button>} />
      {balances.error && <ErrorState error={balances.error} onRetry={balances.refetch} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {balances.data?.map((row) => <div key={row.leaveTypeId} className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-ink-200"><Ring value={row.available} max={Number(row.entitledDays)} size={64} stroke={6} label={`${Number(row.available)} days left`}><span className="text-[16px] font-semibold tabular-nums">{Number(row.available)}</span></Ring><span><span className="block font-medium text-ink-900">{row.name}</span><span className="text-[12.5px] text-ink-500">{Number(row.usedDays)} of {Number(row.entitledDays)} days used</span></span></div>)}
      </div>
      <Section title="Requests" className="mt-6" bodyClassName="p-0">
        {list.isLoading ? <Skeleton className="m-5 h-24" /> : list.data?.length ? <ul className="divide-y divide-ink-100">{list.data.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"><span className="min-w-0"><span className="block font-medium text-ink-900">{row.leaveType}, {Number(row.days)} {Number(row.days) === 1 ? 'day' : 'days'}</span><span className="text-[13px] text-ink-600">{formatDate(row.fromDate)}{row.toDate !== row.fromDate && ` to ${formatDate(row.toDate)}`} · {row.reason}</span>{row.reviewNote && <span className="block text-[13px] text-ink-500">HR: {row.reviewNote}</span>}</span><StatusBadge status={row.status} /></li>)}</ul> : <p className="px-5 py-8 text-ink-500">You have not requested leave this year.</p>}
      </Section>
      <ActionDialog open={Boolean(form)} onOpenChange={(next) => !next && setForm(null)} title="Request leave" description="HR reviews the request. Tell your department who covers your classes." className="max-w-lg">
        {form && <form onSubmit={submit} className="space-y-4">
          <Field label="Leave type" required helper={picked ? `${Number(picked.available)} days left` : undefined}>{(field) => <Select id={field.id} required value={form.leaveTypeId} onChange={(event) => set({ leaveTypeId: event.target.value })}>{balances.data?.map((row) => <option key={row.leaveTypeId} value={row.leaveTypeId}>{row.name}</option>)}</Select>}</Field>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_90px]">
            <Field label="From" required>{(field) => <Input id={field.id} type="date" required value={form.fromDate} onChange={(event) => set({ fromDate: event.target.value })} />}</Field>
            <Field label="To" required>{(field) => <Input id={field.id} type="date" required min={form.fromDate} value={form.toDate} onChange={(event) => set({ toDate: event.target.value })} />}</Field>
            <Field label="Days" required>{(field) => <Input id={field.id} type="number" required min="0.5" step="0.5" value={form.days} onChange={(event) => set({ days: event.target.value })} />}</Field>
          </div>
          {picked && Number(form.days) > Number(picked.available) && <p className="text-[13px] text-danger-700">This is more than your {picked.name.toLowerCase()} balance.</p>}
          <Field label="Reason and class cover" required>{(field) => <Textarea id={field.id} rows={3} required minLength={5} value={form.reason} onChange={(event) => set({ reason: event.target.value })} />}</Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={send.isPending}>Send request</Button></div>
        </form>}
      </ActionDialog>
    </>
  );
}

const DAY = { present: ['Present', 'bg-success-50 text-success-700'], late: ['Late', 'bg-gold-100 text-gold-700'], absent: ['Absent', 'bg-danger-50 text-danger-700'], on_leave: ['On leave', 'bg-info-50 text-info-700'] };
/** T-11 */
export function AttendanceRecordPage() {
  useDocumentTitle('My attendance');
  const now = nowInPakistan();
  const [month, setMonth] = useState(now.date.slice(0, 7));
  const { data, error, refetch, isLoading } = useMyAttendance(month);
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const byDay = new Map((data?.days ?? []).map((row) => [Number(String(row.attendanceDate).slice(8, 10)), row]));
  return (
    <>
      <PageHeader title="My attendance" description="As recorded by HR. Report a mistake to the HR office." actions={<div className="flex items-center gap-1"><Button variant="secondary" size="icon-md" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft /></Button><span className="w-40 text-center text-[14px] font-semibold text-ink-900">{monthName(month)}</span><Button variant="secondary" size="icon-md" aria-label="Next month" disabled={month >= now.date.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight /></Button></div>} />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading ? <Skeleton className="h-96 rounded-2xl" /> : data && (
        <>
          <p className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-ink-700">{Object.entries(DAY).map(([key, [label]]) => <span key={key}><b className="font-semibold tabular-nums text-ink-900">{data.counts[key]}</b> {label.toLowerCase()}</span>)}</p>
          <div className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
            <div className="grid grid-cols-7 border-b border-ink-100">{DAYS.map((name) => <span key={name} className="px-2 py-2.5 text-[12.5px] font-medium text-ink-500 sm:px-3">{name.slice(0, 3)}</span>)}</div>
            <div className="grid grid-cols-7">
              {Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, index) => {
                const day = index - lead + 1; const row = byDay.get(day); const inside = day >= 1 && day <= length;
                return <div key={index} className={cn('min-h-[68px] border-b border-r border-ink-100 p-1.5 sm:min-h-[92px] sm:p-2.5', index % 7 === 6 && 'border-r-0 bg-ink-25', !inside && 'bg-ink-25')}>{inside && <><span className={cn('text-[13px] tabular-nums', `${month}-${String(day).padStart(2, '0')}` === now.date ? 'font-bold text-brand-700' : 'text-ink-600')}>{day}</span>{row && <span className={cn('mt-1 block rounded-md px-1.5 py-1 text-[11px] font-medium leading-tight sm:text-[12px]', DAY[row.status][1])}>{DAY[row.status][0]}{row.checkIn && <span className="hidden font-normal sm:block">{clock(row.checkIn)}{row.checkOut && ` – ${clock(row.checkOut)}`}</span>}</span>}</>}</div>;
              })}
            </div>
          </div>
          {!data.days.length && <p className="mt-3 text-ink-500">No attendance is recorded for {monthName(month)}.</p>}
        </>
      )}
    </>
  );
}

/** T-12 */
export function PayslipsPage() {
  useDocumentTitle('Payslips');
  const { data, error, refetch, isLoading } = usePayslips();
  const [picked, setPicked] = useState(null);
  const openId = picked ?? data?.[0]?.id;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <>
      <div className="print:hidden"><PageHeader title="Payslips" description="Salary slips after payroll is posted." actions={openId && <Button variant="secondary" onClick={() => window.print()}><Printer />Print or save PDF</Button>} /></div>
      {!data.length ? <EmptyState title="No payslip yet" description="A payslip appears here when Finance posts the payroll of the month." /> : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <ul className="grid gap-1 rounded-2xl bg-white p-2 shadow-xs ring-1 ring-ink-200 print:hidden">{data.map((row) => <li key={row.id}><button type="button" aria-pressed={openId === row.id} onClick={() => setPicked(row.id)} className={cn('flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2.5 text-left', openId === row.id ? 'bg-brand-50 text-brand-800' : 'text-ink-800 hover:bg-ink-50')}><span className="font-medium">{monthName(row.payrollMonth)}</span><span className="text-[12.5px] tabular-nums">{Math.round(row.net).toLocaleString('en-PK')}</span></button></li>)}</ul>
          <Slip id={openId} />
        </div>
      )}
    </>
  );
}
function Slip({ id }) {
  const { data: d, error, refetch, isLoading } = usePayslip(id);
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  const part = (type, title) => { const lines = d.lines.filter((line) => (type === 'earning' ? line.lineType === 'earning' : line.lineType !== 'earning')); return <div><h3 className="text-[14px] font-semibold">{title}</h3><dl className="mt-2 divide-y divide-ink-100">{lines.map((line) => <div key={line.lineCode + line.description} className="flex justify-between gap-4 py-2 text-[13.5px]"><dt className="text-ink-700">{line.description}</dt><dd className="shrink-0 whitespace-nowrap tabular-nums text-ink-900">{formatMoney(line.amount)}</dd></div>)}{!lines.length && <p className="py-2 text-ink-500">None</p>}</dl></div>; };
  return (
    <article className="rounded-2xl bg-white p-6 shadow-xs ring-1 ring-ink-200 sm:p-8 print:p-0 print:shadow-none print:ring-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-5"><div><p className="text-[13px] text-ink-500">Northbridge University</p><h2 className="mt-1 text-[20px] font-semibold">Salary slip, {monthName(d.payrollMonth)}</h2><p className="mt-1 font-mono text-[12px] text-ink-500">{d.payslipNo}</p></div>
        <div className="text-right"><p className="text-[13px] text-ink-500">Net pay</p><p className="font-display text-[26px] font-semibold tabular-nums text-ink-900">{formatMoney(d.net)}</p></div></header>
      <p className="mt-4 text-[13.5px] text-ink-700"><b className="font-semibold text-ink-900">{d.fullName}</b> ({d.employeeNo}), {d.designationTitle}, {d.departmentName}. {d.paidDays} paid days{d.absentDays ? `, ${d.absentDays} absent` : ''}.{d.bankName && ` Paid to ${d.bankName}, account ending ${d.ibanLast4}.`}</p>
      <div className="mt-6 grid gap-8 sm:grid-cols-2 print:grid-cols-2">{part('earning', 'Earnings')}{part('deduction', 'Deductions and tax')}</div>
      <dl className="mt-5 grid gap-x-8 border-t border-ink-200 pt-3 sm:grid-cols-2 print:grid-cols-2"><div className="flex justify-between py-1.5 font-semibold"><dt>Gross pay</dt><dd className="tabular-nums">{formatMoney(d.gross)}</dd></div><div className="flex justify-between py-1.5 font-semibold"><dt>Total deducted</dt><dd className="tabular-nums">{formatMoney(d.gross - d.net)}</dd></div></dl>
    </article>
  );
}

const PURPOSE = { makeup: 'Makeup class', extra_class: 'Extra class', meeting: 'Meeting' };
/** T-14 */
export function RoomBookingPage() {
  useDocumentTitle('Room booking');
  const today = nowInPakistan().date;
  const [form, setForm] = useState({ date: today, startTime: '14:00', endTime: '15:00', capacity: 30 });
  const [query, setQuery] = useState(null);
  const [room, setRoom] = useState(null);
  const [details, setDetails] = useState({ purpose: 'makeup', title: '' });
  const [cancelling, setCancelling] = useState(null);
  const free = useFreeRooms(query); const bookings = useMyBookings();
  const book = useTeacherMutation(bookRoom); const cancel = useTeacherMutation(cancelBooking);
  const field = (name, label, type, extra) => <Field label={label}>{(props) => <Input id={props.id} type={type} required value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} {...extra} />}</Field>;
  const submit = (event) => { event.preventDefault(); const { date, startTime, endTime } = query; book.mutate({ date, startTime, endTime, roomId: Number(room.id), ...details, title: details.title.trim() }, { onSuccess: () => { setRoom(null); setDetails({ purpose: 'makeup', title: '' }); toast.success(`Room ${room.code} is booked`); }, onError: fail }); };
  return (
    <>
      <PageHeader title="Room booking" description="Find a room that is free of classes, exams and other bookings, up to 60 days ahead." />
      <form onSubmit={(event) => { event.preventDefault(); setQuery({ ...form }); }} className="grid items-end gap-3 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto]">
        {field('date', 'Date', 'date', { min: today })}{field('startTime', 'From', 'time', { min: '08:00', max: '20:00' })}{field('endTime', 'To', 'time', { min: '08:00', max: '20:00' })}{field('capacity', 'Seats needed', 'number', { min: 1, max: 1000 })}
        <Button type="submit" loading={free.isFetching}>Find rooms</Button>
      </form>
      {free.error && <p role="alert" className="mt-4 rounded-xl bg-danger-50 px-4 py-3 text-danger-700">{free.error.errors?.[0]?.message ?? free.error.message}</p>}
      {query && free.data && (
        <section className="mt-6"><h2 className="mb-3 text-[15px] font-semibold">{free.data.length} free {free.data.length === 1 ? 'room' : 'rooms'} on {formatDate(query.date)}, {clock(query.startTime)} to {clock(query.endTime)}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{free.data.slice(0, 30).map((row) => <li key={row.id}><button type="button" onClick={() => setRoom(row)} className="flex w-full items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-left shadow-xs ring-1 ring-ink-200 transition hover:ring-brand-300 focus-visible:shadow-focus focus-visible:outline-none"><span className="min-w-0"><span className="block font-mono text-[13.5px] font-semibold text-ink-900">{row.code}</span><span className="block truncate text-[12.5px] text-ink-500">{row.name}, {row.buildingName}</span></span><span className="shrink-0 text-[13px] tabular-nums text-ink-700">{row.capacity} seats</span></button></li>)}</ul>
          {free.data.length > 30 && <p className="mt-3 text-[13px] text-ink-500">Showing the first 30. Raise the seats needed to narrow the list.</p>}
        </section>
      )}
      <Section title="My bookings" className="mt-6" bodyClassName="p-0">{bookings.data?.length ? <ul className="divide-y divide-ink-100">{bookings.data.map((row) => <li key={row.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5"><DoorOpen className="size-5 text-ink-400" /><span className="min-w-0 flex-1"><span className="block font-medium text-ink-900">{row.title}</span><span className="text-[13px] text-ink-600">Room {row.roomCode} · {formatDate(row.startsAt)}, {formatTime(row.startsAt)} to {formatTime(row.endsAt)} · {PURPOSE[row.bookingType] ?? humanize(row.bookingType)}</span></span>{row.status === 'cancelled' ? <Badge>Cancelled</Badge> : Number(row.isUpcoming) ? <Button size="sm" variant="secondary" onClick={() => setCancelling(row)}>Cancel</Button> : <Badge>Past</Badge>}</li>)}</ul> : <p className="px-5 py-8 text-ink-500">You have not booked a room yet.</p>}</Section>
      <ActionDialog open={Boolean(room)} onOpenChange={(next) => !next && setRoom(null)} title={`Book room ${room?.code ?? ''}`} description={query ? `${formatDate(query.date)}, ${clock(query.startTime)} to ${clock(query.endTime)}` : ''} className="max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Purpose">{(props) => <Select id={props.id} value={details.purpose} onChange={(event) => setDetails({ ...details, purpose: event.target.value })}>{Object.entries(PURPOSE).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field>
          <Field label="Title" required>{(props) => <Input id={props.id} required minLength={3} maxLength={190} placeholder="For example: CS-201 makeup class" value={details.title} onChange={(event) => setDetails({ ...details, title: event.target.value })} />}</Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setRoom(null)}>Cancel</Button><Button type="submit" loading={book.isPending}>Book room</Button></div>
        </form>
      </ActionDialog>
      <ConfirmDialog open={Boolean(cancelling)} onOpenChange={(next) => !next && setCancelling(null)} title="Cancel this booking?" description={cancelling ? `${cancelling.title} in room ${cancelling.roomCode}. The room becomes free for others.` : ''} confirmLabel="Cancel booking" loading={cancel.isPending} onConfirm={() => cancel.mutate(cancelling.id, { onSuccess: () => { setCancelling(null); toast.success('Booking cancelled'); }, onError: fail })} />
    </>
  );
}

/** T-15 */
export function ProfilePage() {
  useDocumentTitle('My profile');
  const { data: d, error, refetch, isLoading } = useTeacherProfile();
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <>
      <PageHeader title={d.fullName} description={`${d.designationTitle ?? 'Teacher'}, ${d.departmentName}`} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <Section title="Employment" description="HR keeps this record. Ask the HR office for a change." bodyClassName="px-5 py-2"><dl className="divide-y divide-ink-100"><Fact label="Employee number">{d.employeeNo}</Fact><Fact label="Type">{humanize(d.employmentType)}</Fact><Fact label="Joined">{formatDate(d.joiningDate)}</Fact><Fact label="Reports to">{d.reportsTo}</Fact><Fact label="Office room">{d.officeRoom}</Fact></dl></Section>
        <div className="space-y-6">
          <Section title="Contact" bodyClassName="px-5 py-2"><dl className="divide-y divide-ink-100"><Fact label="Official email"><span className="break-all">{d.email}</span></Fact><Fact label="Personal email">{d.personalEmail}</Fact><Fact label="Phone">{d.phone}</Fact></dl></Section>
          <Section title="Qualifications" bodyClassName="px-5 py-2">{d.qualifications.length ? <ul className="divide-y divide-ink-100">{d.qualifications.map((row) => <li key={row.id} className="py-3"><p className="font-medium text-ink-900">{row.degree}</p><p className="text-[13px] text-ink-500">{[row.institution, row.year, row.result].filter(Boolean).join(', ')}</p></li>)}</ul> : <p className="py-3 text-ink-500">None recorded.</p>}</Section>
        </div>
      </div>
    </>
  );
}
