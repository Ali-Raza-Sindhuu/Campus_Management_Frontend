import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Clock, MapPin, Minus } from 'lucide-react';
import { Select } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { DAYS, clock, slotState, useNow } from './kit';

/** Pieces of the two home pages — docs/14 S-01 and T-01, docs/10 §7.1a. */

export const MoreLink = ({ to, children }) => <Link to={to} className="shrink-0 rounded text-[13px] font-medium text-brand-700 hover:underline focus-visible:shadow-focus focus-visible:outline-none">{children}</Link>;

/** The difference from an earlier value, or null when there is nothing to compare with. */
export function changeFrom(now, before, { digits = 0, unit = '' } = {}) {
  if (now === null || now === undefined || before === null || before === undefined) return null;
  const difference = Number((Number(now) - Number(before)).toFixed(digits));
  return { way: Math.sign(difference), text: difference === 0 ? 'No change' : `${difference > 0 ? '+' : '−'}${Math.abs(difference).toFixed(digits)}${unit}` };
}

const CHIP = { 1: ['bg-ink-100 text-success-700', ArrowUp], '-1': ['bg-ink-100 text-danger-700', ArrowDown], 0: ['bg-ink-100 text-ink-600', Minus] };

/** Table inside a card: the outer columns line up with the card title. */
export const CardTable = ({ children }) => <div className="overflow-x-auto [&_:is(td,th):first-child]:pl-5 [&_:is(td,th):last-child]:pr-5"><table>{children}</table></div>;

/** One big number with its total, and how it moved. The whole card opens the page behind it. */
export function FigureCard({ icon: Icon, label, to, value, total, badge, change, note }) {
  const [tone, Way] = CHIP[change?.way ?? 0];
  return (
    <Link to={to} className="stat-card group flex flex-col px-5 py-4 focus-visible:shadow-focus focus-visible:outline-none">
      <span className="flex items-center gap-2 text-[13.5px] text-ink-500">{label}{badge}<Icon className="stat-icon ml-auto size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /></span>
      <span className="mt-1 flex items-baseline gap-1 font-display tabular-nums"><span className="text-[32px] font-semibold leading-10 tracking-tight text-ink-900">{value}</span>{total && <span className="text-[17px] text-ink-500">/{total}</span>}</span>
      <span className="mt-0.5 flex min-h-6 items-center gap-2.5 text-[13px] text-ink-500">{change && <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[12.5px] font-medium tabular-nums', tone)}><Way className="size-3.5" aria-hidden="true" />{change.text}</span>}{note}</span>
    </Link>
  );
}

/**
 * The classes of one day, today first; another day of the week can be picked.
 * `slots`: [{ dayOfWeek, startTime, endTime, courseTitle, roomCode, detail, to }] · `todayNote` replaces today's list when no classes are held ·
 * `renderAction(slot, state)` adds a button to today's classes.
 */
export function DaySchedule({ slots, todayNote, renderAction }) {
  const now = useNow();
  const [picked, setPicked] = useState(null);
  // On a day without classes the list opens on the next day that has some, unless a note says why today is empty.
  const teaches = (weekday) => slots.some((slot) => Number(slot.dayOfWeek) === weekday);
  const next = todayNote || teaches(now.weekday) ? now.weekday : Array.from({ length: 6 }, (_, ahead) => ((now.weekday + ahead) % 7) + 1).find(teaches) ?? now.weekday;
  const day = picked ?? next;
  const last = Math.max(5, now.weekday, ...slots.map((slot) => Number(slot.dayOfWeek)));
  const isToday = day === now.weekday;
  const list = isToday && todayNote ? [] : slots.filter((slot) => Number(slot.dayOfWeek) === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  return (
    <>
      <Select aria-label="Day" searchable={false} className="mb-4 h-10" value={String(day)} onChange={(event) => setPicked(Number(event.target.value))}>
        {DAYS.slice(0, last).map((name, index) => <option key={name} value={String(index + 1)}>{index + 1 === now.weekday ? `Today, ${name}` : name}</option>)}
      </Select>
      {list.length ? (
        <ul className="space-y-3">
          {list.map((slot) => {
            const state = isToday ? slotState(slot, now.minutes) : 'next';
            return (
              <li key={`${slot.startTime}${slot.courseCode}`} className={cn('rounded-xl p-4 ring-1', state === 'now' ? 'ring-2 ring-brand-600' : 'ring-ink-200')}>
                <div className="flex items-start gap-3">
                  <Link to={slot.to} className={cn('min-w-0 flex-1 text-[14.5px] font-semibold leading-snug hover:text-brand-700', state === 'past' ? 'text-ink-600' : 'text-ink-900')}>{slot.courseTitle}</Link>
                  {state === 'now' && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[12px] font-semibold text-night-0">Now</span>}
                  {state === 'past' && <span className="text-[12.5px] text-ink-500">Finished</span>}
                </div>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-600"><span className="inline-flex items-center gap-1.5"><Clock className="size-3.5 text-ink-400" aria-hidden="true" />{clock(slot.startTime)} to {clock(slot.endTime)}</span><span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-ink-400" aria-hidden="true" />{slot.roomCode ?? 'Room not set'}</span></p>
                {slot.detail && <p className="mt-1 text-[13px] text-ink-500">{slot.detail}</p>}
                {isToday && renderAction && <div className="mt-3">{renderAction(slot, state)}</div>}
              </li>
            );
          })}
        </ul>
      ) : <p className="py-4 text-center text-[13.5px] text-ink-500">{isToday ? todayNote ?? 'No classes today.' : `No classes on ${DAYS[day - 1]}.`}</p>}
    </>
  );
}
