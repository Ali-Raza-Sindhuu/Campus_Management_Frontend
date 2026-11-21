import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Activity, Check, Plus, Search, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ADMIN_PAGE_REGISTRY, type PagePermissions, type PermissionAction } from './adminAccess';
import {
  createAccessGroup,
  getAccessGroupPermissions,
  getAccessGroups,
  isAccessControlApiEnabled,
  saveAccessGroupPermissions,
  type AccessControlGroup,
} from './adminAccessApi';

const actions: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'export'];
const actionLabels: Record<PermissionAction, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  export: 'Export',
};
const emptyPermissions = (): Record<string, PagePermissions> => Object.fromEntries(
  ADMIN_PAGE_REGISTRY.map((page) => [page.path, { view: false, create: false, edit: false, delete: false, export: false }]),
);

export function AdminAccessGroupsPage() {
  const [groups, setGroups] = useState<AccessControlGroup[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [permissions, setPermissions] = useState<Record<string, PagePermissions>>(emptyPermissions);
  const [query, setQuery] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function reloadGroups(preferredId?: number) {
    const loaded = await getAccessGroups();
    setGroups(loaded);
    const nextId = preferredId ?? selectedId ?? loaded[0]?.id ?? null;
    setSelectedId(loaded.some((group) => group.id === nextId) ? nextId : loaded[0]?.id ?? null);
    return loaded;
  }

  useEffect(() => {
    if (!isAccessControlApiEnabled()) {
      setLoading(false);
      setError('Group-based access control requires the backend Access Control API to be enabled.');
      return;
    }
    let active = true;
    getAccessGroups().then((loaded) => {
      if (!active) return;
      setGroups(loaded);
      setSelectedId(loaded[0]?.id ?? null);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load access groups.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (selectedId === null) {
      setPermissions(emptyPermissions());
      return;
    }
    let active = true;
    setError('');
    getAccessGroupPermissions(selectedId).then((loaded) => {
      if (active) setPermissions({ ...emptyPermissions(), ...loaded });
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load group permissions.');
    });
    return () => { active = false; };
  }, [selectedId]);

  const selectedGroup = groups.find((group) => group.id === selectedId) ?? null;
  const filteredPages = useMemo(
    () => ADMIN_PAGE_REGISTRY.filter((page) => `${page.label} ${page.module} ${page.path}`.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  const moduleNames = [...new Set(filteredPages.map((page) => page.module))];

  async function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const created = await createAccessGroup({ name: newGroupName, description: newGroupDescription || undefined });
      setNewGroupName('');
      setNewGroupDescription('');
      await reloadGroups(created.id);
      setNotice(`Group "${created.name}" created.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create access group.');
    }
  }

  function toggle(path: string, action: PermissionAction, checked: boolean) {
    setPermissions((current) => {
      const page = { ...(current[path] ?? emptyPermissions()[path]), [action]: checked };
      if (action === 'view' && !checked) {
        return { ...current, [path]: { view: false, create: false, edit: false, delete: false, export: false } };
      }
      if (action !== 'view' && checked) page.view = true;
      return { ...current, [path]: page };
    });
  }

  async function savePermissions() {
    if (!selectedGroup) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await saveAccessGroupPermissions(selectedGroup.id, permissions);
      setPermissions({ ...emptyPermissions(), ...saved });
      setNotice(`Permissions saved for ${selectedGroup.name}.`);
      await reloadGroups(selectedGroup.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save group permissions.');
    } finally {
      setSaving(false);
    }
  }

  return <main className="space-y-5 pb-8 text-slate-900">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-500"><ShieldCheck className="size-4" /> SECURITY &amp; GOVERNANCE / ACCESS CONTROL</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Groups &amp; Permissions</h1>
        <p className="mt-1 text-sm text-slate-500">Create groups, then grant page-level permissions to each group. Users can belong to multiple groups.</p>
      </div>
      <div className="flex gap-2">
        <Link to="/admin/access-control/users" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"><Users className="size-4" />Users</Link>
        <Link to="/admin/access-control/audit-log" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"><Activity className="size-4" />Audit log</Link>
      </div>
    </header>

    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

    <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-base font-bold">Create group</h2>
          <form onSubmit={submitGroup} className="space-y-3">
            <label className="block text-xs font-semibold">Group name
              <input required minLength={2} maxLength={120} value={newGroupName} onChange={(event) => setNewGroupName(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-emerald-600" placeholder="e.g. Admissions Review Team" />
            </label>
            <label className="block text-xs font-semibold">Description
              <textarea value={newGroupDescription} onChange={(event) => setNewGroupDescription(event.target.value)} rows={2} maxLength={2000} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-600" placeholder="Optional group purpose" />
            </label>
            <button type="submit" disabled={!isAccessControlApiEnabled()} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Plus className="size-4" />Create group</button>
          </form>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-3">
          <h2 className="px-2 py-2 text-sm font-bold">Access groups <span className="text-slate-400">({groups.length})</span></h2>
          {loading ? <p className="p-3 text-sm text-slate-500">Loading groups…</p> : groups.length === 0 ? <p className="p-3 text-sm text-slate-500">Create a group to begin.</p> : <div className="max-h-[520px] space-y-1 overflow-y-auto">
            {groups.map((group) => <button key={group.id} onClick={() => setSelectedId(group.id)} className={`w-full rounded-xl p-3 text-left ${selectedId === group.id ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'hover:bg-slate-50'}`}>
              <span className="flex items-center justify-between gap-2 text-sm font-semibold">{group.name}{group.isSystem && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">Migrated</span>}</span>
              <span className="mt-1 block text-xs text-slate-500">{group.memberCount} users · {group.permissionCount} permissions</span>
              {group.description && <span className="mt-1 block line-clamp-2 text-xs text-slate-400">{group.description}</span>}
            </button>)}
          </div>}
        </section>
      </aside>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div><h2 className="text-base font-bold">{selectedGroup?.name ?? 'Group permissions'}</h2><p className="mt-1 text-xs text-slate-500">Select permissions per registered page; edit/create/delete grants imply viewing that page.</p></div>
          <div className="flex gap-2">
            <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages…" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm sm:w-56" /></div>
            <button onClick={() => void savePermissions()} disabled={!selectedGroup || saving} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"><Check className="size-4" />{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
        <div className="max-h-[760px] overflow-auto">
          {moduleNames.map((module) => <div key={module}>
            <h3 className="sticky top-0 z-10 border-y border-slate-100 bg-slate-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-600">{module}</h3>
            {filteredPages.filter((page) => page.module === module).map((page) => <div key={page.path} className="grid grid-cols-[minmax(160px,1fr)_repeat(5,minmax(56px,72px))] items-center gap-2 border-b border-slate-100 px-4 py-3">
              <div className="min-w-0"><p className="truncate text-sm font-semibold">{page.label}</p><p className="truncate font-mono text-[10px] text-slate-400">{page.path}</p></div>
              {actions.map((action) => <label key={action} className="flex flex-col items-center gap-1 text-[10px] text-slate-500">
                <span>{actionLabels[action]}</span>
                <input aria-label={`${actionLabels[action]} ${page.label}`} type="checkbox" checked={Boolean(permissions[page.path]?.[action])} onChange={(event) => toggle(page.path, action, event.target.checked)} className="size-4 accent-emerald-700" />
              </label>)}
            </div>)}
          </div>)}
          {!loading && filteredPages.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No pages match your search.</p>}
        </div>
      </section>
    </div>
  </main>;
}
