import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { usePermissions, useRoles } from '@/features/access/api';
import { MODULES } from '@/features/access/words';
import { CoverageStrip } from '@/features/access/components/AccessUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, PageHeader, QueryState } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A-962 Roles — docs/13 §14.0, SE6–SE8. */
export default function AccessRolesPage() {
  useDocumentTitle('Roles');
  const { data: me } = useMe();
  const roles = useRoles();
  const permissions = usePermissions();
  const totals = useMemo(() => MODULES.map(([code, name]) => [code, name, (permissions.data ?? []).filter((row) => row.module === code).length]).filter(([, , total]) => total), [permissions.data]);
  const custom = (roles.data ?? []).filter((role) => !role.isSystem); const system = (roles.data ?? []).filter((role) => role.isSystem);
  return (
    <div>
      <PageHeader title="Roles" description="A role is a set of permissions you give to people. System roles come with the software; make a custom role when none of them fits."
        actions={hasPermission(me, 'access.roles.create') && <Button asChild><Link to="/admin/access/roles/new"><Plus className="size-4" />New role</Link></Button>} />
      <QueryState query={roles} loading={roles.isLoading || permissions.isLoading}>
        <RoleTable title="Custom roles" roles={custom} totals={totals} empty="No custom roles yet. Start from a system role: open it and choose Copy." />
        <RoleTable title="System roles" roles={system} totals={totals} className="mt-8" />
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-ink-500">Each bar is one module, {totals[0]?.[1]} to {totals.at(-1)?.[1]}.{[['bg-ink-100', 'No access'], ['bg-brand-200', 'A little'], ['bg-brand-400', 'Most'], ['bg-brand-700', 'All']].map(([tone, label]) => <span key={label} className="inline-flex items-center gap-1.5"><span className={`h-3.5 w-2 rounded-[2px] ${tone}`} />{label}</span>)}</p>
      </QueryState>
    </div>
  );
}

function RoleTable({ title, roles, totals, empty, className }) {
  const navigate = useNavigate();
  return (
    <section className={className}>
      <h2 className="mb-3 text-[15px] font-semibold text-ink-900">{title}</h2>
      {!roles.length ? <p className="rounded-2xl border border-dashed border-ink-300 px-6 py-8 text-center text-[13.5px] text-ink-500">{empty}</p> : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
          {roles.map((role) => (
            <li key={role.id} onClick={() => navigate(`/admin/access/roles/${role.id}`)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 px-5 py-3.5 transition hover:bg-ink-25 lg:grid-cols-[minmax(0,1fr)_auto_120px_80px]">
              <span className="min-w-0"><Link to={`/admin/access/roles/${role.id}`} onClick={(event) => event.stopPropagation()} className="font-medium text-ink-900 hover:text-brand-700">{role.name}</Link>{role.status !== 'active' && <Badge className="ml-2">Disabled</Badge>}<span className="block truncate text-[13px] text-ink-500">{role.description}</span></span>
              <span className="hidden lg:block"><CoverageStrip modules={role.modules} totals={totals} /></span>
              <span className="hidden text-right text-[13px] tabular-nums text-ink-600 lg:block">{role.permissionCount} permissions</span>
              <span className={`text-right text-[13px] tabular-nums ${role.userCount ? 'font-medium text-ink-900' : 'text-ink-400'}`}>{role.userCount === 1 ? '1 person' : `${role.userCount} people`}</span>
            </li>))}
        </ul>)}
    </section>
  );
}
