import { useState } from 'react';
import { toast } from 'sonner';
import { errorsOf } from '@/features/website/api';
import { clock, nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, Dialog, Field, Input, Select } from '@/shared/ui';
import { formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { billService, useServiceMutation } from './api';

export const sharingWord = (n) => ({ 1: 'Single', 2: 'Double', 3: 'Triple' }[n] ?? `${n} beds`);
export const APPLICATION = { submitted: ['Waiting', 'warning'], accepted: ['Accepted', 'success'], refused: ['Refused', 'danger'], withdrawn: ['Withdrawn', 'neutral'] };
export const SEAT = { requested: ['Waiting', 'warning'], active: ['Has a seat', 'success'], refused: ['Refused', 'danger'], ended: ['Ended', 'neutral'], cancelled: ['Cancelled', 'neutral'] };
export const Word = ({ map, value }) => { const [label, intent] = map[value] ?? [value, 'neutral']; return <Badge intent={intent} dot>{label}</Badge>; };
export const fail = (error) => { if (!error.errors?.length) toast.error(error.message); };
export const BillState = ({ bill }) => (bill ? <span className="text-[13px]"><span className="block font-mono">{bill.invoiceNo}</span><span className={bill.balance > 0 ? 'text-warning-700' : 'text-success-700'}>{bill.balance > 0 ? `${formatMoney(bill.balance)} to pay` : 'Paid'}</span></span> : <span className="text-[13px] text-ink-500">Not billed</span>);

/** How full: a bar with words, never colour alone. */
export function Fill({ taken, total, closed = 0, className }) {
  const share = total ? Math.min(100, (taken / total) * 100) : 0;
  return <span className={cn('block', className)}><span className="block h-2 overflow-hidden rounded-full bg-ink-100"><span className={cn('block h-full rounded-full', share >= 100 ? 'bg-danger-700' : 'bg-brand-600')} style={{ width: `${share}%` }} /></span><span className="mt-1.5 flex justify-between text-[13px] text-ink-600"><span><b className="text-ink-900">{Math.max(0, total - taken - closed)}</b> free</span><span className="tabular-nums">{taken} of {total}</span></span></span>;
}

/** The stops of a route as a line; `compact` shows first and last only. */
export function StopLine({ stops, chosen, onChoose }) {
  return <ol className="relative">{stops.map((stop, index) => { const on = String(chosen) === String(stop.id); const body = <><span className="w-[76px] shrink-0 text-right text-[13px] tabular-nums text-ink-600">{clock(stop.pickupTime)}</span><span className="relative flex w-4 shrink-0 justify-center self-stretch" aria-hidden="true">{index > 0 && <span className="absolute bottom-1/2 top-0 w-0.5 bg-ink-200" />}{index < stops.length - 1 && <span className="absolute bottom-0 top-1/2 w-0.5 bg-ink-200" />}<span className={cn('relative my-auto size-3 rounded-full border-2', on ? 'border-brand-600 bg-brand-600' : 'border-ink-400 bg-white')} /></span><span className={cn('min-w-0 flex-1 py-2 text-left text-[14px]', on ? 'font-semibold text-brand-700' : 'text-ink-900')}>{stop.name}</span>{stop.riders !== undefined && <span className="text-[12.5px] tabular-nums text-ink-500">{stop.riders ? `${stop.riders} on` : ''}</span>}</>; return <li key={stop.id}>{onChoose ? <button type="button" aria-pressed={on} onClick={() => onChoose(stop.id)} className="flex w-full items-center gap-3 rounded-lg pr-2 hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none">{body}</button> : <div className="flex items-center gap-3">{body}</div>}</li>; })}</ol>;
}

/** Bill everyone of a service for one term; people already billed are left out by the server. */
export function BillDialog({ service, term, people, onClose }) {
  const start = new Date(Date.parse(`${nowInPakistan().date}T00:00:00Z`) + 15 * 86_400_000).toISOString().slice(0, 10); const [dueDate, setDueDate] = useState(start); const bill = useServiceMutation(billService); const errors = errorsOf(bill.error);
  const open = people.filter((row) => !row.bill); const total = open.reduce((sum, row) => sum + Number(row.amount ?? row.fare ?? 0), 0);
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()} title={`Bill ${term.name}`} description="Each student gets an invoice and a bank voucher." className="max-w-md">
      <form noValidate className="space-y-4" onSubmit={(event) => { event.preventDefault(); bill.mutate({ service, termId: term.id, dueDate }, { onSuccess: ({ data }) => { toast.success(`${data.count} bills issued, ${formatMoney(data.total)}`); onClose(); }, onError: fail }); }}>
        <dl className="grid grid-cols-2 gap-4 rounded-xl bg-ink-50 p-4"><div><dt className="text-[13px] text-ink-600">Students to bill</dt><dd className="text-2xl font-semibold tabular-nums text-ink-900">{open.length}</dd></div><div><dt className="text-[13px] text-ink-600">Total</dt><dd className="text-2xl font-semibold tabular-nums text-ink-900">{formatMoney(total)}</dd></div></dl>
        {people.length > open.length && <p className="text-[13.5px] text-ink-600">{people.length - open.length} are already billed and are left out.</p>}
        <Field label="Pay by" required error={errors.dueDate}>{(field) => <Input {...field} type="date" value={dueDate} min={nowInPakistan().date} onChange={(event) => setDueDate(event.target.value)} />}</Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!open.length} loading={bill.isPending}>Issue bills</Button></div>
      </form>
    </Dialog>
  );
}
export const TermSelect = ({ terms = [], value, onChange, label = 'Term' }) => <Select aria-label={label} className="w-auto" value={value ?? ''} onChange={(event) => onChange(event.target.value)}>{terms.map((term) => <option key={term.id} value={term.id}>{term.name}</option>)}</Select>;
