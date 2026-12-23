import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { cancelBooking, moveBooking, useCampusLookups, useCampusMutation, useDayPlan, useRoomBookings, useRoomConflicts } from '@/features/campus/admin';
import { BookingForm } from '@/features/campus/components/CampusForms';
import { RoomPicker } from '@/features/campus/components/CampusUi';
import { bookingWord, plural } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { clock, dayLong, DAYS, minutesOf, nowInPakistan } from '@/portals/shared/kit';
import { Button, Checkbox, Dialog, EmptyState, Field, FilterSelect, Input, PageHeader, QueryState, RowActions, SearchInput, SegmentedControl, TableToolbar, usePrompt } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatTime } from '@/shared/lib/format';

const shift = (date, days) => new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);
const KIND = { class: ['Class', 'border-ink-300 bg-ink-100 text-ink-800'], booking: ['Booking', 'border-brand-600 bg-brand-600 text-white'], exam: ['Exam or test', 'border-gold-500 bg-gold-100 text-ink-900'] };

/** A-108 Room bookings — docs/13 §3.0. A day of all rooms on one timeline, the list, and what still sits in a closed room. */
export default function CampusBookingsPage() {
  useDocumentTitle('Room bookings');
  const { data: me } = useMe();
  const today = nowInPakistan().date;
  const [params, setParams] = useListParams({ view: 'day', date: today, buildingId: '', type: 'teaching', busy: '', when: 'upcoming', kind: '', q: '', page: 1, pageSize: 20 });
  const [booking, setBooking] = useState(null);
  const conflicts = useRoomConflicts();
  const waiting = (conflicts.data?.classes.length ?? 0) + (conflicts.data?.bookings.length ?? 0);
  const canBook = hasPermission(me, 'campus.room-bookings.create');
  return (
    <div>
      <PageHeader title="Room bookings" description="Classes, exams and bookings share the same rooms. A room is never given twice." actions={canBook && <Button onClick={() => setBooking({ date: params.date < today ? today : params.date })}><CalendarPlus className="size-4" />Book a room</Button>} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl label="View" value={params.view} onChange={(view) => setParams({ view, page: 1 })} items={[{ value: 'day', label: 'Day' }, { value: 'list', label: 'List' }, { value: 'conflicts', label: waiting ? `Needs a room (${waiting})` : 'Needs a room' }]} />
        {params.view !== 'conflicts' && waiting > 0 && <button type="button" onClick={() => setParams({ view: 'conflicts' })} className="flex items-center gap-2 text-[13.5px] font-medium text-warning-700 hover:underline"><AlertTriangle className="size-4" aria-hidden="true" />{plural(waiting, 'item')} in a closed room</button>}
      </div>
      {params.view === 'day' && <DayView params={params} setParams={setParams} today={today} onBook={canBook ? setBooking : undefined} />}
      {params.view === 'list' && <ListView params={params} setParams={setParams} me={me} />}
      {params.view === 'conflicts' && <Conflicts query={conflicts} me={me} />}
      {booking && <BookingForm start={booking} onClose={() => setBooking(null)} />}
    </div>
  );
}

const FROM = 8 * 60; const TO = 20 * 60; const HOURS = Array.from({ length: 12 }, (_, index) => index + 8);
const at = (minutes) => `${((Math.max(FROM, Math.min(TO, minutes)) - FROM) / (TO - FROM)) * 100}%`;
const pad = (hour) => `${String(hour).padStart(2, '0')}:00`;

function DayView({ params, setParams, today, onBook }) {
  const { data: lookups } = useCampusLookups();
  const plan = useDayPlan({ date: params.date, buildingId: params.buildingId, type: params.type, busyOnly: params.busy === '1' });
  const [open, setOpen] = useState(null);
  const now = nowInPakistan();
  const go = (days) => setParams({ date: shift(params.date, days) });
  const groups = Object.entries((plan.data?.rooms ?? []).reduce((map, room) => { (map[room.buildingName] ??= []).push(room); return map; }, {}));
  return (
    <TableCard>
      <TableToolbar>
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="icon-md" aria-label="Day before" onClick={() => go(-1)}><ChevronLeft /></Button>
          <Input type="date" aria-label="Day" value={params.date} onChange={(event) => event.target.value && setParams({ date: event.target.value })} className="w-40" />
          <Button variant="secondary" size="icon-md" aria-label="Day after" onClick={() => go(1)}><ChevronRight /></Button>
          {params.date !== today && <Button variant="ghost" onClick={() => setParams({ date: today })}>Today</Button>}
        </div>
        <FilterSelect label="Building" value={params.buildingId} onChange={(buildingId) => setParams({ buildingId })} options={(lookups?.buildings ?? []).map((row) => ({ value: String(row.id), label: row.name }))} />
        <FilterSelect label="Rooms" value={params.type} onChange={(type) => setParams({ type })} options={[{ value: 'teaching', label: 'Teaching rooms' }, { value: 'exam_hall', label: 'Exam halls' }, { value: 'auditorium', label: 'Auditoriums' }, { value: 'meeting_room', label: 'Meeting rooms' }]} />
        <Checkbox label="Only rooms in use" checked={params.busy === '1'} onChange={(event) => setParams({ busy: event.target.checked ? '1' : '' })} />
      </TableToolbar>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-3">
        <h2 className="text-[15px] font-semibold text-ink-900">{dayLong(params.date)}</h2>
        <p className="flex flex-wrap gap-4 text-[12.5px] text-ink-600">{Object.values(KIND).map(([label, tone]) => <span key={label} className="flex items-center gap-1.5"><i className={cn('size-3 rounded-sm border', tone)} />{label}</span>)}</p>
      </div>
      <QueryState query={plan}>
        {groups.length ? (
          <div className={cn('overflow-auto transition-opacity lg:max-h-[640px]', plan.isPlaceholderData && 'opacity-60')}>
            <div className="min-w-[1080px]">
              <div className="sticky top-0 z-20 grid grid-cols-[170px_minmax(0,1fr)] border-b border-ink-200 bg-white text-[12px] text-ink-500">
                <span className="sticky left-0 bg-white px-5 py-2">Room</span>
                <div className="grid grid-cols-12">{HOURS.map((hour) => <span key={hour} className="border-l border-ink-100 px-1.5 py-2 tabular-nums">{clock(pad(hour)).replace(':00', '')}</span>)}</div>
              </div>
              {groups.map(([building, rooms]) => (
                <section key={building} aria-label={building}>
                  <h3 className="border-b border-ink-100 bg-ink-50 py-1.5 text-[12.5px] font-semibold text-ink-700"><span className="sticky left-5">{building}</span></h3>
                  {rooms.map((room) => {
                    const canPick = onBook && room.status === 'active' && params.date >= today;
                    return (
                      <div key={room.id} className="grid grid-cols-[170px_minmax(0,1fr)] border-b border-ink-100 last:border-ink-200">
                        <Link to={`/admin/campus/rooms/${room.id}`} className="sticky left-0 z-10 bg-white px-5 py-2 hover:text-brand-700"><span className="block font-mono text-[12.5px] font-semibold">{room.code}</span><span className="block text-[12px] text-ink-500">{room.capacity} seats</span></Link>
                        <div className={cn('relative grid h-[52px] grid-cols-12', room.status !== 'active' && 'bg-warning-50')}>
                          {HOURS.map((hour) => (canPick && !(params.date === today && hour * 60 <= now.minutes)
                            ? <button key={hour} type="button" tabIndex={-1} aria-label={`Book ${room.code} at ${clock(pad(hour))}`} onClick={() => onBook({ roomId: room.id, roomLabel: room.code, date: params.date, startTime: pad(hour), endTime: pad(hour + 1) })} className="group border-l border-ink-100 text-[18px] text-transparent transition hover:bg-brand-50 hover:text-brand-600">+</button>
                            : <span key={hour} className="border-l border-ink-100" />))}
                          {room.status !== 'active' && <span className="absolute inset-y-0 left-3 flex items-center text-[12.5px] font-medium text-warning-700">Not available</span>}
                          {params.date === today && now.minutes > FROM && now.minutes < TO && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-danger-700" style={{ left: at(now.minutes) }} />}
                          {room.events.map((event) => (
                            <button key={event.id} type="button" onClick={() => setOpen({ ...event, room })} title={`${event.title}, ${clock(event.startTime)} to ${clock(event.endTime)}`} style={{ left: at(minutesOf(event.startTime)), width: `calc(${at(minutesOf(event.endTime))} - ${at(minutesOf(event.startTime))} - 2px)` }}
                              className={cn('absolute inset-y-1.5 overflow-hidden rounded-md border px-1 text-left text-[11px] font-medium leading-tight transition hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none', KIND[event.kind][1])}><span className="block truncate">{event.title}</span></button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </section>
              ))}
            </div>
          </div>
        ) : <EmptyState icon={CalendarDays} title={params.busy ? 'No room is in use on this day' : 'No rooms match'} description={params.busy ? 'Choose another day, or show all rooms.' : 'Change the building or the kind of room.'} />}
      </QueryState>
      {open && <Dialog open onOpenChange={(value) => !value && setOpen(null)} title={open.title} description={`${KIND[open.kind][0]} in ${open.room.code}`} className="max-w-md">
        <dl className="space-y-2 text-[14px]"><div className="flex justify-between gap-4"><dt className="text-ink-500">Time</dt><dd className="font-medium">{clock(open.startTime)} to {clock(open.endTime)}</dd></div><div className="flex justify-between gap-4"><dt className="text-ink-500">Room</dt><dd className="text-right font-medium">{open.room.code}, {open.room.buildingName}</dd></div></dl>
        {open.detail && <p className="mt-3 text-[14px] text-ink-700">{open.detail}</p>}
        <div className="mt-6 flex justify-end gap-2">{open.kind === 'class' && <Button variant="secondary" asChild><Link to={`/admin/academic/sections?q=${encodeURIComponent(open.title)}`}>Open class</Link></Button>}{open.kind === 'booking' && <Button variant="secondary" onClick={() => setParams({ view: 'list', q: open.title, when: params.date < today ? 'past' : 'upcoming' })}>Open in list</Button>}<Button onClick={() => setOpen(null)}>Done</Button></div>
      </Dialog>}
    </TableCard>
  );
}

function MoveDialog({ booking, onClose }) {
  const move = useCampusMutation(moveBooking);
  const [room, setRoom] = useState(null);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Move to another room" description={`${booking.title}, ${formatDate(booking.startsAt)}, now in ${booking.roomCode}`} className="max-w-md">
      <Field label="New room" helper="The move is refused if the room is taken at that time." error={move.error?.message}>{(field) => <RoomPicker {...field} value={room} onChange={setRoom} filter={{ status: 'active' }} />}</Field>
      <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!room} loading={move.isPending} onClick={() => move.mutate({ id: booking.id, roomId: room }, { onSuccess: () => { toast.success('Booking moved'); onClose(); } })}>Move</Button></div>
    </Dialog>
  );
}

function ListView({ params, setParams, me }) {
  const list = useRoomBookings({ when: params.when, kind: params.kind, q: params.q, page: params.page, pageSize: params.pageSize });
  const cancel = useCampusMutation(cancelBooking);
  const [ask, prompt] = usePrompt();
  const [moving, setMoving] = useState(null);
  const can = hasPermission(me, 'campus.room-bookings.update');
  const stop = async (row) => {
    const values = await ask({ title: 'Cancel this booking?', description: `${row.title}, ${row.roomCode}, ${formatDate(row.startsAt)}`, submitLabel: 'Cancel booking', fields: [{ name: 'note', label: 'Reason', type: 'textarea', required: true }] });
    if (values) cancel.mutate({ id: row.id, note: values.note }, { onSuccess: () => toast.success('Booking cancelled'), onError: (error) => toast.error(error.message) });
  };
  return (
    <TableCard>
      <TableToolbar>
        <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Title, room or person" />
        <SegmentedControl size="sm" label="Time" value={params.when} onChange={(when) => setParams({ when })} items={[{ value: 'upcoming', label: 'Coming' }, { value: 'past', label: 'Past' }, { value: 'cancelled', label: 'Cancelled' }]} />
        <FilterSelect label="Kind" value={params.kind} onChange={(kind) => setParams({ kind })} options={[{ value: 'manual', label: 'Bookings' }, { value: 'exam', label: 'Exams and tests' }]} />
      </TableToolbar>
      <DataTable caption="Bookings" rows={list.data?.rows} meta={list.data?.meta} loading={list.isLoading} error={list.error} onRetry={list.refetch} filtered={Boolean(params.q || params.kind)} onClearFilters={() => setParams({ q: '', kind: '' })}
        columns={[
          { key: 'title', header: 'Booking', cell: (row) => <span><span className="block font-medium text-ink-900">{row.title}</span><span className="block text-[12.5px] text-ink-500">{bookingWord(row.bookingType)}</span></span> },
          { key: 'startsAt', header: 'When', cell: (row) => <span className="tabular-nums"><span className="block">{formatDate(row.startsAt)}</span><span className="block text-[12.5px] text-ink-500">{formatTime(row.startsAt)} to {formatTime(row.endsAt)}</span></span> },
          { key: 'roomCode', header: 'Room', cell: (row) => <span><Link to={`/admin/campus/rooms/${row.roomId}`} className="block font-mono text-[13px] font-medium hover:text-brand-700">{row.roomCode}</Link><span className="block text-[12.5px] text-ink-500">{row.buildingName}</span></span> },
          { key: 'bookedByName', header: 'Booked by', priority: 2, cell: (row) => row.bookedByName ?? 'System' },
        ]}
        rowActions={can && params.when === 'upcoming' ? (row) => (row.isManual ? <RowActions items={[{ label: 'Move to another room', onSelect: () => setMoving(row) }, { label: 'Cancel booking', danger: true, onSelect: () => stop(row) }]} /> : <Link to="/admin/exams/schedule" className="text-[13px] font-medium text-brand-700 hover:underline">Open exams</Link>) : undefined}
        empty={<EmptyState icon={CalendarDays} title="No bookings" description="Bookings appear here as soon as they are made." />} />
      <TablePagination meta={list.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      {prompt}{moving && <MoveDialog booking={moving} onClose={() => setMoving(null)} />}
    </TableCard>
  );
}

function Conflicts({ query, me }) {
  const [moving, setMoving] = useState(null);
  const can = hasPermission(me, 'campus.room-bookings.update');
  return (
    <QueryState query={query}>
      {(data) => (data.classes.length + data.bookings.length ? (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
          {data.classes.map((slot) => <li key={`c${slot.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="font-medium text-ink-900">{slot.courseCode} {slot.courseTitle}, section {slot.sectionCode}</p><p className="text-[13px] text-ink-600">Every {DAYS[slot.dayOfWeek - 1]}, {clock(slot.startTime)} to {clock(slot.endTime)}, {slot.enrolled} students. <span className="font-mono">{slot.roomCode}</span> is closed.</p></div><Button variant="secondary" asChild><Link to={"/admin/academic/timetable"}>Change the class</Link></Button></li>)}
          {data.bookings.map((booking) => <li key={`b${booking.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="font-medium text-ink-900">{booking.title}</p><p className="text-[13px] text-ink-600">{formatDate(booking.startsAt)}, {formatTime(booking.startsAt)} to {formatTime(booking.endsAt)}. <span className="font-mono">{booking.roomCode}</span> is closed.</p></div>{booking.isManual ? can && <Button variant="secondary" onClick={() => setMoving(booking)}>Move to another room</Button> : <Button variant="secondary" asChild><Link to="/admin/exams/schedule">Change the exam</Link></Button>}</li>)}
          {moving && <MoveDialog booking={moving} onClose={() => setMoving(null)} />}
        </ul>
      ) : <EmptyState icon={CalendarDays} title="Every class and booking has an open room" description="When a room closes, what was planned there is listed here until it gets another room." />)}
    </QueryState>
  );
}
