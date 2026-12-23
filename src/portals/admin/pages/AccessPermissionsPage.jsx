import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { usePermissions, useRoles } from '@/features/access/api';
import { MODULES, moduleName, permissionText } from '@/features/access/words';
import { Badge, FilterSelect, PageHeader, QueryState, SearchInput } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';

/** A-963 Permissions — read-only: what each code allows and which roles hold it. Answers "who can do this?". */
export default function AccessPermissionsPage() {
  useDocumentTitle('Permissions');
  const permissions = usePermissions();
  const roles = useRoles();
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('');
  const [roleId, setRoleId] = useState('');
  const [open, setOpen] = useState({});
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = useMemo(() => (permissions.data ?? []).filter((row) => {
    const text = `${permissionText(row)} ${row.code} ${moduleName(row.module)}`.toLowerCase();
    return (!module || row.module === module) && (!roleId || row.roles.some((role) => String(role.id) === roleId)) && words.every((word) => text.includes(word));
  }), [permissions.data, module, roleId, search]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtering = Boolean(words.length || module || roleId);
  const groups = MODULES.map(([code, name]) => ({ code, name, rows: found.filter((row) => row.module === code) })).filter((group) => group.rows.length);
  return (
    <div>
      <PageHeader title="Permissions" description="Find out who can do what. The list comes from the software; to change who holds a permission, edit the role." />
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <SearchInput value={search} onChange={setSearch} placeholder="For example: approve refunds" />
        <FilterSelect label="Module" value={module} onChange={setModule} options={MODULES.map(([value, label]) => ({ value, label }))} />
        <FilterSelect label="Held by" value={roleId} onChange={setRoleId} allLabel="Any role" options={(roles.data ?? []).map((role) => ({ value: String(role.id), label: role.name }))} />
      </div>
      <QueryState query={permissions}>
        <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
          {groups.map((group) => {
            const shown = open[group.code] ?? filtering;
            return (
              <section key={group.code} className="border-b border-ink-100 last:border-b-0">
                <button type="button" aria-expanded={shown} onClick={() => setOpen({ ...open, [group.code]: !shown })} className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-ink-25">
                  <ChevronDown className={cn('size-4 text-ink-400 transition-transform', !shown && '-rotate-90')} aria-hidden="true" /><span className="flex-1 font-medium text-ink-900">{group.name}</span><span className="text-[13px] tabular-nums text-ink-500">{group.rows.length}</span>
                </button>
                {shown && <ul className="border-t border-ink-100 bg-ink-25/60">{group.rows.map((row) => {
                  // Super Admin holds everything, so naming it on every line says nothing.
                  const holders = row.roles.filter((role) => role.name !== 'Super Admin');
                  return <li key={row.id} className="grid gap-x-6 gap-y-1.5 border-b border-ink-100 px-5 py-3 last:border-b-0 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:pl-12"><span><span className="block text-[14px] text-ink-900">{permissionText(row)}</span><span className="block font-mono text-[12px] text-ink-500">{row.code}</span></span><span className="flex flex-wrap items-center gap-1.5">{holders.length ? holders.map((role) => <Link key={role.id} to={`/admin/access/roles/${role.id}`}><Badge className="hover:bg-ink-200">{role.name}</Badge></Link>) : <span className="text-[13px] text-ink-500">Super Admin only</span>}</span></li>;
                })}</ul>}
              </section>);
          })}
          {!groups.length && <p className="px-6 py-14 text-center text-sm text-ink-500">Nothing matches. Try one word, such as “refunds”.</p>}
        </div>
      </QueryState>
    </div>
  );
}
