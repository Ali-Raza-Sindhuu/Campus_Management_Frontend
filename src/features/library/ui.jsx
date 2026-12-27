import { Badge } from '@/shared/ui';
import { dayShort } from '@/portals/shared/kit';
import { cn } from '@/shared/lib/cn';

export const ITEM_TYPES = { book: 'Book', journal: 'Journal', thesis: 'Thesis', ebook: 'E-book', dvd: 'DVD' };
export const COPY_STATUS = { available: ['On the shelf', 'success'], on_loan: ['On loan', 'info'], reserved: ['Kept for a reader', 'warning'], damaged: ['Damaged', 'danger'], lost: ['Lost', 'danger'], withdrawn: ['Withdrawn', 'neutral'] };
export const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
const between = (from, to) => Math.round((new Date(`${to.slice(0, 10)}T00:00:00Z`) - new Date(`${from.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

/** "Due in 3 days", "Due today", "5 days late". `today` is the Pakistan date. */
export function dueWords(dueOn, today) {
  const left = between(today, dueOn);
  if (left < 0) return { text: `${days(-left)} late`, tone: 'late' };
  if (left === 0) return { text: 'Due today', tone: 'soon' };
  return { text: left === 1 ? 'Due tomorrow' : `Due in ${days(left)}`, tone: left <= 3 ? 'soon' : 'fine' };
}
export function Due({ dueOn, today }) {
  const { text, tone } = dueWords(dueOn, today);
  return <span className="whitespace-nowrap text-[13px]"><span className={cn('block font-semibold', { late: 'text-danger-700', soon: 'text-warning-700', fine: 'text-ink-900' }[tone])}>{text}</span><span className="text-ink-500">{dayShort(dueOn)}</span></span>;
}
export const CopyBadge = ({ status }) => { const [label, intent] = COPY_STATUS[status] ?? [status, 'neutral']; return <Badge intent={intent} dot>{label}</Badge>; };

/** A plain book spine: the call number, the way it is printed on the real label. */
/** Flat cloth colours; a book keeps its colour because it comes from the call number. */
const CLOTH = ['border-side-900 bg-side-active', 'border-side-active bg-side-900', 'border-ink-600 bg-ink-500', 'border-side-900 bg-gold-700', 'border-ink-500 bg-ink-400', 'border-side-active bg-side-line'];

export function Spine({ callNumber, className }) {
  const [number, letters] = String(callNumber ?? '').split(' ');
  return <span aria-hidden="true" className={cn('flex h-16 w-11 shrink-0 flex-col justify-end rounded-[3px] border-l-4 p-1', CLOTH[[...String(callNumber ?? '')].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % CLOTH.length], className)}><span className="rounded-[2px] bg-white px-0.5 py-1 text-center font-mono text-[8.5px] font-semibold leading-tight text-ink-900">{number || '—'}{letters && <span className="block">{letters}</span>}</span></span>;
}
