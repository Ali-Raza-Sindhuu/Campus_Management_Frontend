import { useMemo, useState } from 'react';
import { PageLink } from '@/shared/ui/PageLink';
import { Plus } from 'lucide-react';
import { Button, Popover, PopoverContent, PopoverTrigger, SegmentedControl } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { DAYS, hhmm, rowsOf } from '../week';

const batchOf = (slot) => (slot.batchCode ? `${slot.batchCode} ${slot.batchSectionCode}` : slot.offeredForBatchCode ?? 'Open to all');

/** One class on the board. Pointing at it lifts every meeting of the same section; a click opens its card. */
function ClassTile({ slot, from, lit, dim, onLight, onRemove }) {
  const [open, setOpen] = useState(false);
  const start = hhmm(slot.startTime);
  const facts = [
    ['Time', `${DAYS[slot.dayOfWeek - 1]}, ${start} to ${hhmm(slot.endTime)}`],
    ['Room', <PageLink can="campus.rooms.view" key="room" to={`/admin/campus/rooms/${slot.roomId}`} className="font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900">{slot.roomCode}</PageLink>],
    ['Teacher', slot.instructorName ?? 'Not chosen'],
    ['Batch', batchOf(slot)],
    ['Seats', `${slot.enrolledCount ?? 0} of ${slot.maxSeats} taken`],
  ];
  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); onLight(next ? slot.classSectionId : null); }}>
      <PopoverTrigger asChild>
        <button type="button" onMouseEnter={() => onLight(slot.classSectionId)} onMouseLeave={() => !open && onLight(null)} onFocus={() => onLight(slot.classSectionId)} onBlur={() => !open && onLight(null)}
          className={cn('block w-full rounded-lg px-2 py-1.5 text-left transition-[background-color,color,opacity,transform] duration-200 focus-visible:shadow-focus focus-visible:outline-none',
            lit ? 'bg-brand-600 text-night-0' : 'bg-ink-100 text-ink-900', lit && '-translate-y-px', dim && 'opacity-35')}>
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[12.5px] font-semibold">{slot.courseCode} {slot.sectionCode}</span>
            {start !== from && <span className={cn('shrink-0 text-[11.5px] tabular-nums', lit ? 'text-night-0' : 'text-ink-600')}>{start}</span>}
          </span>
          <span className={cn('flex justify-between gap-2 text-[11.5px]', lit ? 'text-night-0' : 'text-ink-600')}><span className="shrink-0">{slot.roomCode}</span><span className="truncate">{slot.batchCode ?? slot.offeredForBatchCode ?? 'Open'}</span></span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-xl p-4" aria-label={`${slot.courseCode} ${slot.sectionCode}`}>
        <p className="text-[15px] font-semibold leading-snug text-ink-900">{slot.courseTitle}</p>
        <p className="text-[13px] text-ink-600">{slot.courseCode}, section {slot.sectionCode}</p>
        <dl className="mt-3 space-y-1.5 text-[13px]">
          {facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-ink-600">{label}</dt><dd className="text-right text-ink-900">{value}</dd></div>)}
        </dl>
        {onRemove && <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => { setOpen(false); onLight(null); onRemove(slot); }}>Remove from timetable</Button>}
      </PopoverContent>
    </Popover>
  );
}

/**
 * A-226 week board (docs/13 §5.1): Monday–Saturday by bell-schedule period. `onPlace` and `onRemove` are left out when
 * the term is locked; the empty periods then go too, because there is nothing to place in them.
 */
export function TimetableBoard({ slots, periods, onPlace, onRemove }) {
  const [light, setLight] = useState(null);
  const [day, setDay] = useState(String(Math.min(6, new Date().getDay() || 1)));
  const rows = useMemo(() => rowsOf(periods, slots).filter((row) => onPlace || row.slots.length), [periods, slots, onPlace]);
  const tiles = (row, dayOfWeek) => row.slots.filter((slot) => slot.dayOfWeek === dayOfWeek).map((slot) => (
    <ClassTile key={slot.id} slot={slot} from={row.from} lit={light === slot.classSectionId} dim={light !== null && light !== slot.classSectionId} onLight={setLight} onRemove={onRemove} />
  ));
  const placeButton = (row, dayOfWeek, filled) => onPlace && row.code && (
    <button type="button" onClick={() => onPlace({ dayOfWeek, from: row.from })} aria-label={`Place a class on ${DAYS[dayOfWeek - 1]} in ${row.code}`}
      className={cn('flex w-full items-center justify-center rounded-lg text-ink-500 opacity-0 transition hover:bg-ink-50 hover:text-ink-900 hover:opacity-100 focus-visible:opacity-100 focus-visible:shadow-focus focus-visible:outline-none', filled ? 'h-6' : 'h-full min-h-10')}>
      <Plus className="size-4" aria-hidden="true" />
    </button>
  );
  const when = (row) => <>{row.code && <span className="block text-[13px] font-semibold text-ink-900">{row.code}</span>}<span className="block text-[11.5px] tabular-nums leading-4 text-ink-600">{row.from}<br />{row.to}</span></>;

  return (
    <>
      <table className="hidden w-full table-fixed border-separate border-spacing-0 md:table">
        <caption className="sr-only">Weekly timetable</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky top-[var(--app-chrome-h,56px)] z-10 w-[68px] border-b border-ink-200 bg-white"><span className="sr-only">Period</span></th>
            {DAYS.map((name) => <th key={name} scope="col" className="sticky top-[var(--app-chrome-h,56px)] z-10 border-b border-l border-ink-200 bg-white px-3 py-2.5 text-left text-[13px] font-semibold text-ink-900">{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="[&:last-child>*]:border-b-0">
              <th scope="row" className="border-b border-ink-200 bg-white px-3 py-2.5 text-left align-top font-normal">{when(row)}</th>
              {DAYS.map((name, index) => {
                const list = tiles(row, index + 1);
                return <td key={name} className="h-px border-b border-l border-ink-200 bg-white p-1.5 align-top"><div className="flex h-full flex-col gap-1.5">{list}{placeButton(row, index + 1, list.length > 0)}</div></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="p-4 md:hidden">
        <SegmentedControl label="Day" value={day} onChange={setDay} className="flex w-full [&>button]:flex-1 [&>button]:justify-center [&>button]:px-1" items={DAYS.map((name, index) => ({ value: String(index + 1), label: name.slice(0, 3) }))} />
        <div className="mt-4 space-y-3">
          {rows.some((row) => row.slots.some((slot) => String(slot.dayOfWeek) === day))
            ? rows.map((row) => { const list = tiles(row, Number(day)); return list.length > 0 && <div key={row.key} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3"><div>{when(row)}</div><div className="space-y-1.5">{list}</div></div>; })
            : <p className="py-8 text-center text-sm text-ink-600">No classes on {DAYS[Number(day) - 1]}.</p>}
        </div>
      </div>
    </>
  );
}
