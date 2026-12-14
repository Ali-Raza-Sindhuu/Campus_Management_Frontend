const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
const timeFormatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
const moneyFormatter = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat('en-US');

const toDate = (value) => (value instanceof Date ? value : new Date(typeof value === 'string' && value.length === 10 ? `${value}T00:00:00+05:00` : value));

/** 13 Dec 2026 */
export const formatDate = (value) => (value ? dateFormatter.format(toDate(value)) : '—');
/** 9:30 AM */
export const formatTime = (value) => (value ? timeFormatter.format(toDate(value)) : '');
/** PKR 125,000 */
export const formatMoney = (value) => (value === null || value === undefined ? '—' : `PKR ${moneyFormatter.format(value)}`);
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
export const humanize = (value) => (value ? value.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase()) : '');
