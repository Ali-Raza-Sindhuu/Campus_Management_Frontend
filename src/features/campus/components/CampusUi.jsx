import { useState } from 'react';
import { PageLink } from '@/shared/ui/PageLink';
import { toast } from 'sonner';
import { Building2 } from 'lucide-react';
import { get } from '@/shared/api/httpClient';
import { resolveMediaUrl } from '@/shared/lib/media';
import { AsyncSelect, Badge, Button, Dialog, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, humanize } from '@/shared/lib/format';
import { clock, DAYS } from '@/portals/shared/kit';
import { setRoomStatus, useCampusMutation, useRoomImpact } from '../admin';
import { plural, roomIcon, shadeOfUse } from '../words';

export const State = ({ words, value }) => <Badge intent={words[value]?.[1]} dot>{words[value]?.[0] ?? humanize(value)}</Badge>;

/** Search a room by code or name. `onChange(id, option)`; the option carries capacity and type. */
export function RoomPicker({ value, valueLabel, onChange, filter = {}, ...field }) {
  return <AsyncSelect {...field} value={value} valueLabel={valueLabel} onChange={onChange} placeholder="Choose a room" searchPlaceholder="Room code or name" queryKey={['campus', 'room-picker', filter]}
    load={async (q, signal) => (await get('admin/campus/rooms', { q, pageSize: 20, ...filter }, signal)).rows.map((room) => ({ id: room.id, code: room.code, label: `${room.code}${room.name ? `, ${room.name}` : ''} (${room.capacity} seats)`, room }))} />;
}

export function BuildingPhoto({ src, name, className }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? <img src={resolveMediaUrl(src)} alt={name} loading="lazy" onError={() => setFailed(true)} className={cn('size-full object-cover', className)} />
    : <span className={cn('flex size-full items-center justify-center bg-ink-100 text-ink-400', className)}><Building2 className="size-8" aria-hidden="true" /><span className="sr-only">No photo</span></span>;
}

export function UseBar({ value, className }) {
  return <span className={cn('block h-1.5 overflow-hidden rounded-full bg-ink-100', className)} role="img" aria-label={`${value ?? 0}% of the week used`}><span className="block h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, value ?? 0)}%` }} /></span>;
}

/**
 * The building as a cross-section: top floor first, basement last, each room as wide as its seats and as dark as its use.
 * It answers "where is there space" without reading a table.
 */
export function BuildingSection({ building, onAddRooms }) {
  const floors = [...building.floors].sort((a, b) => b.level - a.level);
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white">
      <ol>
        {floors.map((floor) => {
          const rooms = building.rooms.filter((room) => Number(room.floorId) === Number(floor.id));
          return (
            <li key={floor.id} className={cn('grid gap-3 border-b border-ink-200 p-4 last:border-0 sm:grid-cols-[132px_minmax(0,1fr)]', floor.level < 0 && 'bg-ink-50')}>
              <div className="flex items-start justify-between gap-2 sm:flex-col">
                <div><h3 className="text-[14px] font-semibold text-ink-900">{floor.name}</h3><p className="text-[12.5px] text-ink-500">{plural(rooms.length, 'room')}, {rooms.reduce((sum, room) => sum + room.capacity, 0)} seats</p></div>
                {onAddRooms && <Button size="sm" variant="ghost" className="-ml-3 max-sm:ml-0" onClick={() => onAddRooms(floor)}>Add rooms</Button>}
              </div>
              {rooms.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {rooms.map((room) => {
                    const Icon = roomIcon(room.roomType); const off = room.status !== 'active';
                    return (
                      <li key={room.id} style={{ flex: `${Math.max(10, Math.min(120, room.capacity))} 1 ${Math.max(92, Math.min(190, 72 + room.capacity))}px`, maxWidth: 320 }}>
                        <PageLink can="campus.rooms.view" to={`/admin/campus/rooms/${room.id}`} title={`${room.code}, ${humanize(room.roomType)}, ${room.capacity} seats${room.use === null ? '' : `, ${room.use}% used`}${off ? `, ${humanize(room.status)}` : ''}`}
                          className={cn('flex h-[68px] flex-col justify-between rounded-md border px-2.5 py-2 transition hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none', off ? 'border-warning-200 bg-warning-50 text-warning-700' : shadeOfUse(room.use))}>
                          <span className="flex items-center justify-between gap-1"><span className="font-mono text-[12.5px] font-semibold">{room.number}</span><Icon className="size-3.5 shrink-0 opacity-70" aria-hidden="true" /></span>
                          <span className="truncate text-[11.5px] leading-tight">{off ? 'Not available' : room.name ?? humanize(room.roomType)}<span className="block tabular-nums opacity-80">{room.capacity} seats</span></span>
                        </PageLink>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="self-center text-[13px] text-ink-500">No rooms on this floor yet.</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
export const UseKey = () => (
  <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-600">
    {[[0, 'No classes'], [10, 'Under 15%'], [20, '15 to 29%'], [40, '30 to 49%'], [60, '50% or more']].map(([use, label]) => <span key={label} className="flex items-center gap-1.5"><i className={cn('size-3.5 rounded-sm border', shadeOfUse(use))} />{label}</span>)}
    <span className="flex items-center gap-1.5"><i className="size-3.5 rounded-sm border border-warning-200 bg-warning-50" />Not available</span>
  </p>
);

/** Rooms in use for each day and hour of the teaching week. */
export function UseHeatmap({ heat, rooms }) {
  const hours = Array.from({ length: 10 }, (_, index) => index + 8);
  const days = Object.keys(heat).some((key) => key.startsWith('6-')) ? 6 : 5;
  const shade = (count) => (!count ? 'bg-ink-50 text-ink-400' : count / rooms <= 0.25 ? 'bg-brand-100 text-brand-900' : count / rooms <= 0.6 ? 'bg-brand-300 text-brand-900' : 'bg-brand-600 text-night-0');
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[540px] table-fixed border-separate border-spacing-1 text-center text-[12.5px]">
        <caption className="sr-only">Rooms in use by day and hour</caption>
        <thead><tr><th className="w-12"><span className="sr-only">Day</span></th>{hours.map((hour) => <th key={hour} scope="col" className="font-normal text-ink-500">{clock(`${hour}:00`).replace(':00', '')}</th>)}</tr></thead>
        <tbody>{DAYS.slice(0, days).map((day, index) => <tr key={day}><th scope="row" className="pr-1 text-left font-medium text-ink-600">{day.slice(0, 3)}</th>{hours.map((hour) => { const count = heat[`${index + 1}-${hour}`] ?? 0; return <td key={hour} title={`${day} ${clock(`${hour}:00`)}: ${count} of ${rooms} rooms in use`} className={cn('h-8 rounded tabular-nums', shade(count))}>{count || ''}</td>; })}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** CA5 — before a room stops being available, show the classes and bookings that then need another room. */
export function RoomStatusDialog({ room, status, onClose }) {
  const impact = useRoomImpact(room.id, status !== 'active');
  const change = useCampusMutation(setRoomStatus);
  const classes = impact.data?.classes ?? []; const bookings = impact.data?.bookings ?? [];
  const used = classes.length + bookings.length;
  const save = () => change.mutate({ id: room.id, status, confirm: true }, { onSuccess: () => { toast.success(status === 'active' ? `${room.code} is open again` : `${room.code} is closed`); onClose(); }, onError: (error) => toast.error(error.message) });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} className="max-w-xl" title={status === 'active' ? `Open ${room.code} again?` : status === 'closed' ? `Close ${room.code}?` : `Put ${room.code} under maintenance?`}
      description={status === 'active' ? 'It can be booked and used for classes from now on.' : 'Nobody can book it until you open it again.'}>
      {status !== 'active' && (impact.isLoading ? <Skeleton className="h-24" /> : used ? (
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 text-[13.5px] text-warning-700">
          <p className="font-semibold">{plural(used, 'item')} will need another room</p>
          <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
            {classes.map((slot) => <li key={slot.id}>{slot.courseCode} section {slot.sectionCode}, {DAYS[slot.dayOfWeek - 1]} {clock(slot.startTime)}</li>)}
            {bookings.map((booking) => <li key={`b${booking.id}`}>{booking.title}, {formatDate(booking.startsAt)}</li>)}
          </ul>
          <p className="mt-3">They stay as they are. Move them from the list in Room bookings.</p>
        </div>
      ) : impact.data && <p className="text-[13.5px] text-ink-600">No class or booking uses it from today.</p>)}
      <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={status === 'active' ? 'primary' : 'danger'} loading={change.isPending} disabled={status !== 'active' && !impact.data} onClick={save}>{status === 'active' ? 'Open room' : status === 'closed' ? 'Close room' : 'Start maintenance'}</Button></div>
    </Dialog>
  );
}
