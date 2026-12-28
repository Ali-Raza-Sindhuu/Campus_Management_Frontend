import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRightLeft, CheckCheck, Hand, LifeBuoy, RotateCcw } from 'lucide-react';
import { answerTicket, changeTicket, useCommsMutation, useTicket, useTickets } from '@/features/comms/api';
import { Conversation, ReplyBox, TicketState } from '@/features/comms/TicketUi';
import { StudentCell } from '@/features/students/components/StudentUi';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Checkbox, EmptyState, PageHeader, QueryState, SearchInput, usePrompt } from '@/shared/ui';
import { FilterSelect } from '@/shared/ui/DataTable';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';

const TABS = [['open', 'Open'], ['answered', 'Answered'], ['closed', 'Closed'], ['all', 'All']];
/** A-913 Support tickets — docs/13 §13.2: the list left, the conversation right. */
export default function SupportTicketsPage() {
  useDocumentTitle('Support tickets'); const [params, setParams] = useSearchParams(); const [search, setSearch] = useState(''); const [own, setOwn] = useState(false);
  const open = params.get('open') ?? ''; const status = params.get('status') ?? (open ? 'all' : 'open'); const category = params.get('office') ?? '';
  const query = useTickets({ status: status === 'all' ? undefined : status, category: category || undefined, search: useDebouncedValue(search, 250) || undefined, own: own || undefined });
  const set = (values) => { const next = new URLSearchParams(params); next.set('status', status); Object.entries(values).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key))); setParams(next, { replace: true }); };
  const offices = query.data?.offices ?? []; const label = (value) => offices.find((row) => row.value === value)?.label ?? value;
  return (
    <div>
      <PageHeader title="Support tickets" />
      <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-3 py-2 xl:flex-nowrap">
          <div role="group" aria-label="Tickets shown" className="flex gap-1 overflow-x-auto">{TABS.map(([value, name]) => <button key={value} type="button" aria-pressed={status === value} onClick={() => set({ status: value, open: '' })} className={cn('shrink-0 rounded-lg px-3 py-1.5 text-[13.5px] transition focus-visible:shadow-focus focus-visible:outline-none', status === value ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-600 hover:bg-ink-50')}>{name}{query.data?.counts[value] ? <span className="ml-1.5 tabular-nums text-ink-500">{query.data.counts[value]}</span> : null}</button>)}</div>
          <div className="flex flex-wrap items-center gap-3 xl:flex-nowrap"><Checkbox className="shrink-0" label="Only mine" checked={own} onChange={(event) => setOwn(event.target.checked)} />{offices.length > 1 && <FilterSelect label="Office" value={category} onChange={(value) => set({ office: value, open: '' })} options={offices} />}<SearchInput value={search} onChange={setSearch} placeholder="Student, subject or number" className="w-full sm:w-60" /></div>
        </div>
        <QueryState query={query}>{({ tickets }) => (tickets.length || open ? (
          <div className="grid grid-cols-[minmax(0,1fr)] lg:min-h-[480px] lg:grid-cols-[340px_minmax(0,1fr)]">
            <ul className={cn('divide-y divide-ink-100 border-ink-200 lg:max-h-[720px] lg:overflow-y-auto lg:border-r', open && 'max-lg:hidden')}>{tickets.map((row) => <li key={row.id}><button type="button" aria-current={String(row.id) === open || undefined} onClick={() => set({ open: String(row.id) })} className={cn('block w-full px-4 py-3.5 text-left transition hover:bg-ink-50 focus-visible:bg-ink-50 focus-visible:outline-none', String(row.id) === open && 'bg-brand-50 hover:bg-brand-50')}><span className="flex items-baseline justify-between gap-3"><span className="truncate text-[14px] font-semibold text-ink-900">{row.subject}</span><span className="shrink-0 text-[12px] text-ink-500">{formatDate(row.lastMessageAt)}</span></span><span className="block truncate text-[13px] text-ink-600">{row.requesterName}, {row.registrationNo}</span><span className="block truncate text-[12.5px] text-ink-500">{label(row.category)}{row.assignedName ? `, ${row.assignedName}` : ''}</span></button></li>)}</ul>
            {open ? <Ticket key={open} id={open} onBack={() => set({ open: '' })} /> : <div className="hidden items-center justify-center p-10 text-[14px] text-ink-500 lg:flex">Choose a ticket to read it.</div>}
          </div>
        ) : <EmptyState icon={LifeBuoy} title={search || own || category ? 'No ticket matches' : 'Nothing here'} />)}</QueryState>
      </div>
    </div>
  );
}

function Ticket({ id, onBack }) {
  const query = useTicket(id); const { data: me } = useMe(); const can = hasPermission(me, 'comms.tickets.update'); const answer = useCommsMutation(answerTicket); const change = useCommsMutation(changeTicket); const [ask, prompt] = usePrompt();
  const act = (body, text) => change.mutate({ id, ...body }, { onSuccess: ({ data }) => { toast.success(text); if (data.moved) onBack(); }, onError: (error) => toast.error(error.message) });
  const move = async (ticket) => { const picked = await ask({ title: 'Give to another office', submitLabel: 'Move ticket', fields: [{ name: 'category', label: 'Office', type: 'select', required: true, options: ticket.categories.filter((row) => row.value !== ticket.category) }] }); if (picked) act({ action: 'move', category: picked.category }, 'Ticket moved'); };
  return <article className="min-w-0 p-5 sm:p-6"><Button variant="ghost" size="sm" className="-ml-2 mb-3 lg:hidden" onClick={onBack}><ArrowLeft className="size-4" />All tickets</Button><QueryState query={query}>{(ticket) => <>
    <header className="mb-6 border-b border-ink-100 pb-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-[19px] font-semibold leading-snug text-ink-900">{ticket.subject}</h2><p className="mt-1 font-mono text-[12.5px] text-ink-500">{ticket.ticketNo}</p></div><TicketState status={ticket.status} office /></div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">{ticket.studentId ? <StudentCell id={ticket.studentId} name={ticket.requesterName} registrationNo={ticket.registrationNo} hint={ticket.programCode} /> : <span>{ticket.requesterName}</span>}
        {can && <div className="flex flex-wrap gap-2">{ticket.status !== 'closed' && Number(ticket.assignedTo) !== Number(me?.user.id) && <Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => act({ action: 'take' }, 'The ticket is yours')}><Hand className="size-4" />Take</Button>}<Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => move(ticket)}><ArrowRightLeft className="size-4" />Move</Button>{ticket.status === 'closed' ? <Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => act({ action: 'reopen' }, 'Ticket opened again')}><RotateCcw className="size-4" />Open again</Button> : <Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => act({ action: 'close' }, 'Ticket closed')}><CheckCheck className="size-4" />Close</Button>}</div>}</div></header>
    <Conversation messages={ticket.messages} portal="admin" ticketId={id} />
    {can && <div className="mt-6 border-t border-ink-100 pt-5"><ReplyBox office pending={answer.isPending} error={errorsOf(answer.error).body} send={(values, done) => answer.mutate({ id, ...values }, { onSuccess: done, onError: (error) => toast.error(error.message) })} /></div>}{prompt}</>}</QueryState></article>;
}
