import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Download, ScrollText, X } from 'lucide-react';
import { downloadAuditLog, useAuditEntry, useAuditFilters, useAuditLog } from '@/features/access/api';
import { auditDiff, auditSentence, auditTone, auditVerb, ipText, sentence } from '@/features/access/words';
import { Avatar, Device } from '@/features/access/components/AccessUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, Input, PageHeader, QueryState, SearchInput, TableToolbar } from '@/shared/ui';
import { TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime, formatNumber, formatTime } from '@/shared/lib/format';

const DOT = { danger: 'bg-danger-700', success: 'bg-success-700', warning: 'bg-gold-500', neutral: 'bg-ink-300' };
const pakistanDay = (value) => new Date(new Date(value).getTime() + 5 * 3_600_000).toISOString().slice(0, 10);

/** A-965 Audit log — docs/13 §14.0, SE10. The log is read-only: nobody can change or remove an entry. */
export default function AccessAuditPage() {
  useDocumentTitle('Audit log');
  const { data: me } = useMe();
  const [params, setParams, active] = useListParams({ page: 1, pageSize: 25, q: '', actorId: '', action: '', entityType: '', entityId: '', from: '', to: '' });
  const [search, setSearch] = useSearchParams();
  const entry = search.get('entry');
  const open = (id) => setSearch((current) => { const next = new URLSearchParams(current); if (id) next.set('entry', id); else next.delete('entry'); return next; }, { replace: true });
  const filters = useAuditFilters();
  const query = useAuditLog(params);
  const [exporting, setExporting] = useState(false);
  const groups = useMemo(() => { const map = new Map(); for (const row of query.data?.rows ?? []) { const day = pakistanDay(row.createdAt); map.set(day, [...(map.get(day) ?? []), row]); } return [...map]; }, [query.data]);
  const save = async () => { setExporting(true); try { await downloadAuditLog(params); toast.success('File saved. The export is recorded in the log.'); } catch (error) { toast.error(error.message); } finally { setExporting(false); } };
  const clear = () => setParams({ q: '', actorId: '', action: '', entityType: '', entityId: '', from: '', to: '' });
  const count = (list) => (list ?? []).map((row) => ({ value: row.value, label: `${sentence(row.value)} (${row.n})` }));

  return (
    <div>
      <PageHeader title="Audit log" description="Who did what, and when. Entries cannot be edited or deleted." actions={hasPermission(me, 'access.audit-logs.export') && <Button variant="secondary" loading={exporting} onClick={save}><Download className="size-4" />Save as CSV</Button>} />
      {filters.data?.days.length > 0 && <Activity days={filters.data.days} from={params.from} to={params.to} onPick={(day) => setParams(params.from === day && params.to === day ? { from: '', to: '' } : { from: day, to: day })} />}
      <div className={cn('grid grid-cols-[minmax(0,1fr)] items-start gap-6', entry && 'xl:grid-cols-[minmax(0,1fr)_420px]')}>
        <TableCard className={entry ? 'hidden xl:block' : undefined}>
          <TableToolbar chips={params.entityId ? [{ key: 'entityId', label: `Record ${params.entityId}`, onRemove: () => setParams({ entityId: '' }) }] : []} onClearAll={clear}>
            <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Person, IP or record number" />
            <FilterSelect label="Person" value={params.actorId} onChange={(actorId) => setParams({ actorId })} options={(filters.data?.actors ?? []).map((row) => ({ value: String(row.id), label: row.fullName }))} />
            <FilterSelect label="Action" value={params.action} onChange={(action) => setParams({ action })} options={count(filters.data?.actions)} />
            <FilterSelect label="Record" value={params.entityType} onChange={(entityType) => setParams({ entityType })} options={count(filters.data?.entityTypes)} />
            <span className="flex items-center gap-1.5"><Input type="date" aria-label="From" value={params.from} max={params.to || undefined} onChange={(event) => setParams({ from: event.target.value })} className="h-9 w-36" /><span className="text-[13px] text-ink-500">to</span><Input type="date" aria-label="To" value={params.to} min={params.from || undefined} onChange={(event) => setParams({ to: event.target.value })} className="h-9 w-36" /></span>
            {active.length > 0 && !params.entityId && <button type="button" onClick={clear} className="text-[13px] font-semibold text-brand-700">Clear</button>}
          </TableToolbar>
          <QueryState query={query}>
            {!groups.length ? <EmptyState icon={ScrollText} title="No entries" description="Nothing in the log matches these filters." className="my-6" /> : groups.map(([day, rows]) => (
              <section key={day}>
                <h2 className="border-b border-ink-100 bg-ink-25 px-5 py-2 text-[12.5px] font-semibold text-ink-600">{formatDate(day)}</h2>
                <ul className="divide-y divide-ink-100">{rows.map((row) => (
                  <li key={row.id}><button type="button" onClick={() => open(row.id)} aria-current={String(row.id) === entry ? 'true' : undefined} className={cn('flex w-full items-center gap-3.5 px-5 py-2.5 text-left transition hover:bg-ink-25', String(row.id) === entry && 'bg-brand-50 hover:bg-brand-50')}>
                    <time className="w-[70px] shrink-0 text-[12.5px] tabular-nums text-ink-500">{formatTime(row.createdAt)}</time>
                    <span className={cn('size-2 shrink-0 rounded-full', DOT[auditTone(row.action)])} aria-hidden="true" />
                    <span className="min-w-0 flex-1 text-[13.5px] text-ink-700"><span className="font-medium text-ink-900">{row.actorName ?? 'The system'}</span> {auditSentence(row)}</span>
                    <span className="hidden shrink-0 text-[12.5px] text-ink-500 md:block">{ipText(row.ip)}</span>
                  </button></li>))}</ul>
              </section>))}
          </QueryState>
          {query.data?.meta && <TablePagination meta={query.data.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />}
        </TableCard>
        {entry && <Entry id={entry} onClose={() => open(null)} onOpen={open} onFilter={(row) => { setSearch({ entityType: row.entityType, entityId: row.entityId }, { replace: true }); }} />}
      </div>
    </div>
  );
}

/** The last 30 days as bars; a bar filters the list to that day. */
function Activity({ days, from, to, onPick }) {
  const byDay = Object.fromEntries(days.map((row) => [row.day, row.n]));
  const today = Date.parse(pakistanDay(Date.now()));
  const all = Array.from({ length: 30 }, (_, index) => { const day = new Date(today - (29 - index) * 86_400_000).toISOString().slice(0, 10); return { day, n: byDay[day] ?? 0 }; });
  const max = Math.max(...all.map((row) => row.n), 1);
  return (
    <section className="mb-6 rounded-2xl border border-ink-200 bg-white px-5 pb-4 pt-4 shadow-xs" aria-label="Entries in the last 30 days">
      <p className="text-[13px] text-ink-600"><span className="font-semibold tabular-nums text-ink-900">{formatNumber(all.reduce((sum, row) => sum + row.n, 0))}</span> entries in the last 30 days. Choose a day to see it.</p>
      <div className="mt-3 flex h-20 items-end gap-1">
        {all.map((row) => <button key={row.day} type="button" disabled={!row.n} onClick={() => onPick(row.day)} aria-label={`${formatDate(row.day)}: ${row.n} entries`} title={`${formatDate(row.day)}: ${row.n}`} className="group flex h-full flex-1 items-end">
          <span className={cn('w-full rounded-t-[4px] transition', !row.n ? 'bg-ink-100' : from && from <= row.day && (!to || row.day <= to) ? 'bg-brand-700' : 'bg-brand-200 group-hover:bg-brand-400')} style={{ height: row.n ? `${Math.max(8, (row.n / max) * 100)}%` : 3 }} />
        </button>)}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-ink-500"><span>{formatDate(all[0].day)}</span><span>Today</span></div>
    </section>
  );
}

const show = (value) => (value === null || value === undefined || value === '' ? <span className="text-ink-400">Empty</span> : value === true ? 'Yes' : value === false ? 'No' : Array.isArray(value) ? (value.length ? value.map((item) => (item && typeof item === 'object' ? JSON.stringify(item) : String(item))).join(', ') : <span className="text-ink-400">None</span>) : /^\d{4}-\d\d-\d\dT/.test(value) ? formatDateTime(value) : String(value));

function Entry({ id, onClose, onOpen, onFilter }) {
  const query = useAuditEntry(id);
  const row = query.data;
  const diff = row ? auditDiff(row.before, row.after) : [];
  const both = row?.before && row?.after;
  return (
    <aside className="rounded-2xl border border-ink-200 bg-white shadow-xs xl:sticky xl:top-32 xl:max-h-[calc(100vh-9rem)] xl:overflow-y-auto" aria-label="Entry">
      <QueryState query={query}>{row && <>
        <header className="flex items-start gap-3 border-b border-ink-100 px-5 py-4">
          <Avatar name={row.actorName ?? 'System'} />
          <div className="min-w-0 flex-1"><h2 className="text-[15px] font-semibold leading-snug text-ink-900">{row.actorName ?? 'The system'} {auditSentence(row)}</h2><p className="mt-0.5 text-[13px] text-ink-500">{formatDateTime(row.createdAt)}</p></div>
          <Button size="sm" variant="ghost" aria-label="Close" onClick={onClose}><X className="size-4" /></Button>
        </header>
        <div className="border-b border-ink-100 px-5 py-4">
          <h3 className="text-[13px] font-semibold text-ink-900">{both ? 'What changed' : 'Recorded values'}</h3>
          {!diff.length && <p className="mt-2 text-[13px] text-ink-500">No values were recorded for this entry.</p>}
          <dl className="mt-2 space-y-2.5">{diff.filter((item) => !both || item.changed).map((item) => (
            <div key={item.field}><dt className="text-[12.5px] text-ink-500">{item.field}</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 break-words text-[13.5px]">
                {both ? <><span className={cn('max-w-full break-words rounded px-1.5 py-0.5', item.before === undefined ? 'text-ink-400' : 'bg-danger-50 text-danger-700')}>{item.before === undefined ? 'Not set' : show(item.before)}</span><ArrowRight className="size-3.5 shrink-0 text-ink-400" aria-label="to" /><span className={cn('max-w-full break-words rounded px-1.5 py-0.5', item.after === undefined ? 'text-ink-400' : 'bg-success-50 text-success-700')}>{item.after === undefined ? 'Not recorded' : show(item.after)}</span></> : <span className="text-ink-900">{show(item.after ?? item.before)}</span>}
              </dd></div>))}</dl>
          {both && diff.length > 0 && diff.every((item) => !item.changed) && <p className="mt-2 text-[13px] text-ink-500">Saved without changing any value.</p>}
        </div>
        {(row.ip || row.userAgent) && <div className="border-b border-ink-100 px-5 py-4"><h3 className="mb-2 text-[13px] font-semibold text-ink-900">From</h3><Device agent={row.userAgent} ip={row.ip} /></div>}
        {row.history.length > 1 && <div className="px-5 py-4">
          <div className="flex items-center justify-between"><h3 className="text-[13px] font-semibold text-ink-900">History of this record</h3><button type="button" onClick={() => onFilter(row)} className="text-[13px] font-semibold text-brand-700">Show in list</button></div>
          <ol className="mt-2.5 space-y-2.5 border-l border-ink-200 pl-4">{row.history.map((item) => <li key={item.id} className="relative text-[13px]"><span className={cn('absolute -left-[21px] top-1.5 size-2.5 rounded-full ring-2 ring-white', String(item.id) === String(id) ? 'bg-brand-600' : 'bg-ink-300')} aria-hidden="true" /><button type="button" onClick={() => onOpen(item.id)} className="text-left hover:text-brand-700"><span className="font-medium text-ink-900">{auditVerb(item.action)}</span> <span className="text-ink-600">by {item.actorName ?? 'the system'}</span><span className="block text-[12.5px] text-ink-500">{formatDateTime(item.createdAt)}</span></button></li>)}</ol>
        </div>}
        {row.related.length > 0 && <div className="border-t border-ink-100 px-5 py-4"><h3 className="text-[13px] font-semibold text-ink-900">Saved together with</h3><ul className="mt-2 space-y-1">{row.related.map((item) => <li key={item.id}><button type="button" onClick={() => onOpen(item.id)} className="text-[13px] text-brand-700 first-letter:uppercase">{auditSentence(item)}</button></li>)}</ul></div>}
        {row.entityType === 'user' && row.entityId && <p className="border-t border-ink-100 px-5 py-3"><Link to={`/admin/access/users/${row.entityId}`} className="text-[13px] font-semibold text-brand-700">Open this user</Link></p>}
      </>}</QueryState>
    </aside>
  );
}
