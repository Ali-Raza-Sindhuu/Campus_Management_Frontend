import { useEffect, useMemo, useState } from 'react';
import { Check, LoaderCircle, Search } from 'lucide-react';
import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';

type Envelope<T> = { success: boolean; message?: string; data: T };
type Role = { id: number; name: string; permission_count: number; user_count: number };
type Permission = { id: number; code: string; name: string; description: string | null };
type RolePermissionResponse = { role: { id: number; name: string }; permissionCodes: string[] };

export function HrmsRolePermissionsPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [roleId, setRoleId] = useState('');
  const [roleName, setRoleName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiDataClient.get<Envelope<Role[]>>(endpoints.admin.hrAccessRoles),
      apiDataClient.get<Envelope<Permission[]>>(endpoints.admin.hrAccessPermissionCatalog),
    ]).then(([roleResponse, permissionResponse]) => {
      if (!roleResponse.data.success || !permissionResponse.data.success) throw new Error('The HR permissions API returned an unsuccessful response.');
      if (!active) return;
      setRoles(roleResponse.data.data);
      setPermissions(permissionResponse.data.data);
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load HR roles and permissions.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function loadRole(id: string) {
    setRoleId(id);
    setRoleName('');
    setSelected([]);
    setError('');
    setNotice('');
    if (!id) return;
    setLoading(true);
    try {
      const response = await apiDataClient.get<Envelope<RolePermissionResponse>>(endpoints.admin.hrAccessPermissions(id));
      if (!response.data.success) throw new Error(response.data.message || 'Unable to load the selected role permissions.');
      setRoleName(response.data.data.role.name);
      setSelected(response.data.data.permissionCodes);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load the selected role permissions.');
    } finally {
      setLoading(false);
    }
  }

  const visiblePermissions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? permissions.filter((permission) => `${permission.code} ${permission.name} ${permission.description ?? ''}`.toLowerCase().includes(query)) : permissions;
  }, [permissions, search]);

  function toggle(code: string) {
    setSelected((current) => current.includes(code) ? current.filter((value) => value !== code) : [...current, code]);
  }

  async function save() {
    if (!roleId || roleName === 'SUPER_ADMIN') return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await apiDataClient.put<Envelope<unknown>>(endpoints.admin.hrAccessPermissions(roleId), { permissionCodes: selected });
      if (!response.data.success) throw new Error(response.data.message || 'Unable to save these role permissions.');
      setNotice(response.data.message || 'Role permissions saved.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save these role permissions.');
    } finally {
      setSaving(false);
    }
  }

  return <main className="space-y-5 pb-8">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-primary">HRMS / Reports &amp; Settings</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">HR roles and permissions</h1><p className="mt-1 text-sm text-slate-500">Manage backend HR permissions by role. Super administrator permissions are protected.</p></header>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <label className="block text-xs font-semibold text-slate-600">Select HR role<select value={roleId} onChange={(event) => void loadRole(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm sm:max-w-md"><option value="">Choose a role…</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name} · {role.user_count} users · {role.permission_count} permissions</option>)}</select></label>
    </section>
    {roleId && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">{roleName || 'Role permissions'}</h2><p className="mt-1 text-xs text-slate-500">{selected.length} permissions selected</p></div><label className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search permissions" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm sm:w-64"/></label></div>
      <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-3">{visiblePermissions.map((permission)=><label key={permission.code} className={`flex gap-3 rounded-xl border p-3 ${selected.includes(permission.code)?'border-primary/30 bg-primary-soft/40':'border-slate-100'} ${roleName==='SUPER_ADMIN'?'opacity-60':''}`}><input type="checkbox" checked={selected.includes(permission.code)} disabled={roleName==='SUPER_ADMIN'||loading} onChange={()=>toggle(permission.code)} className="mt-0.5 size-4 rounded border-slate-300 accent-primary"/><span className="min-w-0"><span className="block text-xs font-semibold text-slate-800">{permission.name}</span><code className="mt-1 block break-all text-[10px] text-slate-500">{permission.code}</code>{permission.description&&<span className="mt-1 block text-[11px] leading-4 text-slate-500">{permission.description}</span>}</span></label>)}</div>
      <div className="flex justify-end border-t border-slate-100 p-4"><button type="button" disabled={saving||loading||roleName==='SUPER_ADMIN'} onClick={()=>void save()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving?<LoaderCircle className="size-4 animate-spin"/>:<Check className="size-4"/>}Save role permissions</button></div>
    </section>}
    {loading&&!roleId&&<p className="text-sm text-slate-500">Loading HR roles…</p>}
  </main>;
}
