import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageLink } from '@/shared/ui/PageLink';
import { toast } from 'sonner';
import { Check, KeyRound, LogOut, Pencil, Plus, ShieldCheck, Trash2, Unlock, X } from 'lucide-react';
import { endSession, endUserSessions, removeTwoStep, resetPassword, setUserRoles, setUserStatus, unlockUser, updateUser, useAccessMutation, useRoleScopes, useRoles, useUser } from '@/features/access/api';
import { ago, auditSentence, ipText, roleRowProblem, suggestedScopes } from '@/features/access/words';
import { AccountState, Avatar, Device, TemporaryPasswordDialog, roleDates } from '@/features/access/components/AccessUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, ConfirmDialog, Dialog, Field, Input, PageHeader, QueryState, Select, usePrompt } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '@/shared/lib/format';

const PORTAL = { admin: 'Admin portal', teacher: 'Teacher portal', student: 'Student portal' };
const Section = ({ title, action, children, className = '' }) => <section className={`rounded-2xl border border-ink-200 bg-white shadow-xs ${className}`}><header className="flex min-h-[54px] items-center justify-between gap-3 border-b border-ink-100 px-5 py-2.5"><h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>{action}</header>{children}</section>;
const Line = ({ label, children }) => <div className="flex items-baseline justify-between gap-6 px-5 py-2.5"><dt className="shrink-0 text-[13px] text-ink-500">{label}</dt><dd className="min-w-0 break-words text-right text-[13.5px] text-ink-900">{children}</dd></div>;
const Empty = ({ children }) => <p className="px-5 py-7 text-center text-[13.5px] text-ink-500">{children}</p>;

/** A-961 User — one account: who it is, what it can do, where it is signed in and what it did (SE2–SE5). */
export default function AccessUserPage() {
  const { id } = useParams();
  const query = useUser(id);
  useDocumentTitle(query.data?.fullName ?? 'User');
  return <QueryState query={query}>{query.data && <Account key={query.data.version} user={query.data} />}</QueryState>;
}

function Account({ user }) {
  const { data: me } = useMe();
  const [ask, prompt] = usePrompt();
  const [dialog, setDialog] = useState(null);
  const [password, setPassword] = useState(null);
  const options = { onError: (error) => toast.error(error.message) };
  const status = useAccessMutation(setUserStatus); const reset = useAccessMutation(resetPassword); const stepOff = useAccessMutation(removeTwoStep); const unlock = useAccessMutation(unlockUser); const endAll = useAccessMutation(endUserSessions); const endOne = useAccessMutation(endSession);
  const self = me?.user?.username === user.username;
  const canManage = hasPermission(me, 'access.users.manage') && !self;
  const canEnd = hasPermission(me, 'access.sessions.delete');

  const toggle = async () => {
    if (user.status === 'active') {
      const values = await ask({ title: `Stop access for ${user.fullName}?`, description: 'They are signed out everywhere at once and cannot sign in again until you enable the account.', submitLabel: 'Disable account', danger: true, fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true, helper: 'Kept in the audit log.' }] });
      if (values) status.mutate({ id: user.id, status: 'disabled', reason: values.reason }, { ...options, onSuccess: () => toast.success('Account disabled') });
    } else status.mutate({ id: user.id, status: 'active' }, { ...options, onSuccess: () => toast.success('Account enabled') });
  };

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Users', to: '/admin/access/users' }, { label: user.fullName }]} title={<span className="flex items-center gap-4"><Avatar name={user.fullName} size="lg" /><span>{user.fullName}<span className="mt-0.5 block font-mono text-[13px] font-normal text-ink-500">{user.username}</span></span></span>}
        badge={<span className="flex flex-wrap gap-1.5"><AccountState user={user} />{user.mustChangePassword && <Badge intent="info">Temporary password</Badge>}</span>}
        actions={<>
          {user.isLocked && canManage && <Button variant="secondary" loading={unlock.isPending} onClick={() => unlock.mutate(user.id, { ...options, onSuccess: () => toast.success('Account unlocked') })}><Unlock className="size-4" />Unlock</Button>}
          {canManage && user.status === 'active' && <Button variant="secondary" onClick={() => setDialog('reset')}><KeyRound className="size-4" />Reset password</Button>}
          {canManage && <Button variant={user.status === 'active' ? 'secondary' : 'primary'} loading={status.isPending} onClick={toggle}>{user.status === 'active' ? 'Disable' : 'Enable account'}</Button>}
        </>} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Roles user={user} me={me} canManage={canManage} self={self} />
          <Section title="Signed in now" action={canEnd && !self && user.sessions.length > 0 && <Button size="sm" variant="ghost" loading={endAll.isPending} onClick={() => endAll.mutate(user.id, { ...options, onSuccess: () => toast.success('All sessions ended') })}><LogOut className="size-4" />End all</Button>}>
            {user.sessions.length ? <ul className="divide-y divide-ink-100">{user.sessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
                <span className="min-w-44 flex-1"><Device agent={session.userAgent} ip={session.ip} /></span>
                <span className="text-[13px] text-ink-700">{PORTAL[session.portal]}<span className="block text-[12.5px] text-ink-500">Active {ago(session.lastSeenAt).toLowerCase()}</span></span>
                {canEnd && !self && <Button size="sm" variant="secondary" onClick={() => endOne.mutate(session.id, { ...options, onSuccess: () => toast.success('Session ended') })}>End</Button>}
              </li>))}</ul> : <Empty>Not signed in anywhere.</Empty>}
          </Section>
          <Section title="Recent activity" action={hasPermission(me, 'access.audit-logs.view') && user.activity.length > 0 && <Link to={`/admin/access/audit-log?actorId=${user.id}`} className="text-[13px] font-semibold text-brand-700">Full log</Link>}>
            {user.activity.length ? <ul className="divide-y divide-ink-100">{user.activity.map((row) => <li key={row.id} className="flex items-baseline justify-between gap-4 px-5 py-2.5"><Link to={`/admin/access/audit-log?entry=${row.id}`} className="text-[13.5px] text-ink-800 first-letter: hover:text-brand-700">{auditSentence(row)}</Link><time className="shrink-0 text-[12.5px] text-ink-500" title={formatDateTime(row.createdAt)}>{ago(row.createdAt)}</time></li>)}</ul> : <Empty>Nothing recorded yet.</Empty>}
          </Section>
        </div>

        <aside className="space-y-6">
          <Section title="Details" action={hasPermission(me, 'access.users.update') && <Button size="sm" variant="ghost" onClick={() => setDialog('edit')}><Pencil className="size-3.5" />Edit</Button>}>
            <dl className="divide-y divide-ink-100 py-1">
              <Line label="Email">{user.email}</Line>
              <Line label="Phone">{user.phone || '—'}</Line>
              {user.employeeId && <Line label="Employee"><PageLink can="hr.employees.view" to={`/admin/hr/employees/${user.employeeId}`} className="font-medium text-brand-700">{user.employeeNo}</PageLink><span className="block text-[12.5px] text-ink-500">{[user.designation, user.departmentName].filter(Boolean).join(', ')}</span></Line>}
              {user.studentId && <Line label="Student"><PageLink can="students.students.view" to={`/admin/students/${user.studentId}`} className="font-medium text-brand-700">{user.registrationNo}</PageLink></Line>}
              <Line label="Can open">{user.status !== 'active' ? 'Nothing while disabled' : user.portals.length ? user.portals.map((portal) => PORTAL[portal]).join(', ') : 'No portal yet'}</Line>
              <Line label="Two-step sign-in">{user.hasTwoStep ? <span className="flex flex-wrap items-center gap-2">On{canManage && !self && <Button size="sm" variant="secondary" onClick={() => setDialog('step')}>Switch off</Button>}</span> : 'Off'}</Line>
              <Line label="Last sign-in">{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Never'}</Line>
              <Line label="Created">{formatDate(user.createdAt)}{user.createdByName && <span className="block text-[12.5px] text-ink-500">by {user.createdByName}</span>}</Line>
            </dl>
          </Section>
          <Section title="Sign-in attempts">
            {user.attempts.length ? <ul className="py-2">{user.attempts.map((row) => <li key={row.id} className="flex items-center gap-3 px-5 py-1.5 text-[13px]">{row.success ? <Check className="size-4 text-success-700" aria-label="Signed in" /> : <X className="size-4 text-danger-700" aria-label="Failed" />}<span className="flex-1 text-ink-800">{formatDateTime(row.createdAt)}</span><span className="text-ink-500">{ipText(row.ip)}</span></li>)}</ul> : <Empty>No attempts recorded.</Empty>}
          </Section>
        </aside>
      </div>

      {dialog === 'edit' && <EditDetails user={user} onClose={() => setDialog(null)} />}
      <ConfirmDialog open={dialog === 'step'} onOpenChange={() => setDialog(null)} title={`Switch off two-step sign-in of ${user.fullName}?`} description="Do this when the phone is lost, after you checked who is asking. Then the password alone opens the account, and they are signed out everywhere." confirmLabel="Switch off" loading={stepOff.isPending} onConfirm={() => stepOff.mutate(user.id, { ...options, onSuccess: () => { toast.success('Two-step sign-in is off'); setDialog(null); } })} />
      <ConfirmDialog open={dialog === 'reset'} onOpenChange={() => setDialog(null)} title={`Reset the password of ${user.fullName}?`} description="Their current password stops working, they are signed out everywhere, and you get a temporary password to give them." confirmLabel="Reset password" loading={reset.isPending}
        onConfirm={() => reset.mutate(user.id, { onSuccess: ({ data }) => { setDialog(null); setPassword(data); }, onError: (error) => { setDialog(null); toast.error(error.message); } })} />
      <TemporaryPasswordDialog result={password} onClose={() => setPassword(null)} />
      {prompt}
    </div>
  );
}

const plain = (list) => JSON.stringify(list.map(({ roleId, scopeId, validFrom, validTo }) => [Number(roleId), Number(scopeId) || 0, validFrom || null, validTo || null]).sort());

function Roles({ user, me, canManage, self }) {
  const roles = useRoles(hasPermission(me, 'access.roles.view'));
  const initial = useMemo(() => user.roles.map((role) => ({ roleId: Number(role.roleId), scopeId: role.scopeId ? Number(role.scopeId) : '', validFrom: role.validFrom?.slice(0, 10) ?? '', validTo: role.validTo?.slice(0, 10) ?? '' })), [user]);
  const [draft, setDraft] = useState(null);
  const save = useAccessMutation(setUserRoles);
  const rows = draft ?? initial;
  const scopes = useRoleScopes(Boolean(draft));
  const catalogue = new Map((roles.data ?? []).map((role) => [Number(role.id), role]));
  const free = (roles.data ?? []).filter((role) => role.status === 'active' && (role.scope || role.optionalScope || !rows.some((row) => row.roleId === Number(role.id))) && (me?.isSuperAdmin || role.code !== 'SUPER_ADMIN'));
  const change = (index, patch) => setDraft(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const add = (roleId) => {
    const role = catalogue.get(roleId);
    const taken = rows.filter((row) => row.roleId === roleId).map((row) => Number(row.scopeId));
    const scopeId = role?.scope ? suggestedScopes(user, role.scope).find((value) => !taken.includes(value)) ?? '' : '';
    setDraft([...rows, { roleId, scopeId, validFrom: '', validTo: '' }]);
  };
  const problem = draft && draft.map((row) => roleRowProblem(row, catalogue.get(row.roleId), draft)).find(Boolean);
  const dirty = draft && plain(draft) !== plain(initial);
  const submit = () => save.mutate({ id: user.id, roles: rows.map((row) => ({ roleId: row.roleId, scopeId: Number(row.scopeId) || undefined, validFrom: row.validFrom || undefined, validTo: row.validTo || undefined })) }, { onSuccess: () => { setDraft(null); toast.success('Roles saved. They apply from the next click.'); }, onError: (error) => toast.error(error.message) });

  return (
    <Section title="Roles" action={draft ? <span className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button><Button size="sm" disabled={!dirty || Boolean(problem)} title={problem || undefined} loading={save.isPending} onClick={submit}>Save roles</Button></span> : canManage && roles.data && <Button size="sm" variant="secondary" onClick={() => setDraft(initial)}><Pencil className="size-3.5" />Change roles</Button>}>
      {rows.length ? <ul className="divide-y divide-ink-100">{rows.map((row, index) => {
        const role = catalogue.get(row.roleId) ?? user.roles.find((item) => Number(item.roleId) === row.roleId);
        const held = user.roles.find((item) => Number(item.roleId) === row.roleId && Number(item.scopeId || 0) === Number(row.scopeId || 0));
        const options = role?.scope === 'department' ? scopes.data?.departments : scopes.data?.faculties;
        return (
          <li key={`${row.roleId}-${index}`} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
            <ShieldCheck className="size-5 shrink-0 text-brand-600" aria-hidden="true" />
            <span className="min-w-48 flex-1"><Link to={`/admin/access/roles/${row.roleId}`} className="font-medium text-ink-900 hover:text-brand-700">{role?.name}</Link>{!draft && held?.scopeName && <span className="text-ink-700"> · {held.scopeName}</span>}<span className="block text-[13px] text-ink-500">{role?.description}</span></span>
            {draft ? <span className="flex flex-wrap items-end gap-2">
              {role?.optionalScope && <Select aria-label={`Hostel of ${role.name}`} value={String(row.scopeId)} onChange={(event) => change(index, { scopeId: Number(event.target.value) || '' })} className="h-9 w-60"><option value="">All hostels</option>{(scopes.data?.hostels ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>}
              {role?.scope && <Select aria-label={`${role.scope === 'department' ? 'Department' : 'Faculty'} of ${role.name}`} value={String(row.scopeId)} onChange={(event) => change(index, { scopeId: Number(event.target.value) || '' })} className="h-9 w-60"><option value="">{role.scope === 'department' ? 'Choose a department' : 'Choose a faculty'}</option>{(options ?? []).map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</Select>}
              <label className="flex items-center gap-2 text-[12.5px] text-ink-500">From<Input type="date" value={row.validFrom} onChange={(event) => change(index, { validFrom: event.target.value })} className="h-9 w-36" /></label>
              <label className="flex items-center gap-2 text-[12.5px] text-ink-500">Until<Input type="date" value={row.validTo} min={row.validFrom || undefined} onChange={(event) => change(index, { validTo: event.target.value })} className="h-9 w-36" /></label>
              <Button size="sm" variant="ghost" aria-label={`Remove ${role?.name}`} onClick={() => setDraft(rows.filter((_, i) => i !== index))}><Trash2 className="size-4" /></Button>
            </span> : <span className="text-right text-[13px] text-ink-600">{roleDates(row)}{held && !held.inForce && <span className="block text-[12.5px] font-medium text-warning-700">{held.needsScope ? `Opens nothing until a ${role?.scope ?? 'department'} is chosen` : 'Not in force'}</span>}</span>}
          </li>);
      })}</ul> : <Empty>{self ? 'You have no roles.' : 'No roles. This person cannot open the admin portal.'}</Empty>}
      {draft && free.length > 0 && <div className="flex items-center gap-3 border-t border-ink-100 px-5 py-3"><Plus className="size-4 text-ink-400" aria-hidden="true" /><Select aria-label="Add a role" value="" onChange={(event) => event.target.value && add(Number(event.target.value))} className="max-w-xs"><option value="">Add a role</option>{free.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select></div>}
      {problem && dirty && <p className="border-t border-ink-100 px-5 py-3 text-[13px] text-warning-700">{problem}</p>}
      {self && <p className="border-t border-ink-100 px-5 py-3 text-[13px] text-ink-500">This is your own account. Another administrator has to change your roles.</p>}
      {!draft && user.roles.length > 0 && <p className="border-t border-ink-100 px-5 py-3 text-[13px] text-ink-500">{user.isSuperAdmin ? 'Super Admin opens everything.' : `Together these give ${user.permissionCount} permissions.`}</p>}
    </Section>
  );
}

function EditDetails({ user, onClose }) {
  const [form, setForm] = useState({ fullName: user.fullName, email: user.email, phone: user.phone ?? '' });
  const save = useAccessMutation(updateUser);
  const errors = Object.fromEntries((save.error?.errors ?? []).map((error) => [error.path, error.message]));
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = (event) => { event.preventDefault(); save.mutate({ id: user.id, version: user.version, ...form }, { onSuccess: () => { toast.success('Details saved'); onClose(); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); };
  return (
    <Dialog open onOpenChange={onClose} title="Edit account details" description={user.employeeId || user.studentId ? 'This changes the sign-in account only. The HR or student record is edited on its own page.' : undefined} className="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" required error={errors.fullName}>{(field) => <Input {...field} value={form.fullName} onChange={set('fullName')} required />}</Field>
        <Field label="Email" required error={errors.email} helper="They can also sign in with this.">{(field) => <Input {...field} type="email" value={form.email} onChange={set('email')} required />}</Field>
        <Field label="Phone" error={errors.phone}>{(field) => <Input {...field} value={form.phone} onChange={set('phone')} />}</Field>
        <div className="flex justify-end gap-2 pt-1"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></div>
      </form>
    </Dialog>
  );
}
