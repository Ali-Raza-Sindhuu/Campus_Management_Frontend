import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Search, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ADMIN_PAGE_REGISTRY, getActiveAdminRole, getRolePermissions } from '@/admin/access/adminAccess';
import { downloadPageReportCsv, downloadReportCatalogCsv, getPageReportRows } from '../reportRegistry';

export function AdminReportsPage({ initialModule = 'All' }: { initialModule?: string }) {
  const [search, setSearch] = useState('');
  const [module, setModule] = useState(initialModule);
  useEffect(() => setModule(initialModule), [initialModule]);
  const [searchParams] = useSearchParams();
  const selectedPath = searchParams.get('path');
  const selected = selectedPath
    ? ADMIN_PAGE_REGISTRY.find((page) => page.path === selectedPath)
      ?? ADMIN_PAGE_REGISTRY.filter((page) => selectedPath.startsWith(`${page.path}/`)).sort((a, b) => b.path.length - a.path.length)[0]
    : undefined;
  const role = getActiveAdminRole();
  const rolePermissions = useMemo(() => getRolePermissions(role), [role]);
  const permissions = selected ? rolePermissions[selected.path] : undefined;
  const canExportCatalog = rolePermissions['/admin/reports']?.export ?? false;
  const rows = selected ? getPageReportRows(selected.path) : [];
  const modules = ['All', ...Array.from(new Set(ADMIN_PAGE_REGISTRY.map((page) => page.module))).sort()];
  const reports = useMemo(() => ADMIN_PAGE_REGISTRY.filter((page) =>
    rolePermissions[page.path]?.view
    && (module === 'All' || page.module === module)
    && `${page.label} ${page.module} ${page.path}`.toLowerCase().includes(search.toLowerCase()),
  ), [module, search, rolePermissions]);

  if (selected && !permissions?.view) {
    return <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center"><ShieldCheck className="mx-auto size-8 text-rose-600" /><h1 className="mt-3 text-lg font-bold text-slate-900">Report access restricted</h1><p className="mt-1 text-sm text-slate-500">Your current role cannot view reports for this page.</p><Link to="/admin/reports" className="mt-4 inline-flex rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white">Back to reports</Link></div>;
  }

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">{selected.module} report</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{selected.label}</h1><p className="mt-1 text-sm text-slate-500">Page-level reporting and access coverage for <code>{selected.path}</code>.</p></div>
          <div className="flex flex-wrap gap-2"><Link to="/admin/reports" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">All reports</Link><button type="button" onClick={() => downloadPageReportCsv(selected.path)} disabled={!permissions?.export} className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"><Download className="size-4" />Export CSV</button></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Report rows</p><p className="mt-2 text-3xl font-bold text-slate-900">{rows.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Current role</p><p className="mt-2 text-lg font-bold text-slate-900">{role.replaceAll('_',' ')}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Page access</p><p className="mt-2 text-lg font-bold text-slate-900">{permissions?.view ? 'Granted' : 'Restricted'}</p></div>
        </div>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 border-b border-slate-100 p-4"><FileSpreadsheet className="size-4 text-sky-700" /><div><h2 className="text-sm font-bold text-slate-900">Page report data</h2><p className="mt-0.5 text-xs text-slate-500">Illustrative rows for frontend reporting and export verification.</p></div></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{['Record ID','Page','Module','Status','Updated','Source'].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={row.recordId}><td className="px-4 py-3 font-mono text-xs">{row.recordId}</td><td className="px-4 py-3">{row.page}</td><td className="px-4 py-3">{row.module}</td><td className="px-4 py-3">{row.status}</td><td className="px-4 py-3">{row.updated}</td><td className="px-4 py-3 text-xs text-slate-500">{row.source}</td></tr>)}</tbody></table></div>
        </section>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">This report currently uses static demonstration rows. It verifies page-level report navigation, permissions and CSV export. It is not an official operational report until connected to the relevant local demo datasets.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">University administration</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Reports & Insights</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">A report entry is available for every registered Admin Panel page, including HRMS screens. Reports use static demo records in this frontend phase.</p></div>
        <button type="button" onClick={downloadReportCatalogCsv} disabled={!canExportCatalog} className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"><Download className="size-4" />Export report catalog</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-slate-500"><BarChart3 className="size-4" /><span className="text-xs">Available page reports</span></div><p className="mt-2 text-3xl font-bold text-slate-900">{ADMIN_PAGE_REGISTRY.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-slate-500"><ShieldCheck className="size-4" /><span className="text-xs">Current role</span></div><p className="mt-2 text-lg font-bold text-slate-900">{role.replaceAll('_',' ')}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-slate-500"><FileSpreadsheet className="size-4" /><span className="text-xs">Modules covered</span></div><p className="mt-2 text-3xl font-bold text-slate-900">{modules.length - 1}</p></div>
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search any Admin Panel page..." className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-sky-400" /></div>
        <select value={module} onChange={(event) => setModule(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm">{modules.map((item) => <option key={item}>{item}</option>)}</select>
        <span className="self-center text-xs text-slate-500">{reports.length} reports</span>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((report) => {
          const permission = getRolePermissions(role)[report.path];
          return <article key={report.path} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sky-700">{report.module}</span><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${permission?.view ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{permission?.view ? 'View allowed' : 'Restricted'}</span></div>
            <h2 className="mt-3 text-sm font-bold text-slate-900">{report.label}</h2>
            <p className="mt-1 break-all text-[10px] text-slate-400">{report.path}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-5"><Link to={`/admin/reports?path=${encodeURIComponent(report.path)}`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Open report</Link><Link to={report.path} className="text-xs font-semibold text-sky-700 hover:underline">Open page</Link></div>
          </article>;
        })}
      </div>
      {reports.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No pages match this filter.</p>}
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">Reports are frontend demonstration outputs. The report catalog covers every registered Admin navigation page and HRMS screen, but its sample rows must be replaced with actual page datasets before production use.</p>
    </div>
  );
}
