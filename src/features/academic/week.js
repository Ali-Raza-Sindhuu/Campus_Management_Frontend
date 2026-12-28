/** The teaching week of the admin timetable (A-226). */
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const hhmm = (time) => String(time).slice(0, 5);

/**
 * One row per bell-schedule period, with the classes that start in it. A class outside every period gets a row of its
 * own time, so nothing that is stored is ever hidden.
 */
export function rowsOf(periods, slots) {
  const rows = periods.map((period) => ({ key: period.code, code: period.code, from: hhmm(period.startTime), to: hhmm(period.endTime), slots: [] }));
  for (const slot of slots) {
    const start = hhmm(slot.startTime);
    let row = rows.find((item) => item.from <= start && start < item.to);
    if (!row) { row = { key: start, from: start, to: hhmm(slot.endTime), slots: [] }; rows.push(row); }
    row.slots.push(slot);
  }
  return rows.sort((a, b) => a.from.localeCompare(b.from));
}

/** The names a view can be narrowed to, from the classes on the board: `{ value, label }`, in order. */
export function choicesOf(by, slots, departments = []) {
  if (by === 'department') return departments.map((item) => ({ value: item.code, label: item.label }));
  const pick = {
    batch: (slot) => slot.batchSectionId && [slot.batchSectionId, `${slot.batchCode} ${slot.batchSectionCode}`],
    room: (slot) => [slot.roomId, slot.roomCode],
    teacher: (slot) => slot.instructorEmployeeId && [slot.instructorEmployeeId, slot.instructorName],
  }[by];
  const names = new Map(slots.map(pick).filter(Boolean).map(([value, label]) => [String(value), label]));
  return [...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
}

const keyOf = { department: 'departmentCode', batch: 'batchSectionId', room: 'roomId', teacher: 'instructorEmployeeId' };
export const inView = (by, of, slot) => !of || String(slot[keyOf[by]]) === String(of);
