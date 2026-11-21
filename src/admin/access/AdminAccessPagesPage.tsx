import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, ShieldCheck, Download, ExternalLink, Activity } from 'lucide-react';
import { ADMIN_PAGE_REGISTRY, ADMIN_ROLES, getRolePermissions, getActiveAdminRole, setServerRolePermissions, type PermissionAction } from './adminAccess';
import { getAccessRolePermissions, isAccessControlApiEnabled } from './adminAccessApi';

const actions: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'export'];

export function AdminAccessPagesPage() {
  const [query, setQuery] = useState('');
  const [module, setModule] = useState('All modules');
  const role = getActiveAdminRole();
  const roleLabel = ADMIN_ROLES.find((item) => item.id === role)?.label ?? role;
  const [permissions, setPermissions] = useState(() => getRolePermissions(role));
  const [error, setError] = useState('');
  useEffect(() => {
    if (!isAccessControlApiEnabled()) {
      setPermissions(getRolePermissions(role));
      return;
    }
    setError('');
    getAccessRolePermissions(role).then((serverPermissions) => {
      setServerRolePermissions(role, serverPermissions);
      setPermissions(getRolePermissions(role));
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : 'Unable to load registered-page permissions.');
    });
  }, [role]);
  const modules = useMemo(() => Array.from(new Set(ADMIN_PAGE_REGISTRY.map((page) => page.module))).sort(), []);
  const rows = ADMIN_PAGE_REGISTRY.filter((page) => (module === 'All modules' || page.module === module) && `${page.label} ${page.path} ${page.section} ${page.module}`.toLowerCase().includes(query.toLowerCase()));
  function exportPages() {
    const blob = new Blob([JSON.stringify(rows.map((page) => ({ ...page, permissions: permissions[page.path] })), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'northbridge-registered-pages.json'; anchor.click(); URL.revokeObjectURL(url);
  }
  return <main className="space-y-5 pb-8 text-slate-900">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><Link to="/admin/access-control" className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-700"><ArrowLeft className="size-4"/>Back to Access Control</Link><div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-lime-50 text-emerald-700"><ShieldCheck className="size-7"/></span><div><p className="text-xs font-semibold text-slate-500">Security &amp; Governance / Access Control</p><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Registered <span className="text-lime-600">Pages</span></h1><p className="mt-1 text-sm text-slate-500">Browse every page in the admin registry and inspect the selected role's access.</p></div></div></div><button onClick={exportPages} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"><Download className="size-4"/>Export JSON</button></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Registered pages</p><p className="mt-1 text-2xl font-bold">{ADMIN_PAGE_REGISTRY.length}</p></div><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Modules</p><p className="mt-1 text-2xl font-bold">{modules.length}</p></div><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">Viewing permissions for</p><p className="mt-1 truncate text-lg font-bold">{roleLabel}</p></div></div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b p-4 md:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search page, route, module..." className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-lime-500"/></div><select value={module} onChange={(e)=>setModule(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option>All modules</option>{modules.map((name)=><option key={name}>{name}</option>)}</select></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="p-4">Page</th><th className="p-4">Module</th><th className="p-4">Route</th>{actions.map((action)=><th key={action} className="p-4 text-center">{action}</th>)}</tr></thead><tbody>{rows.map((page)=><tr key={page.path} className="border-t border-slate-100 hover:bg-lime-50/30"><td className="p-4"><p className="font-semibold">{page.label}</p><p className="mt-1 text-[10px] text-slate-400">{page.section}</p></td><td className="p-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{page.module}</span></td><td className="p-4"><span className="font-mono text-xs text-slate-500">{page.path}</span></td>{actions.map((action)=><td key={action} className="p-4 text-center"><span className={`inline-block size-2.5 rounded-full ${permissions[page.path]?.[action] ? 'bg-emerald-500' : 'bg-slate-200'}`} title={`${action}: ${permissions[page.path]?.[action] ? 'allowed' : 'denied'}`}/></td>)}</tr>)}</tbody></table>{rows.length===0&&<p className="p-10 text-center text-sm text-slate-500">No registered pages match your search.</p>}</div><div className="flex flex-col gap-2 border-t bg-slate-50 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>Showing {rows.length} of {ADMIN_PAGE_REGISTRY.length} registered pages</span><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-500"/>Allowed <span className="ml-2 size-2 rounded-full bg-slate-300"/>Denied</span></div></section>
    <div className="flex flex-wrap gap-3"><Link to="/admin/access-control" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"><ShieldCheck className="size-4"/>Manage permissions</Link><Link to="/admin/access-control/audit-log" className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"><Activity className="size-4"/>View audit log<ExternalLink className="size-3"/></Link></div>
  </main>;
}
