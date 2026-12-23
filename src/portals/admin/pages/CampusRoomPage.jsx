import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, Pencil } from 'lucide-react';
import { useCampusLookups, useCampusRoom } from '@/features/campus/admin';
import { BookingForm, RoomForm, TicketForm } from '@/features/campus/components/CampusForms';
import { RoomStatusDialog, State } from '@/features/campus/components/CampusUi';
import { ASSET_STATUS, bookingWord, ROOM_STATUS, TICKET_STATUS } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { WeekTimetable } from '@/portals/shared/kit';
import { Button, PageHeader, QueryState, RowActions, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatNumber, formatTime, humanize } from '@/shared/lib/format';

const Block = ({ title, action, children }) => <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs"><div className="mb-2 flex min-h-8 items-center justify-between gap-3"><h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>{action}</div>{children}</section>;
const None = ({ children }) => <p className="text-[13.5px] text-ink-600">{children}</p>;

/** A-107 Room — docs/13 §3.0: its week first, then what is booked, inside and broken. */
export default function CampusRoomPage() {
  const { id } = useParams();
  const [termId, setTermId] = useState('');
  const query = useCampusRoom(id, termId ? { termId } : undefined);
  useDocumentTitle(query.data?.code ?? 'Room');
  return <QueryState query={query}>{(room) => <Room room={room} onTerm={setTermId} />}</QueryState>;
}

function Room({ room, onTerm }) {
  const navigate = useNavigate();
  const { data: me } = useMe(); const { data: lookups } = useCampusLookups();
  const can = (code) => hasPermission(me, code);
  const [open, setOpen] = useState(null); const close = () => setOpen(null);
  const facts = [['Type', humanize(room.roomType)], ['Seats', formatNumber(room.capacity)], ['Seats in an exam', room.examCapacity ? formatNumber(room.examCapacity) : 'Not for exams'], ['Owner', room.departmentName ?? 'Shared'], ['Booking', room.isBookable ? 'Can be booked' : 'Cannot be booked'], ['Wheelchair', room.isAccessible ? 'Can get in' : 'No access'], ...(room.areaSqft ? [['Area', `${formatNumber(room.areaSqft)} sq ft`]] : [])];
  const statuses = { active: 'Open again', under_maintenance: 'Put under maintenance', closed: 'Close room' };
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Buildings', to: '/admin/campus/buildings' }, { label: room.buildingName, to: `/admin/campus/buildings/${room.buildingId}` }, { label: room.code }]} title={room.name ?? room.code} badge={<State words={ROOM_STATUS} value={room.status} />} description={`${room.name ? `${room.code}, ` : ''}${room.floorName}, ${room.buildingName}`}
        actions={<>
          {can('campus.rooms.update') && <Button variant="secondary" onClick={() => setOpen('edit')}><Pencil className="size-4" />Edit</Button>}
          {can('campus.room-bookings.create') && room.isBookable && room.status === 'active' && <Button onClick={() => setOpen('book')}><CalendarPlus className="size-4" />Book</Button>}
          {can('campus.rooms.update') && <RowActions label="More actions" items={Object.entries(statuses).filter(([key]) => key !== room.status).map(([key, label]) => ({ label, onSelect: () => setOpen({ status: key }) }))} />}
        </>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Block title="Week" action={lookups?.terms.length > 1 && <div className="w-40"><Select aria-label="Term" value={String(room.term?.id ?? '')} onChange={(event) => onTerm(event.target.value)}>{lookups.terms.map((term) => <option key={term.id} value={String(term.id)}>{term.name}</option>)}</Select></div>}>
            {room.slots.length ? <><p className="mb-4 text-[13.5px] text-ink-600">{room.weeklyHours} class hours a week{room.use !== null && `, ${room.use}% of the teaching week`}.</p><WeekTimetable slots={room.slots.map((slot) => ({ ...slot, roomCode: `Section ${slot.sectionCode}` }))} onPick={(slot) => navigate(`/admin/academic/sections?q=${encodeURIComponent(slot.courseCode)}`)} /></> : <None>No classes in {room.term?.name ?? 'this term'}.</None>}
          </Block>
          <Block title="Coming bookings">
            {room.bookings.length ? <ul className="divide-y divide-ink-100">{room.bookings.map((booking) => <li key={booking.id} className="grid gap-1 py-2.5 text-[13.5px] sm:grid-cols-[190px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"><span className="tabular-nums text-ink-600">{formatDate(booking.startsAt)}, {formatTime(booking.startsAt)}</span><span className="truncate font-medium text-ink-900">{booking.title}</span><span className="text-ink-500">{bookingWord(booking.bookingType)}</span></li>)}</ul> : <None>Nothing is booked.</None>}
          </Block>
          <Block title="Maintenance" action={can('campus.maintenance.create') && <Button size="sm" variant="ghost" onClick={() => setOpen('ticket')}>New request</Button>}>
            {room.tickets.length ? <ul className="divide-y divide-ink-100">{room.tickets.map((ticket) => <li key={ticket.id} className="flex items-center justify-between gap-3 py-2.5"><Link to={`/admin/campus/maintenance?ticket=${ticket.id}`} className="min-w-0"><span className="block truncate text-[14px] font-medium text-ink-900 hover:text-brand-700">{ticket.title}</span><span className="text-[12.5px] text-ink-500">{ticket.ticketNo}, {formatDate(ticket.createdAt)}</span></Link><State words={TICKET_STATUS} value={ticket.status} /></li>)}</ul> : <None>No requests for this room.</None>}
          </Block>
        </div>
        <aside className="space-y-6">
          <Block title="Details"><dl className="divide-y divide-ink-100">{facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2 text-[13.5px]"><dt className="text-ink-500">{label}</dt><dd className="text-right font-medium text-ink-900">{value}</dd></div>)}</dl>{room.notes && <p className="mt-3 text-[13.5px] text-ink-600">{room.notes}</p>}</Block>
          <Block title="Equipment">{room.features.length ? <ul className="space-y-1.5 text-[13.5px] text-ink-800">{room.features.map((feature) => <li key={feature.id} className="flex justify-between gap-3"><span>{feature.name}</span>{feature.quantity > 1 && <span className="tabular-nums text-ink-500">{feature.quantity}</span>}</li>)}</ul> : <None>Nothing listed.</None>}</Block>
          {room.offices.length > 0 && <Block title="Office of"><ul className="space-y-1.5 text-[13.5px] text-ink-800">{room.offices.map((person) => <li key={person.employeeNo}>{person.fullName}</li>)}</ul></Block>}
          <Block title="Assets here" action={can('campus.assets.view') && room.assets.length > 0 && <Button size="sm" variant="ghost" asChild><Link to={`/admin/campus/assets?roomId=${room.id}`}>Open list</Link></Button>}>{room.assets.length ? <ul className="space-y-2 text-[13.5px]">{room.assets.slice(0, 8).map((asset) => <li key={asset.id} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate text-ink-800">{asset.name}</span><span className="shrink-0 font-mono text-[12px] text-ink-500">{asset.status === 'in_use' ? asset.assetTag : ASSET_STATUS[asset.status][0]}</span></li>)}{room.assets.length > 8 && <li className="text-ink-500">and {room.assets.length - 8} more</li>}</ul> : <None>Nothing in the register.</None>}</Block>
        </aside>
      </div>
      {open === 'edit' && <RoomForm room={room} onClose={close} onSaved={close} />}
      {open === 'book' && <BookingForm start={{ roomId: room.id, roomLabel: room.code }} onClose={close} />}
      {open === 'ticket' && <TicketForm start={{ roomId: room.id, placeLabel: `${room.code}, ${room.buildingName}` }} onClose={close} />}
      {open?.status && <RoomStatusDialog room={room} status={open.status} onClose={close} />}
    </div>
  );
}
