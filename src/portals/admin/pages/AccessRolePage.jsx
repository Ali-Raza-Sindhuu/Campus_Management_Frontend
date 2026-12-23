import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Copy, Pencil, Trash2 } from 'lucide-react';
import { createRole, deleteRole, updateRole, useAccessMutation, usePermissions, useRole } from '@/features/access/api';
import { roleDates } from '@/features/access/components/AccessUi';
import { PermissionMatrix } from '@/features/access/components/PermissionMatrix';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, ConfirmDialog, Field, Input, PageHeader, QueryState, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A-962 Role — read a role, edit a custom one, or start a new one from a copy (`/roles/new?from=<id>`). */
export default function AccessRolePage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const creating = id === 'new';
  const source = useRole(creating ? search.get('from') : id);
  const permissions = usePermissions();
  const { data: me } = useMe();
  useDocumentTitle(creating ? 'New role' : source.data?.name ?? 'Role');
  const waiting = permissions.isLoading || !me || (source.isLoading && source.fetchStatus !== 'idle');
  return <QueryState query={source.error ? source : permissions} loading={waiting}>{!waiting && <RoleEditor key={`${id}-${source.data?.version}`} creating={creating} source={source.data} catalogue={permissions.data} me={me} />}</QueryState>;
}

function RoleEditor({ creating, source, catalogue, me }) {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(creating);
  const held = useMemo(() => (me.isSuperAdmin ? undefined : new Set(me.permissions)), [me]);
  const original = useMemo(() => new Set(source?.permissions ?? []), [source]);
  // A copy starts with only what this person may give away.
  const [selected, setSelected] = useState(() => new Set([...original].filter((code) => !creating || !held || held.has(code))));
  const [form, setForm] = useState({ name: creating ? (source ? `${source.name} (copy)` : '') : source.name, description: source?.description ?? '', status: source?.status ?? 'active' });
  const [removing, setRemoving] = useState(false);
  const save = useAccessMutation(creating ? createRole : updateRole); const remove = useAccessMutation(deleteRole);
  const errors = Object.fromEntries((save.error?.errors ?? []).map((error) => [error.path, error.message]));
  const added = [...selected].filter((code) => !original.has(code)).length; const removed = [...original].filter((code) => !selected.has(code)).length;
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const cancel = () => { if (creating) navigate('/admin/access/roles'); else { setSelected(new Set(original)); setForm({ name: source.name, description: source.description ?? '', status: source.status }); setEditing(false); } };
  const submit = () => save.mutate({ ...(creating ? {} : { id: source.id, version: source.version, status: form.status }), name: form.name, description: form.description, permissions: [...selected] }, {
    onSuccess: ({ data }) => { toast.success('Role saved'); if (creating) navigate(`/admin/access/roles/${data.id}`, { replace: true }); else setEditing(false); },
    onError: (error) => toast.error(error.message),
  });
  const people = source?.users?.length ?? 0;

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Roles', to: '/admin/access/roles' }, { label: creating ? 'New role' : source.name }]} title={creating ? 'New role' : source.name} badge={!creating && <span className="flex gap-1.5"><Badge>{source.isSystem ? 'System role' : 'Custom role'}</Badge>{source.status !== 'active' && <Badge intent="danger">Disabled</Badge>}</span>} description={!creating && !editing ? source.description : undefined}
        actions={editing ? <>
          {!creating && (added > 0 || removed > 0) && <span className="mr-1 text-[13px] text-ink-600">{[added && `${added} added`, removed && `${removed} removed`].filter(Boolean).join(', ')}</span>}
          <Button variant="secondary" onClick={cancel}>Cancel</Button><Button loading={save.isPending} disabled={!form.name.trim() || !selected.size} onClick={submit}>{creating ? 'Create role' : 'Save role'}</Button>
        </> : <>
          {!source.isSystem && hasPermission(me, 'access.roles.delete') && <Button variant="ghost" onClick={() => setRemoving(true)}><Trash2 className="size-4" />Delete</Button>}
          {hasPermission(me, 'access.roles.create') && <Button variant="secondary" onClick={() => navigate(`/admin/access/roles/new?from=${source.id}`)}><Copy className="size-4" />Copy</Button>}
          {!source.isSystem && hasPermission(me, 'access.roles.update') && <Button onClick={() => setEditing(true)}><Pencil className="size-4" />Edit role</Button>}
        </>} />

      {editing && (
        <div className="mb-6 grid gap-4 rounded-2xl border border-ink-200 bg-white p-5 shadow-xs md:grid-cols-[260px_minmax(0,1fr)_auto]">
          <Field label="Name" required error={errors.name}>{(field) => <Input {...field} value={form.name} onChange={set('name')} maxLength={120} />}</Field>
          <Field label="What this role is for" error={errors.description}>{(field) => <Input {...field} value={form.description} onChange={set('description')} maxLength={400} />}</Field>
          {!creating && <Field label="State">{(field) => <Select {...field} value={form.status} onChange={set('status')}><option value="active">In use</option><option value="disabled">Disabled</option></Select>}</Field>}
          {!creating && people > 0 && <p className="text-[13px] text-ink-600 md:col-span-3">{people === 1 ? '1 person has' : `${people} people have`} this role. Changes apply to them from their next click.</p>}
        </div>
      )}
      <PermissionMatrix catalogue={catalogue} value={selected} onChange={editing ? setSelected : undefined} held={held} compareWith={editing && !creating ? original : undefined} />

      {!creating && (
        <section className="mt-8">
          <h2 className="mb-3 text-[15px] font-semibold text-ink-900">People with this role</h2>
          {people ? <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{source.users.map((user) => <li key={`${user.id}-${user.scopeId ?? 0}`} className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white px-4 py-3"><span className="min-w-0"><Link to={`/admin/access/users/${user.id}`} className="block truncate font-medium text-ink-900 hover:text-brand-700">{user.fullName}</Link><span className="block text-[12.5px] text-ink-500">{roleDates(user)}</span></span>{(!user.inForce || user.status !== 'active') && <Badge intent="warning">Not in force</Badge>}</li>)}</ul>
            : <p className="text-[13.5px] text-ink-500">Nobody has it yet. Open a user to give it.</p>}
        </section>
      )}
      {!creating && <ConfirmDialog open={removing} onOpenChange={setRemoving} title={`Delete ${source.name}?`} description={people ? 'People still have this role. Give them another role first.' : 'The role is removed for good.'} confirmLabel="Delete role" loading={remove.isPending}
        onConfirm={() => remove.mutate(source.id, { onSuccess: () => { toast.success('Role deleted'); navigate('/admin/access/roles', { replace: true }); }, onError: (error) => { setRemoving(false); toast.error(error.message); } })} />}
    </div>
  );
}
