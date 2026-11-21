import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, Download, Search, ShieldCheck, RefreshCw } from 'lucide-react';
import { getAccessAuditEvents, type AccessAuditEvent } from './adminAccess';
import { getAccessAuditLog, isAccessControlApiEnabled } from './adminAccessApi';

export function AdminAccessAuditLogPage() {
  const [events, setEvents] = useState<AccessAuditEvent[]>(() => isAccessControlApiEnabled() ? [] : getAccessAuditEvents());
  const [query, setQuery] = useState('');
  const [result, setResult] = useState('All');
  const [error, setError] = useState('');
  useEffect(() => {
    if (isAccessControlApiEnabled()) {
      let active = true;
      getAccessAuditLog(query).then((rows) => {
        if (active) setEvents(rows);
      }).catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Unable to load the access audit log.');
      });
      return () => { active = false; };
    }
    const refresh = () => setEvents(getAccessAuditEvents());
    window.addEventListener('northbridge-access-audit-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('northbridge-access-audit-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [query]);
  const rows = useMemo(() => events.filter((event) => (result === 'All' || event.result === result) && `${event.id} ${event.actor} ${event.role} ${event.action} ${event.module} ${event.target} ${event.details ?? ''}`.toLowerCase().includes(query.toLowerCase())), [events, query, result]);
  function exportCsv() { const values = [['Event ID','Actor','Role','Action','Module','Target','Timestamp','Result','Details'], ...rows.map((event) => [event.id,event.actor,event.role,event.action,event.module,event.target,event.timestamp,event.result,event.details ?? ''])]; const csv = values.map((row) => row.map((cell) => `"${String(cell).replaceAll('"','""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'northbridge-access-audit-log.csv'; anchor.click(); URL.revokeObjectURL(url); }
  async function refresh() {
    setError('');
    try {
      setEvents(isAccessControlApiEnabled() ? await getAccessAuditLog(query) : getAccessAuditEvents());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to refresh the access audit log.');
    }
  }
  return <main className="space-y-5 pb-8 text-slate-900"><div><Link to="/admin/access-control" className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-700"><ArrowLeft className="size-4"/>Back to Access Control</Link><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-lime-50 text-emerald-700"><Activity className="size-7"/></span><div><p className="text-xs font-semibold text-slate-500">Security &amp; Governance / Access Control</p><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Access <span className="text-lime-600">Audit Log</span></h1><p className="mt-1 text-sm text-slate-500">Track permission changes and administrative access-control activity.</p></div></div><div className="flex gap-2"><button onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold"><RefreshCw className="size-4"/>Refresh</button><button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white"><Download className="size-4"/>Export CSV</button></div></div></div>
  {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
  <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Total events</p><p className="mt-1 text-2xl font-bold">{events.length}</p></div><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Successful events</p><p className="mt-1 text-2xl font-bold text-emerald-700">{events.filter((event)=>event.result==='Success').length}</p></div><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Failed events</p><p className="mt-1 text-2xl font-bold text-rose-600">{events.filter((event)=>event.result==='Failed').length}</p></div></div>
  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b p-4 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search actor, role, action or target..." className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-lime-500"/></div><select value={result} onChange={(e)=>setResult(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option>All</option><option>Success</option><option>Failed</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{['Event','Actor / Role','Action','Module','Target','Timestamp','Result'].map((heading)=><th key={heading} className="p-4">{heading}</th>)}</tr></thead><tbody>{rows.map((event)=><tr key={event.id} className="border-t border-slate-100"><td className="p-4 font-mono text-xs text-slate-500">{event.id}</td><td className="p-4"><p className="font-semibold">{event.actor}</p><p className="text-[10px] text-slate-400">{event.role}</p></td><td className="p-4 font-medium">{event.action}</td><td className="p-4">{event.module}</td><td className="p-4">{event.target}</td><td className="p-4 text-xs text-slate-500">{new Date(event.timestamp).toLocaleString()}</td><td className="p-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${event.result==='Success'?'bg-emerald-50 text-emerald-700':'bg-rose-50 text-rose-700'}`}>{event.result}</span>{event.details&&<p className="mt-1 max-w-[220px] text-[10px] text-slate-400">{event.details}</p>}</td></tr>)}</tbody></table>{rows.length===0&&<div className="p-12 text-center"><Activity className="mx-auto size-8 text-slate-300"/><p className="mt-2 text-sm font-semibold text-slate-600">No access-control events yet</p><p className="mt-1 text-xs text-slate-400">Saving a role's permission changes will create an event here.</p></div>}</div><div className="border-t bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><strong>{isAccessControlApiEnabled() ? 'Backend audit log:' : 'Demo storage:'}</strong> {isAccessControlApiEnabled() ? 'Events are read from the database-backed audit log.' : 'Events are stored in this browser localStorage. Production audit records should be written by the server.'}</div></section>
  <Link to="/admin/access-control/pages" className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"><ShieldCheck className="size-4"/>Browse registered pages</Link></main>;
}
