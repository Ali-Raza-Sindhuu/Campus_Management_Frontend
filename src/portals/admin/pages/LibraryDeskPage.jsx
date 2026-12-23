import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, BookMarked, CheckCircle2, ScanBarcode, Search, X } from 'lucide-react';
import { cancelReservation, issueBook, renewLoan, reserveFor, returnBook, savePolicies, useLibraryMutation, useLoans, usePolicies, useReader, useReaders, useReservations, useTitles } from '@/features/library/api';
import { days, Due } from '@/features/library/ui';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { dayShort, nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, Dialog, EmptyState, Field, Input, PageHeader, QueryState, RowActions, SearchInput, SegmentedControl, Skeleton, TableToolbar, Tabs, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { formatDate, formatMoney, formatNumber } from '@/shared/lib/format';

const fail = (error) => toast.error(error.message);
/** A-802 Circulation — docs/13 §12.1: a desk where the scanner does the work, and the lists behind it. */
export default function LibraryDeskPage() {
  useDocumentTitle('Library desk');
  const { data: me } = useMe(); const [params, setParams] = useListParams({ tab: 'desk', reader: '', state: 'open', q: '', page: 1, pageSize: 20 }); const [closing, setClosing] = useState(null);
  const tabs = [
    { value: 'desk', label: 'Desk', content: <Desk me={me} readerKey={params.reader} onReader={(reader) => setParams({ reader })} onClosing={setClosing} /> },
    { value: 'loans', label: 'Loans', content: <Loans me={me} params={params} setParams={setParams} onClosing={setClosing} /> },
    ...(hasPermission(me, 'library.reservations.view') ? [{ value: 'reservations', label: 'Reservations', content: <Reservations me={me} /> }] : []),
    { value: 'limits', label: 'Limits', content: <Limits me={me} /> },
  ];
  return <div><PageHeader title="Library desk" description="Lend and take back books, and see what is due." />{me && <Tabs label="Desk" value={params.tab} onValueChange={(tab) => setParams({ tab, q: '', page: 1 })} tabs={tabs} />}{closing && <CloseLoan loan={closing} onClose={() => setClosing(null)} />}</div>;
}

/* ── Desk ────────────────────────────────────────────────────────────────── */
function Desk({ me, readerKey, onReader, onClosing }) {
  const [type, id] = readerKey.split('-'); const query = useReader(type, id); const person = query.data;
  const issue = useLibraryMutation(issueBook); const back = useLibraryMutation(returnBook);
  const [mode, setMode] = useState(readerKey ? 'issue' : 'return'); const [code, setCode] = useState(''); const [log, setLog] = useState([]); const scan = useRef(null);
  useEffect(() => { if (readerKey) { setMode('issue'); scan.current?.focus(); } }, [readerKey]);
  const note = (entry) => setLog((list) => [{ key: Date.now(), ...entry }, ...list].slice(0, 8));
  const lend = mode === 'issue' && hasPermission(me, 'library.circulation.create'); const work = lend ? issue : back;
  const submit = (event) => {
    event.preventDefault(); if (!code.trim() || work.isPending) return;
    if (lend && !person) { toast.error('Find the reader first.'); return; }
    const finish = { onError: (error) => note({ bad: true, title: code, text: error.errors?.[0]?.message ?? error.message }), onSettled: () => { setCode(''); scan.current?.focus(); } };
    if (lend) issue.mutate({ readerType: type, readerId: id, code }, { ...finish, onSuccess: ({ data }) => note({ title: data.title, text: `Lent to ${data.reader.name}, due ${dayShort(data.dueOn)}` }) });
    else back.mutate({ code }, { ...finish, onSuccess: ({ data }) => note({ title: data.title, text: [`Returned by ${data.reader.name}`, data.daysLate && `${days(data.daysLate)} late${data.fine ? `, fine ${formatMoney(data.fine)}` : ''}`].filter(Boolean).join(', '), keep: data.keptFor }) });
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="self-start rounded-2xl border border-ink-200 bg-white p-5 shadow-xs sm:p-6">
        <SegmentedControl label="What to do" value={mode} onChange={(value) => { setMode(value); scan.current?.focus(); }} items={[{ value: 'issue', label: 'Lend' }, { value: 'return', label: 'Take back' }]} />
        <form onSubmit={submit} className="mt-5">
          <label htmlFor="scan" className="text-[13px] font-medium text-ink-700">Barcode of the book</label>
          <div className="mt-1.5 flex gap-2"><span className="relative min-w-0 flex-1"><ScanBarcode className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-400" aria-hidden="true" /><Input id="scan" ref={scan} autoFocus autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} placeholder="Scan or type, then Enter" className="h-13 pl-11 font-mono text-[17px]" /></span><Button type="submit" className="h-13 px-6" loading={work.isPending}>{lend ? 'Lend' : 'Take back'}</Button></div>
          <p className="mt-2 text-[13px] text-ink-500">{lend ? (person ? `Goes to ${person.name}.` : 'Find the reader first, on the right.') : 'The reader is found from the book. For a lost or damaged book, use its menu in the reader’s list.'}</p>
        </form>
        {log.length > 0 && <ol className="mt-5 divide-y divide-ink-100 border-t border-ink-100" aria-live="polite">{log.map((entry) => <li key={entry.key} className="flex gap-3 py-3">{entry.bad ? <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger-700" /> : <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-700" />}<div className="min-w-0"><p className="truncate font-medium text-ink-900">{entry.title}</p><p className={entry.bad ? 'text-[13.5px] text-danger-700' : 'text-[13.5px] text-ink-600'}>{entry.text}</p>{entry.keep && <p className="mt-1.5 rounded-lg bg-warning-50 px-3 py-2 text-[13.5px] font-medium text-warning-700">Do not shelve it. Keep it for {entry.keep.name} until {formatDate(entry.keep.until)}.</p>}</div></li>)}</ol>}
      </section>
      <section className="min-w-0 self-start rounded-2xl border border-ink-200 bg-white shadow-xs">{readerKey ? <QueryState query={query} loading={<Skeleton className="m-6 h-48" />}>{(data) => <Reader me={me} person={data} onClear={() => onReader('')} onClosing={onClosing} />}</QueryState> : <FindReader onPick={(row) => onReader(`${row.type}-${row.id}`)} />}</section>
    </div>
  );
}

function FindReader({ onPick }) {
  const [text, setText] = useState(''); const q = useDebouncedValue(text.trim(), 250); const found = useReaders(q);
  return (
    <div className="p-5 sm:p-6">
      <label htmlFor="reader" className="text-[13px] font-medium text-ink-700">Reader</label>
      <form className="relative mt-1.5" onSubmit={(event) => { event.preventDefault(); if (found.data?.length === 1) onPick(found.data[0]); }}><Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-400" aria-hidden="true" /><Input id="reader" autoComplete="off" className="h-13 pl-11 text-[16px]" value={text} onChange={(event) => setText(event.target.value)} placeholder="Scan the card, or type a name or number" /></form>
      {q.length < 2 ? <p className="mt-4 text-[14px] leading-6 text-ink-600">Every active student and employee can borrow. There is no separate library card.</p> : found.isLoading ? <Skeleton className="mt-4 h-32" /> : found.data?.length ? <ul className="mt-3 divide-y divide-ink-100">{found.data.map((row) => <li key={`${row.type}-${row.id}`}><button type="button" onClick={() => onPick(row)} className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none"><span><span className="block font-medium text-ink-900">{row.name}</span><span className="text-[13px] text-ink-500">{row.no}, {row.detail}</span></span><Badge intent={row.status === 'active' ? 'neutral' : 'danger'}>{row.status === 'active' ? (row.type === 'student' ? 'Student' : 'Staff') : 'Not active'}</Badge></button></li>)}</ul> : <p className="mt-4 text-[14px] text-ink-600">No student or employee matches.</p>}
    </div>
  );
}

function Reader({ me, person, onClear, onClosing }) {
  const renew = useLibraryMutation(renewLoan); const cancel = useLibraryMutation(cancelReservation); const { date } = nowInPakistan(); const [reserving, setReserving] = useState(false);
  const canUpdate = hasPermission(me, 'library.circulation.update');
  return (
    <div>
      <header className="flex items-start justify-between gap-3 border-b border-ink-100 p-5 sm:p-6"><div><h2 className="text-[19px] font-semibold leading-tight text-ink-900">{person.name}</h2><p className="mt-1 text-[13.5px] text-ink-600">{person.no}, {person.detail}</p></div><Button size="icon" variant="ghost" aria-label="Another reader" title="Another reader" onClick={onClear}><X /></Button></header>
      {person.blocks.length > 0 && <div className="border-b border-ink-100 bg-danger-50 px-5 py-3 text-[14px] text-danger-800 sm:px-6"><p className="font-semibold">Cannot borrow now</p><ul>{person.blocks.map((text) => <li key={text}>{text}</li>)}</ul></div>}
      <div className="px-5 py-4 sm:px-6">
        <h3 className="flex justify-between text-[14px] font-semibold text-ink-900"><span>Books with the reader</span><span className="font-normal tabular-nums text-ink-600">{person.loans.length} of {person.limit.loans}</span></h3>
        {person.loans.length ? <ul className="mt-1 divide-y divide-ink-100">{person.loans.map((loan) => <li key={loan.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><Link to={`/admin/library/titles/${loan.itemId}`} className="line-clamp-2 text-[14px] font-medium text-ink-900 hover:text-brand-700 hover:underline">{loan.title}</Link><p className="font-mono text-[12.5px] text-ink-500">{loan.barcode}{loan.fineSoFar ? <span className="font-sans text-danger-700">, fine so far {formatMoney(loan.fineSoFar)}</span> : null}</p></div><Due dueOn={loan.dueOn} today={date} />{canUpdate && <RowActions items={[{ label: loan.renewBlock ? `Renew (${loan.renewBlock.toLowerCase()})` : 'Renew', disabled: Boolean(loan.renewBlock), onSelect: () => renew.mutate(loan.id, { onSuccess: ({ data }) => toast.success(`Now due ${formatDate(data.dueOn)}`), onError: fail }) }, { label: 'Lost or damaged', onSelect: () => onClosing({ ...loan, readerName: person.name, isStudent: person.type === 'student' }) }]} />}</li>)}</ul> : <p className="mt-2 text-[14px] text-ink-500">None.</p>}
        <h3 className="mt-5 flex items-center justify-between text-[14px] font-semibold text-ink-900">Reserved{hasPermission(me, 'library.reservations.create') && <Button size="sm" variant="ghost" onClick={() => setReserving(true)}>Reserve a title</Button>}</h3>
        {person.reservations.length ? <ul className="mt-1 divide-y divide-ink-100">{person.reservations.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-3 text-[14px]"><span><span className="block font-medium text-ink-900">{row.title}</span><span className={row.status === 'ready' ? 'text-[13px] font-medium text-success-700' : 'text-[13px] text-ink-500'}>{row.status === 'ready' ? `${row.accessionNo} is kept until ${formatDate(row.readyUntil)}` : `Number ${row.place} in the line`}</span></span>{hasPermission(me, 'library.reservations.update') && <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(row.id, { onSuccess: () => toast.success('Reservation cancelled'), onError: fail })}>Cancel</Button>}</li>)}</ul> : <p className="mt-1 text-[14px] text-ink-500">None.</p>}
        {person.fines.length > 0 && <><h3 className="mt-5 flex justify-between text-[14px] font-semibold text-ink-900"><span>Unpaid fines</span><span className="tabular-nums">{formatMoney(person.unpaid)}</span></h3><ul className="mt-1 divide-y divide-ink-100">{person.fines.map((fine) => <li key={fine.id} className="flex justify-between gap-4 py-2.5 text-[13.5px]"><span className="text-ink-600">{fine.reason}</span><span className="tabular-nums text-ink-900">{formatMoney(fine.amount)}</span></li>)}</ul><p className="text-[13px] text-ink-500">Paid at the Finance office.</p></>}
      </div>
      {reserving && <ReserveDialog person={person} onClose={() => setReserving(false)} />}
    </div>
  );
}

function ReserveDialog({ person, onClose }) {
  const [q, setQ] = useState(''); const found = useTitles({ q, state: 'none', page: 1, pageSize: 6 }); const reserve = useLibraryMutation(reserveFor);
  return <Dialog open onOpenChange={(open) => !open && onClose()} title={`Reserve for ${person.name}`} description="Only titles with no copy on the shelf are listed." className="max-w-lg"><SearchInput value={q} onChange={setQ} placeholder="Title, author or ISBN" /><ul className="mt-3 divide-y divide-ink-100">{found.data?.rows.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-3"><span className="min-w-0"><span className="block font-medium text-ink-900">{row.title}</span><span className="text-[13px] text-ink-500">{row.authors}{row.waiting ? `, ${row.waiting} waiting` : ''}</span></span><Button size="sm" variant="secondary" disabled={reserve.isPending} onClick={() => reserve.mutate({ readerType: person.type, readerId: person.id, itemId: row.id }, { onSuccess: () => { toast.success('Reserved'); onClose(); }, onError: fail })}>Reserve</Button></li>)}</ul>{found.data?.rows.length === 0 && <p className="py-6 text-center text-[14px] text-ink-500">Nothing matches. A title with a copy on the shelf can be lent now.</p>}</Dialog>;
}

function CloseLoan({ loan, onClose }) {
  const back = useLibraryMutation(returnBook); const [form, setForm] = useState({ condition: 'lost', charge: '', note: '' }); const errors = errorsOf(back.error);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Lost or damaged book" description={`${loan.title}, with ${loan.readerName}`} className="max-w-md">
      <form noValidate className="space-y-4" onSubmit={(event) => { event.preventDefault(); back.mutate({ code: loan.barcode, condition: form.condition, note: form.note, ...(loan.isStudent ? { charge: form.charge } : {}) }, { onSuccess: ({ data }) => { toast.success(data.fine ? `Fine of ${formatMoney(data.fine)} recorded` : 'Loan closed'); onClose(); }, onError: (error) => { if (!error.errors?.length) fail(error); } }); }}>
        <SegmentedControl label="What happened" value={form.condition} onChange={(condition) => setForm({ ...form, condition })} items={[{ value: 'lost', label: 'Lost' }, { value: 'damaged', label: 'Came back damaged' }]} />
        {loan.isStudent ? <Field label="The student pays, in rupees" required error={errors.charge} helper={loan.fineSoFar ? `The late fine of ${formatMoney(loan.fineSoFar)} is added to it.` : 'Write 0 to charge nothing.'}>{(field) => <Input {...field} autoFocus inputMode="numeric" value={form.charge} onChange={(event) => setForm({ ...form, charge: event.target.value.replace(/\D/g, '') })} />}</Field> : <p className="text-[14px] text-ink-600">Staff are not fined here. Tell HR if the price must be recovered.</p>}
        <Field label="Note" error={errors.note}>{(field) => <Textarea {...field} rows={2} maxLength={300} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />}</Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={back.isPending}>Close the loan</Button></div>
      </form>
    </Dialog>
  );
}

/* ── Lists ───────────────────────────────────────────────────────────────── */
const STATES = [['open', 'All open'], ['overdue', 'Overdue'], ['soon', 'Due in 3 days'], ['returned', 'Returned']];
function Loans({ me, params, setParams, onClosing }) {
  const { tab, reader, ...filters } = params; const loans = useLoans(filters); const summary = loans.data?.summary; const { date } = nowInPakistan(); const renew = useLibraryMutation(renewLoan); const canUpdate = hasPermission(me, 'library.circulation.update');
  return (
    <TableCard>
      <TableToolbar><SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Reader, title or barcode" /><SegmentedControl size="sm" label="Loans shown" value={params.state} onChange={(state) => setParams({ state })} items={STATES.map(([value, label]) => ({ value, label: summary ? `${label} ${formatNumber(summary[value])}` : label }))} /></TableToolbar>
      <DataTable caption="Loans" rows={loans.data?.rows} meta={loans.data?.meta} loading={loans.isLoading} error={loans.error} onRetry={loans.refetch} filtered={Boolean(params.q)} onClearFilters={() => setParams({ q: '' })}
        columns={[
          { key: 'title', header: 'Book', cell: (row) => <span><Link to={`/admin/library/titles/${row.itemId}`} className="line-clamp-2 font-medium text-ink-900 hover:text-brand-700 hover:underline">{row.title}</Link><span className="font-mono text-[12.5px] text-ink-500">{row.barcode}</span></span> },
          { key: 'reader', header: 'Reader', cell: (row) => <span><Link to={`/admin/library/circulation?reader=${row.borrowerType}-${row.borrowerId}`} className="font-medium text-ink-900 hover:text-brand-700 hover:underline">{row.borrowerName}</Link><span className="block text-[12.5px] text-ink-500">{row.borrowerNo}{row.phone ? `, ${row.phone}` : ''}</span></span> },
          { key: 'due', header: params.state === 'returned' ? 'Returned' : 'Due', cell: (row) => (row.returnedOn ? <span className="whitespace-nowrap text-[13px]"><span className="block text-ink-900">{formatDate(row.returnedOn)}</span><span className="text-ink-500">{row.outcome === 'returned' ? (row.daysLate ? `${days(row.daysLate)} late` : 'In time') : row.outcome === 'lost' ? 'Lost' : 'Damaged'}</span></span> : <Due dueOn={row.dueOn} today={date} />) },
          { key: 'fine', header: 'Fine', align: 'right', cell: (row) => (row.fine ? <span className="tabular-nums">{formatMoney(row.fine)}</span> : null) },
        ]}
        rowActions={canUpdate && params.state !== 'returned' ? (row) => <RowActions items={[{ label: 'Renew', onSelect: () => renew.mutate(row.id, { onSuccess: ({ data }) => toast.success(`Now due ${formatDate(data.dueOn)}`), onError: fail }) }, { label: 'Lost or damaged', onSelect: () => onClosing({ ...row, readerName: row.borrowerName, isStudent: row.borrowerType === 'student', fineSoFar: row.fine }) }]} /> : undefined}
        empty={<EmptyState icon={BookMarked} title={params.state === 'overdue' ? 'Nothing is overdue' : 'No loans here'} description="Books lent at the desk are listed here." />} />
      <TablePagination meta={loans.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
    </TableCard>
  );
}

function Reservations({ me }) {
  const query = useReservations(); const cancel = useLibraryMutation(cancelReservation);
  return <QueryState query={query}>{(list) => { const groups = [['Ready to collect', list.filter((row) => row.status === 'ready')], ['Waiting', list.filter((row) => row.status === 'waiting')]]; return list.length ? <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">{groups.map(([label, items]) => <section key={label} className="self-start rounded-2xl border border-ink-200 bg-white shadow-xs"><h2 className="flex justify-between border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">{label}<span className="font-normal tabular-nums text-ink-500">{items.length}</span></h2>{items.length ? <ul className="divide-y divide-ink-100">{items.map((row) => <li key={row.id} className="flex items-start justify-between gap-3 px-5 py-4"><div className="min-w-0 text-[13.5px]"><Link to={`/admin/library/titles/${row.itemId}`} className="text-[14px] font-medium text-ink-900 hover:text-brand-700 hover:underline">{row.title}</Link><p className="text-ink-700">{row.borrowerName}, {row.borrowerNo}{row.phone ? `, ${row.phone}` : ''}</p><p className="text-ink-500">{row.status === 'ready' ? `${row.accessionNo}, kept until ${formatDate(row.readyUntil)}` : row.nextDue ? `Next copy is due ${formatDate(row.nextDue)}` : 'No copy is due back'}</p></div>{hasPermission(me, 'library.reservations.update') && <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(row.id, { onSuccess: () => toast.success('Reservation cancelled'), onError: fail })}>Cancel</Button>}</li>)}</ul> : <p className="p-5 text-[14px] text-ink-500">None.</p>}</section>)}</div> : <EmptyState icon={BookMarked} title="Nobody is waiting" description="When every copy of a title is out, readers can reserve it in their portal or at the desk." />; }}</QueryState>;
}

const LIMITS = [['student.loans', 'Books for a student', 'at a time'], ['student.days', 'Loan for a student', 'days'], ['employee.loans', 'Books for staff', 'at a time'], ['employee.days', 'Loan for staff', 'days'], ['renewals', 'Renewals', 'times', 'Not possible when another reader is waiting.'], ['holdDays', 'A reserved book is kept', 'days', 'Then it goes to the next reader.'], ['finePerDay', 'Late fine for students', 'rupees a day'], ['blockFinesOver', 'No new loan above', 'rupees of unpaid fines']];
const at = (value, key) => key.split('.').reduce((part, name) => part?.[name], value);
function Limits({ me }) { const query = usePolicies(); return <QueryState query={query}>{(data) => <LimitsForm key={data.version} data={data} canEdit={hasPermission(me, 'library.fines.update')} />}</QueryState>; }
function LimitsForm({ data, canEdit }) {
  const start = Object.fromEntries(LIMITS.map(([key]) => [key, String(at(data, key))])); const [form, setForm] = useState(start); const save = useLibraryMutation(savePolicies); const errors = errorsOf(save.error); const changed = LIMITS.some(([key]) => form[key] !== start[key]);
  const submit = (event) => { event.preventDefault(); const body = { version: data.version, student: {}, employee: {} }; for (const [key] of LIMITS) { const [first, second] = key.split('.'); if (second) body[first][second] = form[key]; else body[first] = form[key]; } save.mutate(body, { onSuccess: () => toast.success('Limits saved'), onError: (error) => { if (!error.errors?.length) fail(error); } }); };
  return <form noValidate onSubmit={submit} className="max-w-3xl rounded-2xl border border-ink-200 bg-white p-5 shadow-xs sm:p-7"><fieldset disabled={!canEdit} className="grid gap-x-8 gap-y-5 sm:grid-cols-2">{LIMITS.map(([key, label, unit, helper]) => <Field key={key} label={label} helper={helper} error={errors[key]}>{(field) => <span className="flex items-center gap-2.5"><Input {...field} inputMode="numeric" className="w-24 tabular-nums" value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value.replace(/\D/g, '') })} /><span className="text-[13.5px] text-ink-600">{unit}</span></span>}</Field>)}</fieldset><p className="mt-6 text-[13.5px] text-ink-600">New limits apply to loans and renewals from now on. Due dates already given stay.</p>{canEdit && <div className="mt-4 flex justify-end gap-2"><Button type="button" variant="secondary" disabled={!changed} onClick={() => setForm(start)}>Undo changes</Button><Button type="submit" disabled={!changed} loading={save.isPending}>Save</Button></div>}</form>;
}
