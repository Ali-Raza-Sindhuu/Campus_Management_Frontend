import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, Plus, UserRound, Users } from 'lucide-react';
import { createUser, useAccessMutation, useRoles, useUserCounts, useUsers } from '@/features/access/api';
import { ago } from '@/features/access/words';
import { AccountState, PersonCell, RoleChips, TemporaryPasswordDialog } from '@/features/access/components/AccessUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Drawer, EmptyState, Field, FilterSelect, Input, PageHeader, SearchInput, Select, TableToolbar } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDateTime, formatNumber } from '@/shared/lib/format';

const KINDS = [['', 'All accounts', 'total'], ['staff', 'With a role', 'staff'], ['employees', 'Employees', 'employees'], ['students', 'Students', 'students']];
const STATES = [['active', 'Active'], ['locked', 'Locked'], ['disabled', 'Disabled'], ['temporary', 'Temporary password'], ['never', 'Never signed in']];

/** A-961 Users — docs/13 §14.0, SE1–SE5. */
export default function AccessUsersPage() {
  useDocumentTitle('Users');
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [params, setParams, active] = useListParams({ page: 1, pageSize: 20, q: '', kind: '', state: '', roleId: '', sort: 'name' });
  const users = useUsers(params);
  const counts = useUserCounts();
  const roles = useRoles(hasPermission(me, 'access.roles.view'));
  const [adding, setAdding] = useState(false);
  const [password, setPassword] = useState(null);

  return (
    <div>
      <PageHeader title="Users" description="Every account that can sign in. Open one to change its roles, reset the password or stop its access."
        actions={hasPermission(me, 'access.users.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New user</Button>} />
      <TableCard>
        <div className="flex gap-1 overflow-x-auto border-b border-ink-200 px-3 pt-2" role="group" aria-label="Account type">
          {KINDS.map(([value, label, key]) => (
            <button key={key} type="button" aria-pressed={params.kind === value} onClick={() => setParams({ kind: value })}
              className={cn('flex shrink-0 items-baseline gap-2 border-b-2 px-3 pb-3 pt-2 text-sm transition', params.kind === value ? 'border-brand-600 font-semibold text-brand-700' : 'border-transparent text-ink-600 hover:text-ink-900')}>
              {label}<span className="text-[12.5px] tabular-nums text-ink-500">{counts.data ? formatNumber(counts.data[key] ?? 0) : ''}</span>
            </button>
          ))}
        </div>
        <TableToolbar>
          <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Name, username, email or number" />
          <FilterSelect label="State" value={params.state} onChange={(state) => setParams({ state })} options={STATES.map(([value, label]) => ({ value, label }))} />
          {roles.data && <FilterSelect label="Role" value={params.roleId} onChange={(roleId) => setParams({ roleId })} options={roles.data.filter((role) => role.userCount > 0).map((role) => ({ value: String(role.id), label: role.name }))} />}
        </TableToolbar>
        <DataTable caption="Users" rows={users.data?.rows} meta={users.data?.meta} loading={users.isLoading} error={users.error} onRetry={users.refetch} filtered={active.length > 0}
          onClearFilters={() => setParams({ q: '', kind: '', state: '', roleId: '' })} sort={params.sort} onSort={(sort) => setParams({ sort })} onRowClick={(row) => navigate(`/admin/access/users/${row.id}`)}
          columns={[
            { key: 'fullName', header: 'Person', sortKey: 'name', cell: (row) => <PersonCell id={row.id} name={row.fullName} detail={row.username} /> },
            { key: 'link', header: 'Belongs to', priority: 2, cell: (row) => (row.employeeNo || row.registrationNo ? <span className="text-[13px]"><span className="block text-ink-800">{row.employeeNo ? 'Employee' : 'Student'}</span><span className="block font-mono text-[12px] text-ink-500">{row.employeeNo ?? row.registrationNo}</span></span> : <span className="text-[13px] text-ink-400">No record</span>) },
            { key: 'roles', header: 'Roles', priority: 1, cell: (row) => <RoleChips roles={row.roles} /> },
            { key: 'lastLoginAt', header: 'Last sign-in', sortKey: 'lastLogin', cell: (row) => <span className={cn('text-[13px]', !row.lastLoginAt && 'text-ink-400')} title={row.lastLoginAt ? formatDateTime(row.lastLoginAt) : undefined}>{ago(row.lastLoginAt)}</span> },
            { key: 'status', header: 'State', cell: (row) => <span className="flex items-center gap-2"><AccountState user={row} />{row.mustChangePassword && <KeyRound className="size-4 text-ink-400" aria-label="Has a temporary password" />}</span> },
          ]}
          empty={<EmptyState icon={Users} title="No accounts here" description="Change the filters, or add a user." />} />
        <TablePagination meta={users.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      </TableCard>
      {adding && <NewUser roles={roles.data} me={me} onClose={() => setAdding(false)} onCreated={(result) => { setAdding(false); setPassword(result); }} />}
      <TemporaryPasswordDialog result={password} onClose={() => { const { id } = password; setPassword(null); navigate(`/admin/access/users/${id}`); }} />
    </div>
  );
}

const suggestUsername = (name) => name.toLowerCase().replace(/^(prof\.|dr\.|mr\.|ms\.|engr\.)\s*/g, '').trim().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 60);

function NewUser({ roles, me, onClose, onCreated }) {
  const [form, setForm] = useState({ fullName: '', username: '', email: '', phone: '', roleId: '' });
  const [touched, setTouched] = useState(false);
  const create = useAccessMutation(createUser);
  const errors = Object.fromEntries((create.error?.errors ?? []).map((error) => [error.path, error.message]));
  const set = (key) => (event) => { const { value } = event.target; setForm((form) => ({ ...form, [key]: value, ...(key === 'fullName' && !touched ? { username: suggestUsername(value) } : {}) })); if (key === 'username') setTouched(true); };
  const submit = (event) => {
    event.preventDefault();
    create.mutate({ fullName: form.fullName, username: form.username, email: form.email, phone: form.phone, roles: form.roleId ? [{ roleId: Number(form.roleId) }] : [] }, {
      onSuccess: ({ data }) => onCreated(data), onError: (error) => { if (!error.errors?.length) toast.error(error.message); },
    });
  };
  const choices = (roles ?? []).filter((role) => role.status === 'active' && !role.scope && (me?.isSuperAdmin || role.code !== 'SUPER_ADMIN'));
  return (
    <Drawer open onOpenChange={(open) => !open && onClose()} title="New user" description="For staff without an HR record, such as an outside auditor." formTitle="Account" formHint="Employees and students get their account from HR and Admissions. You do not need to add them here."
      footer={({ requestClose }) => <><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="new-user" loading={create.isPending}>Create account</Button></>}>
      <form id="new-user" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" required error={errors.fullName} className="sm:col-span-2">{(field) => <Input {...field} value={form.fullName} onChange={set('fullName')} autoComplete="off" required />}</Field>
        <Field label="Username" required error={errors.username} helper="Used to sign in. It cannot be changed later.">{(field) => <Input {...field} value={form.username} onChange={set('username')} autoComplete="off" className="font-mono" required />}</Field>
        <Field label="Email" required error={errors.email}>{(field) => <Input {...field} type="email" value={form.email} onChange={set('email')} autoComplete="off" required />}</Field>
        <Field label="Phone" error={errors.phone}>{(field) => <Input {...field} value={form.phone} onChange={set('phone')} autoComplete="off" />}</Field>
        <Field label="First role" helper="More roles, also Head of Department and Dean, are added on the next page.">{(field) => <Select {...field} value={form.roleId} onChange={set('roleId')}><option value="">No role yet</option>{choices.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select>}</Field>
        <p className="flex items-start gap-2.5 rounded-xl bg-ink-50 px-4 py-3 text-[13.5px] text-ink-700 sm:col-span-2"><UserRound className="mt-0.5 size-4 shrink-0 text-ink-500" aria-hidden="true" />A temporary password is made for you and shown once after you save.</p>
      </form>
    </Drawer>
  );
}
