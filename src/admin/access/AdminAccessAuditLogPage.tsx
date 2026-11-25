import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowLeft, Download, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { getAccessAuditLog } from "./adminAccessApi";

export function AdminAccessAuditLogPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const audit = useQuery({
    queryKey: ["access-audit-log", query, page],
    queryFn: () => getAccessAuditLog(query, page, 25),
  });
  const records = audit.data?.items ?? [];
  const exportCsv = () => {
    const values = [["Event ID", "Actor", "Role", "Action", "Module", "Target", "Timestamp", "Result", "Details"],
      ...records.map((event) => [event.id, event.actor, event.role, event.action, event.module, event.target, event.timestamp, event.result, event.details ?? ""])];
    const csv = values.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "access-audit-log.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <main className="space-y-5 pb-8 text-slate-900">
    <header>
      <Link to="/admin/access-control" className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-500"><ArrowLeft className="size-4" />Back to Access Control</Link>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-lime-50 text-emerald-700"><Activity className="size-7" /></span><div><p className="text-xs font-semibold text-slate-500">Security &amp; Governance / Access Control</p><h1 className="text-2xl font-bold sm:text-3xl">Access Audit Log</h1><p className="mt-1 text-sm text-slate-500">Records are loaded from the backend audit endpoint.</p></div></div>
        <div className="flex gap-2"><button onClick={() => void audit.refetch()} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold"><RefreshCw className="size-4" />Refresh</button><button onClick={exportCsv} disabled={!records.length} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40"><Download className="size-4" />Export current page</button></div>
      </div>
    </header>
    {audit.isPending && <p className="rounded-xl border bg-white p-5 text-sm text-slate-500">Loading audit records…</p>}
    {audit.isError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{audit.error.message}</p>}
    {audit.isSuccess && <>
      <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Records on this page</p><p className="mt-1 text-2xl font-bold">{records.length}</p></div><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Total matching records</p><p className="mt-1 text-2xl font-bold">{audit.data.total}</p></div></div>
      <section className="overflow-hidden rounded-2xl border bg-white">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-3 size-4 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search actor, role, action or target…" className="h-10 w-full rounded-xl border pl-9 pr-3 text-sm" /></div></div>
        {records.length === 0 ? <div className="p-12 text-center"><ShieldCheck className="mx-auto size-8 text-slate-300" /><p className="mt-2 text-sm font-semibold">No access-control events found</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{["Event", "Actor / Role", "Action", "Module", "Target", "Timestamp", "Result"].map((item) => <th key={item} className="p-4">{item}</th>)}</tr></thead><tbody>{records.map((event) => <tr key={event.id} className="border-t"><td className="p-4 font-mono text-xs">{event.id}</td><td className="p-4"><p className="font-semibold">{event.actor}</p><p className="text-xs text-slate-400">{event.role}</p></td><td className="p-4">{event.action}</td><td className="p-4">{event.module}</td><td className="p-4">{event.target}</td><td className="p-4 text-xs">{new Date(event.timestamp).toLocaleString()}</td><td className="p-4">{event.result}</td></tr>)}</tbody></table></div>}
        <div className="flex items-center justify-between border-t p-3"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Previous</button><span className="text-xs text-slate-500">Page {page}</span><button disabled={records.length < 25 || page * 25 >= audit.data.total} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Next</button></div>
      </section>
    </>}
  </main>;
}
