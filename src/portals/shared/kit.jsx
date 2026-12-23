import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { initials } from '@/portals/admin/components/Brand';
import { cn } from '@/shared/lib/cn';

/** Visual pieces shared by the student and teacher portals — docs/14. */

const PK_OFFSET = 5 * 3_600_000;
/** Pakistan calendar date and minutes since midnight, whatever the time zone of the device. */
export const nowInPakistan = () => { const at = new Date(Date.now() + PK_OFFSET).toISOString(); return { date: at.slice(0, 10), minutes: Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16)), weekday: ((new Date(at).getUTCDay() + 6) % 7) + 1 }; };
export const minutesOf = (value) => { const [h, m] = String(value ?? '0:0').split(':'); return Number(h) * 60 + Number(m); };
/** "08:30" → "8:30 AM" */
export const clock = (value) => { if (!value) return '—'; const total = minutesOf(value); const h = Math.floor(total / 60); return `${h % 12 || 12}:${String(total % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const shortDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const dayLong = (date) => longDay.format(new Date(`${String(date).slice(0, 10)}T00:00:00Z`));
export const dayShort = (date) => shortDay.format(new Date(`${String(date).slice(0, 10)}T00:00:00Z`));
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** One steady shade per course, from the "one red" palette (docs/10 §2.2). */
const SHADES = [
  'bg-brand-50 text-brand-800 border-brand-600', 'bg-ink-100 text-ink-900 border-ink-700', 'bg-gold-100 text-gold-700 border-gold-500',
  'bg-info-50 text-ink-800 border-ink-400', 'bg-brand-100 text-brand-900 border-brand-400', 'bg-success-50 text-success-700 border-success-700', 'bg-warning-50 text-warning-700 border-warning-700',
];
export function useCourseShades(slots) {
  return useMemo(() => { const map = new Map(); for (const slot of slots ?? []) if (!map.has(slot.courseCode)) map.set(slot.courseCode, SHADES[map.size % SHADES.length]); return map; }, [slots]);
}

export function PersonPhoto({ name, src, size = 36, className }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  if (src && !failed) return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} style={style} className={cn('shrink-0 rounded-full object-cover', className)} />;
  return <span aria-hidden="true" style={style} className={cn('flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700', className)}>{initials(name)}</span>;
}

/** Progress ring with the value in the middle. */
export function Ring({ value, max = 100, size = 84, stroke = 8, tone = 'brand', children, label }) {
  const radius = (size - stroke) / 2; const length = 2 * Math.PI * radius;
  const share = max ? Math.min(1, Math.max(0, Number(value ?? 0) / max)) : 0;
  const color = { brand: 'var(--color-brand-600)', success: 'var(--color-success-700)', warning: 'var(--color-warning-700)', danger: 'var(--color-danger-700)' }[tone];
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-ink-100)" strokeWidth={stroke} />
        {share > 0 && <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${length * share} ${length}`} style={{ transition: 'stroke-dasharray 500ms var(--ease-out-soft)' }} />}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight" aria-hidden="true">{children}</span>
    </span>
  );
}
export const attendanceTone = (percent, min = 75) => (percent === null || percent === undefined ? 'brand' : percent < min ? 'danger' : percent < min + 5 ? 'warning' : 'success');

function useNow() {
  const [now, setNow] = useState(nowInPakistan);
  useEffect(() => { const timer = setInterval(() => setNow(nowInPakistan()), 30_000); return () => clearInterval(timer); }, []);
  return now;
}
const stateOf = (slot, minutes) => (minutes >= minutesOf(slot.endTime) ? 'past' : minutes >= minutesOf(slot.startTime) ? 'now' : 'next');

/**
 * The day as a line of hours: classes sit where they fall and a marker moves with the clock.
 * `slots`: [{ courseCode, courseTitle, startTime, endTime, roomCode, to }] · `renderAside` adds an action per class.
 */
export function DayLine({ slots, empty, renderAside }) {
  const now = useNow();
  if (!slots.length) return <p className="text-[14px] text-ink-500">{empty}</p>;
  const from = Math.min(8 * 60, ...slots.map((slot) => Math.floor(minutesOf(slot.startTime) / 60) * 60));
  const to = Math.max(17 * 60, ...slots.map((slot) => Math.ceil(minutesOf(slot.endTime) / 60) * 60));
  const at = (minutes) => `${((minutes - from) / (to - from)) * 100}%`;
  const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, index) => from + index * 60);
  const inside = now.minutes >= from && now.minutes <= to;
  return (
    <div>
      <div className="relative hidden h-14 sm:block" aria-hidden="true">
        <div className="absolute inset-x-0 top-6 h-2 rounded-full bg-ink-100" />
        {inside && <div className="absolute left-0 top-6 h-2 rounded-full bg-ink-200" style={{ width: at(now.minutes) }} />}
        {slots.map((slot) => <div key={slot.startTime + slot.courseCode} title={`${slot.courseCode} ${clock(slot.startTime)}`} className={cn('absolute top-6 h-2 rounded-full', stateOf(slot, now.minutes) === 'past' ? 'bg-brand-300' : 'bg-brand-600')} style={{ left: at(minutesOf(slot.startTime)), width: `calc(${at(minutesOf(slot.endTime))} - ${at(minutesOf(slot.startTime))})` }} />)}
        {[...new Set(slots.map((slot) => slot.startTime))].map((time) => <span key={time} className="absolute top-0 whitespace-nowrap font-mono text-[11.5px] font-semibold text-ink-700" style={{ left: at(minutesOf(time)) }}>{slots.filter((slot) => slot.startTime === time).map((slot) => slot.courseCode).join(', ')}</span>)}
        {inside && <div className="absolute top-[18px] h-5 w-0.5 -translate-x-1/2 rounded bg-ink-900" style={{ left: at(now.minutes) }} />}
        {hours.map((minute, index) => <span key={minute} className={cn('absolute top-10 text-[11px] tabular-nums text-ink-500', index === 0 ? '' : index === hours.length - 1 ? '-translate-x-full' : '-translate-x-1/2')} style={{ left: at(minute) }}>{(minute / 60) % 12 || 12}{index === 0 || minute === 720 ? (minute < 720 ? ' AM' : ' PM') : ''}</span>)}
      </div>
      <ul className="mt-2 divide-y divide-ink-100 sm:mt-4">
        {slots.map((slot) => {
          const state = stateOf(slot, now.minutes);
          const body = <><span className="block font-medium text-ink-900 sm:truncate">{slot.courseTitle}</span><span className="block text-[12.5px] text-ink-500"><span className="font-mono">{slot.courseCode}</span> · Room {slot.roomCode ?? 'to be announced'}{slot.hint ? ` · ${slot.hint}` : ''}</span></>;
          return (
            <li key={`${slot.startTime}${slot.courseCode}`} className={cn('flex items-center gap-4 py-3', state === 'past' && 'opacity-70')}>
              <span className="w-[72px] shrink-0 text-[13px] tabular-nums leading-tight text-ink-700">{clock(slot.startTime)}<span className="block text-[12px] text-ink-500">{clock(slot.endTime)}</span></span>
              <span className="min-w-0 flex-1">{slot.to ? <Link to={slot.to} className="block hover:[&>span:first-child]:text-brand-700">{body}</Link> : body}</span>
              {state === 'now' && <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-[12px] font-semibold text-white">Now</span>}
              {renderAside?.(slot, state)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Classes at the same time share the width of the day: each gets its lane and the number of lanes in its group. */
function lanes(slots) {
  const out = []; let group = []; let end = -1;
  const close = () => { const ends = []; for (const item of group) { let lane = ends.findIndex((at) => at <= item.from); if (lane < 0) lane = ends.length; ends[lane] = item.to; item.lane = lane; } for (const item of group) out.push({ ...item, of: ends.length }); group = []; };
  for (const item of slots.map((slot) => ({ slot, from: minutesOf(slot.startTime), to: minutesOf(slot.endTime) })).sort((a, b) => a.from - b.from)) { if (item.from >= end) close(); group.push(item); end = Math.max(group.length === 1 ? item.to : end, item.to); }
  close();
  return out;
}

/** Week grid (desktop) and day list with day tabs (phone). `onPick(slot)` opens the class. */
export function WeekTimetable({ slots, onPick }) {
  const now = useNow();
  const shades = useCourseShades(slots);
  const last = Math.max(5, ...slots.map((slot) => Number(slot.dayOfWeek)));
  const days = DAYS.slice(0, last);
  const [day, setDay] = useState(Math.min(now.weekday, last));
  const from = Math.min(8 * 60, ...slots.map((slot) => Math.floor(minutesOf(slot.startTime) / 60) * 60));
  const to = Math.max(15 * 60, ...slots.map((slot) => Math.ceil(minutesOf(slot.endTime) / 60) * 60));
  const PX = 1.15; const height = (to - from) * PX;
  const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, index) => from + index * 60);
  const mine = (index) => slots.filter((slot) => Number(slot.dayOfWeek) === index);
  const Block = ({ slot, compact }) => (
    <button type="button" onClick={() => onPick?.(slot)} className={cn('w-full overflow-hidden rounded-md border-l-[3px] px-2 py-1.5 text-left text-[12px] leading-tight transition hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none', shades.get(slot.courseCode), compact ? 'h-full' : 'px-3 py-2.5 text-[13.5px]')}>
      <span className="block font-mono font-semibold">{slot.courseCode}{slot.batchCode ? <span className="font-normal"> · {slot.batchCode}</span> : ''}</span>
      {!compact && <span className="block">{slot.courseTitle}</span>}
      <span className="block truncate opacity-80">{compact ? slot.roomCode ?? 'TBA' : `${clock(slot.startTime)} – ${clock(slot.endTime)} · Room ${slot.roomCode ?? 'to be announced'}`}</span>
    </button>
  );
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-ink-200 md:block">
        <div className="grid border-b border-ink-100" style={{ gridTemplateColumns: `64px repeat(${days.length}, 1fr)` }}>
          <span />{days.map((name, index) => <span key={name} className={cn('px-3 py-3 text-[13px] font-semibold', index + 1 === now.weekday ? 'text-brand-700' : 'text-ink-700')}>{name}{index + 1 === now.weekday && <span className="ml-1.5 font-normal text-ink-500">today</span>}</span>)}
        </div>
        <div className="relative grid" style={{ gridTemplateColumns: `64px repeat(${days.length}, 1fr)`, height: height + 24 }}>
          <div className="relative">{hours.map((minute) => <span key={minute} className="absolute right-3 -translate-y-1/2 text-[11.5px] tabular-nums text-ink-500" style={{ top: (minute - from) * PX + 12 }}>{(minute / 60) % 12 || 12} {minute < 720 ? 'AM' : 'PM'}</span>)}</div>
          {days.map((name, index) => (
            <div key={name} className={cn('relative border-l border-ink-100', index + 1 === now.weekday && 'bg-brand-50/40')}>
              {hours.map((minute) => <span key={minute} className="absolute inset-x-0 border-t border-ink-100" style={{ top: (minute - from) * PX + 12 }} />)}
              {lanes(mine(index + 1)).map(({ slot, lane, of }) => <div key={slot.startTime + slot.courseCode + slot.classSectionId} className="absolute px-1" style={{ left: `${(100 * lane) / of}%`, width: `${100 / of}%`, top: (minutesOf(slot.startTime) - from) * PX + 12, height: (minutesOf(slot.endTime) - minutesOf(slot.startTime)) * PX - 2 }}><Block slot={slot} compact /></div>)}
              {index + 1 === now.weekday && now.minutes >= from && now.minutes <= to && <span className="absolute inset-x-0 z-10 h-0.5 bg-brand-600" style={{ top: (now.minutes - from) * PX + 12 }} aria-hidden="true" />}
            </div>
          ))}
        </div>
      </div>
      <div className="md:hidden">
        <div role="tablist" aria-label="Day" className="grid gap-1 rounded-xl bg-ink-100 p-1" style={{ gridTemplateColumns: `repeat(${days.length}, 1fr)` }}>
          {days.map((name, index) => <button key={name} type="button" role="tab" aria-selected={day === index + 1} onClick={() => setDay(index + 1)} className={cn('h-10 rounded-lg text-[13px] font-medium', day === index + 1 ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-500')}>{name.slice(0, 3)}</button>)}
        </div>
        <div className="mt-3 space-y-2">{mine(day).length ? mine(day).map((slot) => <Block key={slot.startTime + slot.courseCode} slot={slot} />) : <p className="py-8 text-center text-ink-500">No classes on {DAYS[day - 1]}.</p>}</div>
      </div>
    </>
  );
}

/** One small mark per class held, oldest first: the shape of a term's attendance. */
const DOT = { present: 'bg-success-700', late: 'bg-gold-500', absent: 'bg-danger-700', leave: 'bg-ink-300' };
export function AttendanceDots({ marks }) {
  return <span className="flex flex-wrap gap-[3px]" role="img" aria-label={`${marks.filter((mark) => mark.status === 'absent').length} absences in ${marks.length} classes`}>{marks.map((mark, index) => <span key={index} title={`${dayShort(mark.date)}: ${mark.status}`} className={cn('h-4 w-2 rounded-sm', DOT[mark.status] ?? 'bg-ink-100')} />)}</span>;
}
export const AttendanceKey = () => <p className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-500">{[['present', 'Present'], ['late', 'Late'], ['absent', 'Absent'], ['leave', 'Leave']].map(([key, text]) => <span key={key} className="inline-flex items-center gap-1.5"><span className={cn('h-3 w-2 rounded-sm', DOT[key])} />{text}</span>)}</p>;

/** Quiet definition row used on profile and detail panels. */
export const Fact = ({ label, children }) => <div className="flex justify-between gap-4 py-2.5 text-[13.5px]"><dt className="text-ink-500">{label}</dt><dd className="text-right font-medium text-ink-900">{children ?? '—'}</dd></div>;
