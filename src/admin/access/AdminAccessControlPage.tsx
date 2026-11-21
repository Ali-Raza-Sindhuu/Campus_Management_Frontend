import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, BookOpen, Check, Download, Eye, FileText,
  GraduationCap, Layers3, LockKeyhole, Pencil, Plus, RotateCcw, Search, ShieldCheck,
  SlidersHorizontal, Trash2, Users, Wallet, X, Building2, Bus, BedDouble, BriefcaseBusiness,
  LayoutGrid, Network, List, GripVertical,
} from 'lucide-react';
import {
  ADMIN_PAGE_REGISTRY, ADMIN_ROLES, getRolePermissions, resetRolePermissions,
  saveRolePermissions, getActiveAdminRole, setServerRolePermissions, type AdminRole, type PagePermissions, type PermissionAction,
} from './adminAccess';
import { getAccessRolePermissions, isAccessControlApiEnabled, saveAccessRolePermissions } from './adminAccessApi';
import { AdminAccessGroupsPage } from './AdminAccessGroupsPage';

const actions: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'export'];
const actionLabels: Record<PermissionAction, string> = { view: 'View (Read)', create: 'Create', edit: 'Edit (Update)', delete: 'Delete', export: 'Export' };
const emptyPermission = (): PagePermissions => ({ view: false, create: false, edit: false, delete: false, export: false });
const moduleIcons: Record<string, typeof GraduationCap> = {
  'Academic Management': GraduationCap, 'SIS': Users, 'Admissions': FileText, 'Finance': Wallet,
  'HRMS': BriefcaseBusiness, 'Library': BookOpen, 'Hostel': BedDouble, 'Transport': Bus,
  'Campus Administration': Building2, 'Reports': Activity, 'System': ShieldCheck, 'Student Services': Users, 'Workspace': LayoutGrid,
};

function LegacyAdminAccessControlPage() {
  const [role, setRole] = useState<AdminRole>(() => getActiveAdminRole());
  const [query, setQuery] = useState('');
  const [permissions, setPermissions] = useState<Record<string, PagePermissions>>(() => getRolePermissions('SUPER_ADMIN'));
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedModule, setSelectedModule] = useState('Academic Management');
  const [view, setView] = useState<'graph' | 'list'>('graph');
  const [tab, setTab] = useState<'permissions' | 'pages' | 'settings'>('permissions');
  const [draggingModule, setDraggingModule] = useState('');

  useEffect(() => {
    setLoadError('');
    setPermissions(getRolePermissions(role));
    setSaved(false);
    setNotice('');
    if (isAccessControlApiEnabled()) {
      getAccessRolePermissions(role).then((serverPermissions) => {
        setServerRolePermissions(role, serverPermissions);
        setPermissions(getRolePermissions(role));
      }).catch((error: unknown) => {
        setLoadError(error instanceof Error ? error.message : 'Unable to load role permissions.');
      });
    }

  }, [role]);

  const modules = useMemo(() => Array.from(new Set(ADMIN_PAGE_REGISTRY.map((page) => page.module))).sort(), []);
  const selectedRole = ADMIN_ROLES.find((item) => item.id === role)!;
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const visibleCount = Object.values(permissions).filter((permission) => permission.view).length;
  const grantedActions = Object.values(permissions).reduce((sum, permission) => sum + actions.filter((action) => permission[action]).length, 0);
  const modulePages = ADMIN_PAGE_REGISTRY.filter((page) => page.module === selectedModule);
  const filteredRoles = ADMIN_ROLES.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  const moduleSummary = modules.map((name) => {
    const pages = ADMIN_PAGE_REGISTRY.filter((page) => page.module === name);
    const granted = pages.filter((page) => permissions[page.path]?.view || isSuperAdmin).length;
    return { name, pages: pages.length, granted };
  });
  const selectedModuleGranted = modulePages.filter((page) => isSuperAdmin || permissions[page.path]?.view).length;

  function updatePermission(path: string, action: PermissionAction, value: boolean) {
    if (isSuperAdmin) return;
    setPermissions((current) => {
      const next = { ...emptyPermission(), ...current[path] };
      next[action] = value;
      if (action !== 'view' && value) next.view = true;
      if (action === 'view' && !value) return { ...current, [path]: emptyPermission() };
      return { ...current, [path]: next };
    });
    setSaved(false);
    setNotice('');
  }

  function applyModulePreset(module: string, mode: 'full' | 'read' | 'none') {
    if (isSuperAdmin) return;
    setPermissions((current) => {
      const next = { ...current };
      ADMIN_PAGE_REGISTRY.filter((page) => page.module === module).forEach((page) => {
        next[page.path] = mode === 'full' ? { view: true, create: true, edit: true, delete: true, export: true } : mode === 'read' ? { view: true, create: false, edit: false, delete: false, export: true } : emptyPermission();
      });
      return next;
    });
    setSaved(false);
    setNotice(`${module} permissions updated. Save changes to apply them.`);
  }

  async function save() {
    if (isSuperAdmin) return;
    setSaving(true);
    setLoadError('');
    try {
      if (isAccessControlApiEnabled()) {
        const savedPermissions = await saveAccessRolePermissions(role, permissions);
        setServerRolePermissions(role, savedPermissions);
        window.dispatchEvent(new CustomEvent('northbridge-permissions-changed', { detail: { role } }));
      } else {
        saveRolePermissions(role, permissions);
      }
      setSaved(true);
      setNotice(`Permissions for ${selectedRole.label} have been saved ${isAccessControlApiEnabled() ? 'to the backend' : 'in this browser'}.`);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to save role permissions.');
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (isSuperAdmin) return;
    const defaults = resetRolePermissions(role);
    setPermissions(defaults);
    if (isAccessControlApiEnabled()) {
      setSaving(true);
      try {
        const savedPermissions = await saveAccessRolePermissions(role, defaults);
        setServerRolePermissions(role, savedPermissions);
        window.dispatchEvent(new CustomEvent('northbridge-permissions-changed', { detail: { role } }));
        setSaved(true);
        setNotice(`Default permissions restored for ${selectedRole.label}.`);
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'Unable to restore default permissions.');
      } finally {
        setSaving(false);
      }
      return;
    }
    setSaved(true);
    setNotice(`Default permissions restored for ${selectedRole.label}.`);
  }

  function exportMatrix() {
    const payload = { role, roleLabel: selectedRole.label, exportedAt: new Date().toISOString(), permissions };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `northbridge-${role.toLowerCase()}-permissions.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function grantDroppedModule(module: string) {
    setSelectedModule(module);
    if (!isSuperAdmin) applyModulePreset(module, 'full');
  }

  return (
    <main className="space-y-5 pb-8 text-slate-900">
      <header className="flex flex-col justify-between gap-4 2xl:flex-row 2xl:items-center">
        <div className="flex items-start gap-3">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime-50 text-emerald-700"><ShieldCheck className="size-7" /></div>
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-500">Security &amp; Governance <span className="px-1 text-slate-300">/</span> Access Control</div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Access <span className="text-lime-600">Control</span></h1>
            <p className="mt-1 max-w-xl text-sm text-slate-500">Manage roles, permissions and access to university modules with a visual builder.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 2xl:min-w-[620px]">
          <Metric icon={<Users />} label="Roles" value={ADMIN_ROLES.length.toString()} />
          <Metric icon={<FileText />} label="Registered pages" value={ADMIN_PAGE_REGISTRY.length.toString()} />
          <Metric icon={<LockKeyhole />} label="Granted permissions" value={grantedActions.toString()} />
          <Metric icon={<ShieldCheck />} label="Pages with access" value={`${visibleCount} / ${ADMIN_PAGE_REGISTRY.length}`} />
        </div>
      </header>

      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-3 xl:flex-row xl:items-center">
        <div className="flex flex-wrap items-center gap-1">
          <button className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm"><Network className="size-4" />Visual Builder <span className="rounded-full bg-lime-300 px-2 py-0.5 text-[10px] font-bold text-emerald-950">New</span></button>
          <button onClick={() => setView('list')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${view === 'list' ? 'bg-lime-50 text-emerald-800' : 'text-slate-500 hover:bg-slate-100'}`}><SlidersHorizontal className="size-4" />Permission Matrix</button>
          <button onClick={() => setView('graph')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${view === 'graph' ? 'bg-lime-50 text-emerald-800' : 'text-slate-500 hover:bg-slate-100'}`}><Users className="size-4" />Roles</button>
          <Link to="/admin/access-control/pages" className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-lime-50 hover:text-emerald-800"><ShieldCheck className="size-4" />Pages</Link>
          <Link to="/admin/access-control/audit-log" className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-lime-50 hover:text-emerald-800"><Activity className="size-4" />Audit Log</Link>
        </div>
        {loadError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</p>}
        <div className="flex flex-wrap gap-2">
          <button onClick={exportMatrix} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="size-4" />Export JSON</button>
          <button onClick={reset} disabled={isSuperAdmin} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><RotateCcw className="size-4" />Reset defaults</button>
          <button onClick={() => void save()} disabled={isSuperAdmin || saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-40"><Check className="size-4" />{saving ? 'Saving…' : 'Save Changes'}</button>
        </div>
      </div>

      <section className="grid min-h-[650px] gap-3 2xl:grid-cols-[minmax(245px,.82fr)_minmax(430px,1.9fr)_minmax(280px,.95fr)]">
        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between"><h2 className="font-bold">Roles <span className="text-slate-400">({ADMIN_ROLES.length})</span></h2><button className="grid size-8 place-items-center rounded-lg bg-emerald-700 text-white" title="Add role"><Plus className="size-5" /></button></div>
            <div className="relative mt-3"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search role..." className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-lime-500 focus:ring-4 focus:ring-lime-50" /></div>
          </div>
          <div className="max-h-[570px] space-y-1 overflow-y-auto p-2">
            {filteredRoles.map((item) => {
              const active = role === item.id;
              const Icon = item.id === 'SUPER_ADMIN' ? ShieldCheck : Users;
              const count = item.id === 'SUPER_ADMIN' ? ADMIN_PAGE_REGISTRY.length : ADMIN_PAGE_REGISTRY.filter((page) => getRolePermissions(item.id)[page.path]?.view).length;
              return <button key={item.id} onClick={() => setRole(item.id)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${active ? 'bg-lime-100/80 ring-1 ring-lime-200' : 'hover:bg-slate-50'}`}>
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${active ? 'bg-lime-200 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}><Icon className="size-4" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{item.label}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{item.id === 'SUPER_ADMIN' ? 'Full system access' : item.description}</span></span>
                <span className="rounded-lg bg-white/80 px-2 py-1 text-[10px] font-bold text-slate-600">{count}</span><GripVertical className="size-3.5 text-slate-300 opacity-0 group-hover:opacity-100" />
              </button>;
            })}
          </div>
          <div className="border-t border-slate-100 p-3"><div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Plus className="size-4" />Add New Role</div></div>
        </aside>

        <section className="relative min-h-[650px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4">
            <div><h2 className="font-bold">Permission Builder</h2><p className="mt-1 text-xs text-slate-500">Drag a module onto the canvas or select a node to configure access.</p></div>
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1"><button onClick={() => setView('graph')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${view === 'graph' ? 'bg-lime-100 text-emerald-800 shadow-sm' : 'text-slate-500'}`}><Network className="size-3.5" />Graph View</button><button onClick={() => setView('list')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${view === 'list' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}><List className="size-3.5" />List View</button></div>
          </div>
          {view === 'graph' ? <div className="relative min-h-[590px] overflow-hidden bg-[radial-gradient(#dce5e0_0.8px,transparent_0.8px)] [background-size:16px_16px] p-5 sm:p-7">
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 760 590" preserveAspectRatio="none" aria-hidden="true">
              {moduleSummary.slice(0, 8).map((item, index) => <path key={item.name} d={`M 245 285 C 360 285, 340 ${70 + index * 65}, 470 ${70 + index * 65}`} fill="none" stroke={item.granted > 0 ? '#16a34a' : '#cbd5e1'} strokeWidth="2" strokeLinecap="round" opacity={item.granted > 0 ? '.9' : '.7'} />)}
            </svg>
            <div className="relative z-10 grid min-h-[540px] grid-cols-1 items-center gap-8 md:grid-cols-[minmax(170px,.8fr)_minmax(210px,1fr)] md:gap-12">
              <div className="flex flex-col items-center gap-4">
                <div className="w-full max-w-[230px] rounded-2xl border border-lime-400 bg-white p-4 shadow-[0_8px_25px_rgba(132,204,22,.16)] ring-4 ring-lime-50">
                  <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-lime-100 text-emerald-700"><ShieldCheck className="size-6" /></span><span className="min-w-0"><strong className="block text-sm">{selectedRole.label}</strong><span className="text-[11px] text-slate-500">{isSuperAdmin ? 'All Modules' : 'Selected role'}</span></span></div>
                </div>
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 px-5 py-4 text-center text-xs text-slate-500"><Plus className="mx-auto mb-1 size-5 text-slate-700" />Drag a module here<br />to grant access</div>
              </div>
              <div className="space-y-2.5">
                {moduleSummary.slice(0, 8).map((item) => {
                  const Icon = moduleIcons[item.name] ?? Layers3;
                  const active = selectedModule === item.name;
                  const granted = isSuperAdmin || item.granted > 0;
                  return <button key={item.name} draggable onDragStart={() => setDraggingModule(item.name)} onDragEnd={() => setDraggingModule('')} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); grantDroppedModule(draggingModule || item.name); setDraggingModule(''); }} onClick={() => { setSelectedModule(item.name); setTab('permissions'); }} className={`group flex w-full items-center gap-3 rounded-xl border bg-white px-3 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${active ? 'border-lime-400 bg-lime-50/60 ring-2 ring-lime-100' : 'border-slate-200'} ${draggingModule === item.name ? 'opacity-50' : ''}`}>
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${granted ? 'bg-lime-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}><Icon className="size-5" /></span><span className="min-w-0 flex-1"><strong className="block truncate text-xs">{item.name}</strong><span className="text-[10px] text-slate-500">{item.pages} pages</span></span><span className={`grid size-5 place-items-center rounded-full ${granted ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{granted && <Check className="size-3.5" />}</span><GripVertical className="size-4 text-slate-300" />
                  </button>;
                })}
              </div>
            </div>
            <div className="absolute bottom-4 left-4 hidden rounded-lg border border-slate-200 bg-white/90 px-3 py-2 text-[10px] text-slate-400 md:block">Drag module nodes to the canvas to grant full access</div>
          </div> : <div className="max-h-[590px] overflow-auto p-4"><div className="mb-3 flex items-center gap-2"><Search className="size-4 text-slate-400" /><span className="text-xs text-slate-500">Select a module to edit its page permissions</span></div>{moduleSummary.map((item) => <button key={item.name} onClick={() => setSelectedModule(item.name)} className={`mb-2 flex w-full items-center justify-between rounded-xl border p-3 text-left ${selectedModule === item.name ? 'border-lime-400 bg-lime-50' : 'border-slate-200'}`}><span className="text-sm font-semibold">{item.name}</span><span className="text-xs text-slate-500">{item.granted}/{item.pages} pages</span></button>)}</div>}
        </section>

        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-lime-50 text-emerald-700"><GraduationCap className="size-5" /></span><div><h2 className="text-sm font-bold">Module Permissions</h2><p className="text-[11px] text-slate-500">{selectedModule}</p></div></div><button onClick={() => setSelectedModule('Academic Management')} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" title="Reset selected module"><X className="size-4" /></button></div>
          <div className="grid grid-cols-3 border-b border-slate-100 px-3 pt-2"><button onClick={() => setTab('permissions')} className={`border-b-2 py-3 text-xs font-semibold ${tab === 'permissions' ? 'border-lime-500 text-slate-900' : 'border-transparent text-slate-500'}`}>Permissions</button><button onClick={() => setTab('pages')} className={`border-b-2 py-3 text-xs font-semibold ${tab === 'pages' ? 'border-lime-500 text-slate-900' : 'border-transparent text-slate-500'}`}>Pages ({modulePages.length})</button><button onClick={() => setTab('settings')} className={`border-b-2 py-3 text-xs font-semibold ${tab === 'settings' ? 'border-lime-500 text-slate-900' : 'border-transparent text-slate-500'}`}>Settings</button></div>
          <div className="p-4">
            {tab === 'permissions' && <>
              <div className="mb-4"><h3 className="text-xs font-bold">Access Level</h3><div className="mt-3 grid grid-cols-3 overflow-hidden rounded-xl border border-slate-200">{([{ label: 'None', mode: 'none' as const, icon: LockKeyhole }, { label: 'Read Only', mode: 'read' as const, icon: Eye }, { label: 'Full Access', mode: 'full' as const, icon: ShieldCheck }]).map(({ label, mode, icon: Icon }) => <button key={mode} disabled={isSuperAdmin} onClick={() => applyModulePreset(selectedModule, mode)} className={`flex flex-col items-center gap-1 border-r border-slate-200 px-1 py-3 last:border-0 disabled:cursor-not-allowed ${!isSuperAdmin && (mode === 'full' ? modulePages.every((page) => actions.every((action) => permissions[page.path]?.[action])) : mode === 'none' ? modulePages.every((page) => !actions.some((action) => permissions[page.path]?.[action])) : modulePages.every((page) => permissions[page.path]?.view && !permissions[page.path]?.create && !permissions[page.path]?.edit && !permissions[page.path]?.delete)) ? 'bg-lime-50 text-emerald-800 ring-1 ring-inset ring-lime-400' : 'text-slate-500 hover:bg-slate-50'}`}><Icon className="size-4" /><span className="text-[10px] font-semibold">{label}</span></button>)}</div></div>
              <div className="border-t border-slate-100 pt-4"><h3 className="text-xs font-bold">Fine-grained Permissions</h3><div className="mt-2 space-y-1">{actions.map((action) => { const Icon = action === 'view' ? Eye : action === 'create' ? Plus : action === 'edit' ? Pencil : action === 'delete' ? Trash2 : Download; const enabled = isSuperAdmin || (modulePages.length > 0 && modulePages.every((page) => permissions[page.path]?.[action])); return <div key={action} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-slate-50"><span className="grid size-9 place-items-center rounded-xl bg-slate-50 text-slate-700"><Icon className="size-4" /></span><span className="min-w-0 flex-1"><strong className="block text-xs">{actionLabels[action]}</strong><span className="text-[10px] text-slate-500">{action === 'view' ? 'Access and view module data' : action === 'create' ? 'Add new records' : action === 'edit' ? 'Modify existing records' : action === 'delete' ? 'Remove records' : 'Download and export data'}</span></span><button role="switch" aria-checked={enabled} disabled={isSuperAdmin} onClick={() => modulePages.forEach((page) => updatePermission(page.path, action, !enabled))} className={`relative h-5 w-9 rounded-full transition disabled:cursor-not-allowed ${enabled ? 'bg-green-600' : 'bg-slate-300'}`}><span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${enabled ? 'left-[18px]' : 'left-0.5'}`} /></button></div>; })}</div></div>
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-5 text-slate-600"><span className="font-bold text-emerald-700">{selectedModuleGranted} of {modulePages.length} pages</span> currently have view access for this role.</div>
            </>}
            {tab === 'pages' && <div className="max-h-[510px] space-y-2 overflow-auto">{modulePages.map((page) => { const current = permissions[page.path] ?? emptyPermission(); return <button key={page.path} onClick={() => setNotice(`${page.label}: ${actions.filter((action) => isSuperAdmin || current[action]).join(', ') || 'No permissions'}`)} className="w-full rounded-xl border border-slate-100 p-3 text-left hover:border-lime-200 hover:bg-lime-50/40"><span className="block text-xs font-semibold">{page.label}</span><span className="mt-1 block truncate text-[10px] text-slate-400">{page.path}</span><span className="mt-2 flex flex-wrap gap-1">{actions.map((action) => <span key={action} className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${isSuperAdmin || current[action] ? 'bg-lime-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>{actionLabels[action].split(' ')[0]}</span>)}</span></button>; })}</div>}
            {tab === 'settings' && <div className="space-y-4"><div><h3 className="text-xs font-bold">Role settings</h3><p className="mt-1 text-xs leading-5 text-slate-500">{selectedRole.description}</p></div><label className="block text-xs font-semibold text-slate-600">Selected role<select value={role} onChange={(event) => setRole(event.target.value as AdminRole)} className="mt-2 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-lime-500">{ADMIN_ROLES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><div className="rounded-xl bg-amber-50 p-3 text-[11px] leading-5 text-amber-900">{isAccessControlApiEnabled() ? 'Role page permissions are persisted by the backend. Protected API routes must enforce the matching permissions.' : 'Demo permissions are stored in this browser. Backend APIs must independently enforce authorization.'}</div></div>}
            {isSuperAdmin && <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[10px] leading-4 text-slate-500">Super Administrator has full access and cannot be modified here.</p>}
            {notice && <p role="status" className="mt-3 rounded-lg bg-lime-50 px-3 py-2 text-[10px] leading-4 text-emerald-800">{notice}</p>}
            {saved && <p className="mt-2 text-[10px] font-semibold text-emerald-700"><Check className="mr-1 inline size-3" />Saved successfully</p>}
            <button onClick={() => void save()} disabled={isSuperAdmin || saving} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"><Check className="size-4" />Save Permissions</button>
          </div>
        </aside>
      </section>
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><strong>Authorization note:</strong> {isAccessControlApiEnabled() ? 'The matrix is stored on the backend, but page-level permissions must still be enforced on each protected API route.' : 'This demo stores permissions in browser localStorage. Backend APIs must independently enforce authorization.'}</div>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"><div className="flex items-center gap-2 text-slate-500"><span className="grid size-8 place-items-center rounded-xl bg-lime-50 text-emerald-700">{icon}</span><span className="text-[10px] font-medium sm:text-xs">{label}</span></div><p className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{value}</p></div>;
}

export function AdminAccessControlPage() {
  return isAccessControlApiEnabled() ? <AdminAccessGroupsPage /> : <LegacyAdminAccessControlPage />;
}
