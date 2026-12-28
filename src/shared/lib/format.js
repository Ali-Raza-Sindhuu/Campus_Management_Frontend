const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
const timeFormatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
const moneyFormatter = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat('en-US');

const toDate = (value) => (value instanceof Date ? value : new Date(typeof value === 'string' && value.length === 10 ? `${value}T00:00:00+05:00` : value));

/** 13 Dec 2026 */
export const formatDate = (value) => (value ? dateFormatter.format(toDate(value)) : '—');
/** 9:30 AM */
export const formatTime = (value) => (value ? timeFormatter.format(toDate(value)) : '');
/** 13 Dec 2026, 9:30 AM */
export const formatDateTime = (value) => (value ? `${formatDate(value)}, ${formatTime(value)}` : '—');
/** PKR 125,000 */
export const formatMoney = (value) => (value === null || value === undefined ? '—' : `PKR ${moneyFormatter.format(value)}`);
/** "1 invoice", "3 invoices" — never "invoice(s)". */
export const plural = (count, one, many = `${one}s`) => `${formatNumber(Number(count) || 0)} ${Number(count) === 1 ? one : many}`;
export const formatNumber = (value) => (value === null || value === undefined ? '—' : numberFormatter.format(value));

/** { day: '19', month: 'DEC', weekday: 'Sat' } for event date blocks. */
export function dateParts(value) {
  const date = toDate(value);
  const parts = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', weekday: 'short', timeZone: 'Asia/Karachi' }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return { day: get('day'), month: get('month').toUpperCase(), weekday: get('weekday') };
}

export function daysUntil(value) {
  return Math.ceil((toDate(value).getTime() - Date.now()) / 86_400_000);
}

/** pending_verification → Pending verification */
/** "open" → "opened", "close" → "closed": for messages after an action. */
export const pastTense = (verb) => (verb.endsWith('e') ? `${verb}d` : verb === 'cancel' ? 'cancelled' : `${verb}ed`);
/** "Department of Computer Science" → "Computer Science": the column header already says what it is. */
export const shortDepartment = (name) => name?.replace(/^Department of /, '') ?? '—';
export const humanize = (value) => (value ? value.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase()) : '');

/**
 * Human label for an active list filter chip: `filter[termId]`, '2' → "Term: SP27".
 * `displays` maps a filter key to the value's readable form when the page knows it.
 */
export const filterChipLabel = (key, value, displays = {}) => {
  const name = key
    .replace(/^filter\[/, '')
    .replace(/\]$/, '')
    .replace(/Id$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^\w/, (letter) => letter.toUpperCase());
  return `${name}: ${displays[key] ?? value}`;
};

/** A day as YYYY-MM-DD, counted from today in Pakistan. */
export const dayFromToday = (days = 0) => new Date(Date.now() + 5 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);
/** The same day some months later; 31 January + 1 month is the last day of February. */
export function addMonths(iso, months) {
  const [year, month, day] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, last))).toISOString().slice(0, 10);
}
