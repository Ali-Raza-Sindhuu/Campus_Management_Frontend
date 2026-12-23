import { minutesOf } from './kit';

const pad = (value) => String(value).padStart(2, '0');
/** Weekly timetable as an .ics file: times are written in UTC (Pakistan has no daylight saving). */
export function calendarText(slots, term) {
  const start = new Date(`${String(term.startsOn).slice(0, 10)}T00:00:00Z`);
  const until = `${String(term.endsOn).slice(0, 10).replaceAll('-', '')}T185900Z`;
  const stamp = (date, minutes) => { const at = new Date(date.getTime() + (minutes - 300) * 60_000); return `${at.getUTCFullYear()}${pad(at.getUTCMonth() + 1)}${pad(at.getUTCDate())}T${pad(at.getUTCHours())}${pad(at.getUTCMinutes())}00Z`; };
  const clean = (value) => String(value ?? '').replace(/([,;\\])/g, '\\$1').replace(/\r?\n/g, ' ');
  const events = slots.map((slot) => {
    const first = new Date(start); const shift = (Number(slot.dayOfWeek) - (((start.getUTCDay() + 6) % 7) + 1) + 7) % 7; first.setUTCDate(first.getUTCDate() + shift);
    return ['BEGIN:VEVENT', `UID:${slot.id ?? `${slot.classSectionId}-${slot.dayOfWeek}-${slot.startTime}`}@northbridge`, `DTSTAMP:${stamp(first, 0)}`, `DTSTART:${stamp(first, minutesOf(slot.startTime))}`, `DTEND:${stamp(first, minutesOf(slot.endTime))}`,
      `RRULE:FREQ=WEEKLY;UNTIL=${until}`, `SUMMARY:${clean(`${slot.courseCode} ${slot.courseTitle}`)}`, `LOCATION:${clean(slot.roomCode ? `Room ${slot.roomCode}` : 'Room to be announced')}`, 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Northbridge University//Timetable//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
export function downloadCalendar(slots, term, name) {
  const url = URL.createObjectURL(new Blob([calendarText(slots, term)], { type: 'text/calendar' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}
