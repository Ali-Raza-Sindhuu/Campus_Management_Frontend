import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { FileText, Printer } from 'lucide-react';
import { cancelLetter, requestLetter, useLetterMutation, useMyLetters } from '@/features/letters/api';
import { errorsOf } from '@/features/website/api';
import { Button, Dialog, EmptyState, Field, Input, PageHeader, QueryState, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';

/** S-10 Letters — docs/14, rules docs/13 ST21–ST25: choose a letter, pay its fee, print it. */
export default function StudentLettersPage() {
  useDocumentTitle('Letters');
  const query = useMyLetters(); const [chosen, setChosen] = useState(null);
  return (
    <div>
      <PageHeader title="Letters" />
      <QueryState query={query}>{({ types, letters }) => (
        <>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{types.map((type) => { const open = letters.some((row) => row.status === 'requested' && Number(row.letterTypeId) === Number(type.id)); return (
            <li key={type.id}><button type="button" disabled={Boolean(type.refusal) || open} title={type.refusal ?? undefined} onClick={() => setChosen(type)} className="group flex h-full w-full flex-col rounded-2xl border border-ink-200 bg-white p-4 text-left shadow-xs transition enabled:hover:-translate-y-1 enabled:hover:border-brand-600 enabled:hover:shadow-md focus-visible:shadow-focus focus-visible:outline-none motion-reduce:transform-none">
              <Sheet className={cn((type.refusal || open) && 'opacity-40')} />
              <span className="mt-4 text-[14.5px] font-semibold leading-snug text-ink-900">{type.name}</span>
              <span className="mt-1 text-[13px] text-ink-600">{open ? 'Asked, waiting' : type.refusal ?? (type.feeAmount ? formatMoney(type.feeAmount) : 'Free')}</span>
            </button></li>); })}</ul>
          <section className="mt-8 rounded-2xl border border-ink-200 bg-white shadow-xs">
            <h2 className="border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">My letters</h2>
            {letters.length ? <ul className="divide-y divide-ink-100">{letters.map((row) => <Row key={row.publicId} row={row} />)}</ul> : <EmptyState icon={FileText} title="No letters yet" description="Choose a letter above." />}
          </section>
        </>
      )}</QueryState>
      {chosen && <Ask type={chosen} onClose={() => setChosen(null)} />}
    </div>
  );
}

/** A small drawn sheet of paper: lines, a seal and a folded corner. */
function Sheet({ className }) {
  return (
    <svg viewBox="0 0 64 80" className={cn('h-20 w-16', className)} aria-hidden="true">
      <path d="M2 2h44l16 16v60H2z" className="fill-ink-50 stroke-ink-300" strokeWidth="1.5" strokeLinejoin="round" /><path d="M46 2v16h16" className="fill-white stroke-ink-300" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M11 14h22M11 28h42M11 36h42M11 44h42M11 52h24" className="stroke-ink-300" strokeWidth="2" strokeLinecap="round" fill="none" /><circle cx="47" cy="64" r="6.5" className="fill-brand-600 transition-transform duration-300 [transform-box:fill-box] origin-center group-enabled:group-hover:scale-125 motion-reduce:transform-none" />
    </svg>
  );
}

function Row({ row }) {
  const cancel = useLetterMutation(cancelLetter); const waiting = row.status === 'requested';
  const state = row.note ?? (row.status === 'issued' ? `Given ${formatDate(row.decidedAt)}` : waiting && row.fee && !row.fee.isPaid ? `Pay ${formatMoney(row.fee.amount)} first` : waiting ? 'The office is preparing it' : 'Taken back');
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
      <div className="min-w-0"><p className="text-[14.5px] font-medium text-ink-900">{row.typeName}</p><p className="text-[13.5px] text-ink-600">{row.purpose}</p><p className="mt-0.5 text-[13px] text-ink-500"><span className="font-mono">{row.letterNo}</span>, {state}</p></div>
      <span className="flex flex-wrap items-center gap-2"><StatusBadge status={row.status} />
        {waiting && row.fee && !row.fee.isPaid && row.voucherNo && <Button asChild size="sm"><Link to={`/print/voucher/${row.voucherNo}?as=student`} target="_blank">Fee voucher</Link></Button>}
        {waiting && !row.fee?.paid && <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(row.publicId, { onSuccess: () => toast.success('Request taken back'), onError: (error) => toast.error(error.message) })}>Take back</Button>}
        {row.status === 'issued' && <Button asChild size="sm"><Link to={`/print/letter/${row.publicId}?as=student`} target="_blank"><Printer className="size-4" />Print</Link></Button>}</span>
    </li>
  );
}

function Ask({ type, onClose }) {
  const send = useLetterMutation(requestLetter); const errors = errorsOf(send.error); const [form, setForm] = useState({ purpose: '', addressedTo: '' });
  const submit = (event) => { event.preventDefault(); send.mutate({ typeId: type.id, purpose: form.purpose, addressedTo: form.addressedTo || null }, { onSuccess: () => { toast.success(type.feeAmount ? 'Asked. Pay the voucher to get it.' : 'Asked'); onClose(); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); };
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()} title={type.name} className="max-w-md">
      <form noValidate onSubmit={submit} className="space-y-4">
        <Field label="Purpose" required error={errors.purpose}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} value={form.purpose} maxLength={240} placeholder="Bank account" onChange={(event) => setForm({ ...form, purpose: event.target.value })} />}</Field>
        <Field label="Addressed to" error={errors.addressedTo}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} value={form.addressedTo} maxLength={160} placeholder="To whom it may concern" onChange={(event) => setForm({ ...form, addressedTo: event.target.value })} />}</Field>
        <div className="flex items-center justify-between gap-3 pt-1"><span className="text-[14px] text-ink-700">{type.feeAmount ? `Fee ${formatMoney(type.feeAmount)}` : 'Free'}</span><Button type="submit" loading={send.isPending} disabled={form.purpose.trim().length < 3}>Ask for it</Button></div>
      </form>
    </Dialog>
  );
}
