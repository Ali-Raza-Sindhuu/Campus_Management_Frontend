import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get } from '@/shared/api/httpClient';
import { plural } from '@/shared/lib/format';
import { Field, Select } from '@/shared/ui/Field';
import { DAYS, hhmm } from '../week';

/**
 * A-226 slot form (docs/13 §5.1 S14–S16): pick the section, day, first and last period and slot type; the room list then
 * shows only teaching rooms that seat the section and are free at that time, grouped by building.
 */
export function SlotForm({ sections, periods, onSave, start = {} }) {
  const first = periods.find((period) => hhmm(period.startTime) === start.from) ?? periods[0];
  const [sectionId, setSectionId] = useState(start.sectionId ? String(start.sectionId) : '');
  const [dayOfWeek, setDayOfWeek] = useState(String(start.dayOfWeek ?? 1));
  const [slotType, setSlotType] = useState('lecture');
  const [from, setFrom] = useState(first ? hhmm(first.startTime) : '');
  const [to, setTo] = useState(first ? hhmm(first.endTime) : '');
  const [roomId, setRoomId] = useState('');
  const ends = periods.filter((period) => hhmm(period.endTime) > from);
  const ready = Boolean(sectionId && from && to);
  const rooms = useQuery({
    queryKey: ['admin', 'academic', 'free-rooms', sectionId, dayOfWeek, from, to, slotType],
    queryFn: ({ signal }) => get('admin/academic/timetable/free-rooms', { classSectionId: sectionId, dayOfWeek, startTime: from, endTime: to, slotType }, signal).then((response) => response.data),
    enabled: ready,
  });
  const section = sections.find((item) => String(item.id) === sectionId);
  const byBuilding = (rooms.data ?? []).reduce((groups, room) => ({ ...groups, [room.buildingName]: [...(groups[room.buildingName] ?? []), room] }), {});
  /** Any change of section or time can take the chosen room away. */
  const change = (set) => (event) => { set(event.target.value); setRoomId(''); };
  const submit = async (event) => {
    event.preventDefault();
    if (!sectionId) { toast.error('Choose a section'); return; }
    if (!roomId) { toast.error('Choose a room'); return; }
    try {
      await onSave({ classSectionId: Number(sectionId), dayOfWeek: Number(dayOfWeek), startTime: from, endTime: to, roomId: Number(roomId), slotType });
    } catch (error) { toast.error(error.errors?.[0]?.message ?? error.message); }
  };
  if (!periods.length) return <p className="text-sm text-danger-700">There is no bell schedule yet. Add teaching periods first.</p>;
  return (
    <form id="slot-form" className="space-y-4" onSubmit={submit}>
      <Field label="Class section" required helper={section ? `${section.maxSeats} seats, ${section.scheduledHours} of ${section.requiredContactHours} hours a week placed` : undefined}>
        {(props) => (
          <Select {...props} value={sectionId} onChange={change(setSectionId)}>
            <option value="">Choose section…</option>
            {sections.map((item) => <option key={item.id} value={item.id}>{item.courseCode} {item.code}, {item.courseTitle}, {item.batchSectionCode ? `${item.batchCode} ${item.batchSectionCode}` : item.offeredForBatchCode ?? 'open to all'}</option>)}
          </Select>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Day" required>{(props) => <Select {...props} value={dayOfWeek} onChange={change(setDayOfWeek)}>{DAYS.map((day, index) => <option key={day} value={String(index + 1)}>{day}</option>)}</Select>}</Field>
        <Field label="Type" required>{(props) => <Select {...props} value={slotType} onChange={change(setSlotType)}><option value="lecture">Lecture</option><option value="lab">Lab</option><option value="tutorial">Tutorial</option></Select>}</Field>
        <Field label="From" required>
          {(props) => (
            <Select {...props} value={from} onChange={(event) => { const next = periods.find((period) => hhmm(period.startTime) === event.target.value); change(setFrom)(event); setTo(next ? hhmm(next.endTime) : ''); }}>
              {periods.map((period) => <option key={period.id} value={hhmm(period.startTime)}>{period.code}, {hhmm(period.startTime)}</option>)}
            </Select>
          )}
        </Field>
        <Field label="To" required helper={slotType === 'lab' ? 'A 3-hour lab takes two periods' : undefined}>
          {(props) => <Select {...props} value={to} onChange={change(setTo)}>{ends.map((period) => <option key={period.id} value={hhmm(period.endTime)}>{period.code}, ends {hhmm(period.endTime)}</option>)}</Select>}
        </Field>
      </div>
      <Field label="Room" required helper={!ready ? 'Choose the section first' : rooms.isFetching ? 'Finding free rooms…' : `${plural(rooms.data?.length ?? 0, 'free room')} with enough seats`}>
        {(props) => (
          <Select {...props} disabled={!ready} value={roomId} onChange={(event) => setRoomId(event.target.value)}>
            <option value="">Choose a free room…</option>
            {Object.entries(byBuilding).map(([building, list]) => list.map((room) => <option key={room.id} value={room.id}>{room.code}, {building}, {room.roomType.replace(/_/g, ' ')}, {room.capacity} seats</option>))}
          </Select>
        )}
      </Field>
    </form>
  );
}
