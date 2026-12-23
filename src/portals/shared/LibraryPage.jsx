import { useState } from 'react';
import { toast } from 'sonner';
import { cancelMine, renewMine, reserveMine, useLibraryMutation, useLibrarySearch, useMyLibrary } from '@/features/library/api';
import { days, Due, Spine } from '@/features/library/ui';
import { nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, PageHeader, Pagination, QueryState, SearchInput, Skeleton, Tabs } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatMoney } from '@/shared/lib/format';

const fail = (error) => toast.error(error.message);
/** S-20 / T-16 Library — docs/14, rules LB2–LB6: my books, my reservations, and the catalogue. `portal`: student | teacher. */
export default function LibraryPage({ portal }) {
  useDocumentTitle('Library');
  const query = useMyLibrary(portal);
  return <div><PageHeader title="Library" description="Books you have, books you are waiting for, and what is on the shelf." /><QueryState query={query}>{(mine) => <Tabs label="Library" defaultValue={mine.loans.length || mine.reservations.length ? 'mine' : 'search'} tabs={[{ value: 'mine', label: 'My books', count: mine.loans.length || undefined, content: <Mine portal={portal} mine={mine} /> }, { value: 'search', label: 'Find a book', content: <Find portal={portal} /> }, { value: 'history', label: 'Returned', content: <History list={mine.history} /> }]} />}</QueryState></div>;
}

function Mine({ portal, mine }) {
  const renew = useLibraryMutation(renewMine); const cancel = useLibraryMutation(cancelMine); const { date } = nowInPakistan(); const { rules } = mine;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        {mine.blocks.length > 0 && <div className="rounded-2xl bg-danger-50 px-5 py-4 text-[14px] text-danger-800"><p className="font-semibold">You cannot borrow now</p>{mine.blocks.map((text) => <p key={text}>{text}</p>)}</div>}
        <section className="rounded-2xl border border-ink-200 bg-white shadow-xs"><h2 className="border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">With you</h2>
          {mine.loans.length ? <ul className="divide-y divide-ink-100">{mine.loans.map((loan) => <li key={loan.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4"><div className="min-w-0 flex-1 basis-48"><p className="font-medium text-ink-900">{loan.title}</p><p className="text-[13px] text-ink-500">{loan.authors}</p>{loan.fineSoFar > 0 && <p className="mt-1 text-[13px] font-medium text-danger-700">Fine so far {formatMoney(loan.fineSoFar)}</p>}</div><Due dueOn={loan.dueOn} today={date} /><div className="w-32 text-right">{loan.renewBlock ? <span className="text-[12.5px] leading-tight text-ink-500">{loan.renewBlock}</span> : <Button size="sm" variant="secondary" disabled={renew.isPending} onClick={() => renew.mutate({ portal, id: loan.id }, { onSuccess: ({ data }) => toast.success(`Now due ${formatDate(data.dueOn)}`), onError: fail })}>Renew</Button>}</div></li>)}</ul> : <p className="p-5 text-[14px] text-ink-600">You have no library books. Find one and borrow it at the desk with your ID card.</p>}</section>
        {mine.reservations.length > 0 && <section className="rounded-2xl border border-ink-200 bg-white shadow-xs"><h2 className="border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">Reserved</h2><ul className="divide-y divide-ink-100">{mine.reservations.map((row) => <li key={row.id} className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="font-medium text-ink-900">{row.title}</p>{row.status === 'ready' ? <p className="text-[13.5px] font-medium text-success-700">Ready at the desk until {formatDate(row.readyUntil)}</p> : <p className="text-[13.5px] text-ink-500">You are number {row.place} in the line</p>}</div><Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate({ portal, id: row.id }, { onSuccess: () => toast.success('Reservation cancelled'), onError: fail })}>Cancel</Button></li>)}</ul></section>}
      </div>
      <aside className="space-y-6 self-start">
        {mine.unpaid > 0 && <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs"><h2 className="text-[15px] font-semibold text-ink-900">Fines to pay</h2><p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">{formatMoney(mine.unpaid)}</p><ul className="mt-2 space-y-2 text-[13px] text-ink-600">{mine.fines.map((fine) => <li key={fine.id}>{fine.reason}, {formatMoney(fine.amount)}</li>)}</ul></section>}
        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs"><h2 className="text-[15px] font-semibold text-ink-900">Borrowing</h2><ul className="mt-2 space-y-2 text-[14px] leading-6 text-ink-700"><li>Up to {mine.limit.loans} books, each for {days(mine.limit.days)}.</li><li>You can renew {rules.renewals} times if nobody is waiting.</li><li>A reserved book is kept for {days(rules.holdDays)}.</li>{portal === 'student' && rules.finePerDay > 0 && <li>A late book costs {formatMoney(rules.finePerDay)} a day.</li>}</ul></section>
      </aside>
    </div>
  );
}

function Find({ portal }) {
  const [params, setParams] = useState({ q: '', page: 1, pageSize: 12 }); const found = useLibrarySearch(portal, params); const reserve = useLibraryMutation(reserveMine);
  return (
    <div>
      <div className="mb-5 max-w-xl"><SearchInput value={params.q} onChange={(q) => setParams({ ...params, q, page: 1 })} placeholder="Title, author, subject or ISBN" /></div>
      {found.isLoading ? <Skeleton className="h-64" /> : <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">{found.data?.rows.map((row) => (
        <li key={row.id} className="flex gap-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-xs"><Spine callNumber={row.callNumber} className="h-24 w-16" /><div className="flex min-w-0 flex-1 flex-col"><p className="line-clamp-2 font-medium leading-snug text-ink-900">{row.title}</p><p className="truncate text-[13px] text-ink-500">{row.authors}</p><div className="mt-auto flex items-end justify-between gap-2 pt-2 text-[13px]">{row.available ? <span className="text-success-700"><b>{row.available} on the shelf</b>{row.roomName && <span className="block text-ink-500">{row.roomName}</span>}</span> : <span className="text-ink-600">All copies are out{row.waiting ? <span className="block text-ink-500">{row.waiting} waiting</span> : null}</span>}{row.mine ? <Badge intent="info">{row.mine === 'loan' ? 'You have it' : 'Reserved'}</Badge> : !row.available && row.copies > 0 ? <Button size="sm" variant="secondary" disabled={reserve.isPending} onClick={() => reserve.mutate({ portal, itemId: row.id }, { onSuccess: () => toast.success('Reserved. Your turn shows in My books.'), onError: fail })}>Reserve</Button> : null}</div></div></li>
      ))}</ul>}
      {found.data?.rows.length === 0 && <p className="rounded-2xl border border-ink-200 bg-white p-8 text-center text-[14px] text-ink-600">No book matches. Try fewer words.</p>}
      <Pagination meta={found.data?.meta} onPageChange={(page) => setParams({ ...params, page })} />
    </div>
  );
}
function History({ list }) {
  return list.length ? <ul className="divide-y divide-ink-100 rounded-2xl border border-ink-200 bg-white shadow-xs">{list.map((row) => <li key={row.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[14px]"><span className="min-w-0"><span className="block font-medium text-ink-900">{row.title}</span><span className="text-[13px] text-ink-500">{row.authors}</span></span><span className="shrink-0 text-right text-[13px] text-ink-600">{formatDate(row.returnedOn)}{row.outcome !== 'returned' && <span className="block text-danger-700">{row.outcome === 'lost' ? 'Lost' : 'Damaged'}</span>}{row.fine ? <span className="block">Fine {formatMoney(row.fine)}</span> : null}</span></li>)}</ul> : <p className="rounded-2xl border border-ink-200 bg-white p-5 text-[14px] text-ink-600">Books you return are listed here.</p>;
}
