import { useMemo, useState, type FormEvent } from 'react';
import { KeyRound, Search, ShieldCheck, UserPlus, Users, UserX, CheckCircle2, LockKeyhole } from 'lucide-react';
import { ADMIN_PAGE_REGISTRY, ADMIN_ROLES, getRolePermissions, type AdminRole } from './adminAccess';
import { createAdminAccount, listAdminAccounts, resetAdminAccountPassword, setAdminAccountActive, type PublicAdminAccount } from './adminUsers';
import { recordAccessAuditEvent } from './adminAccess';

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-lime-500 focus:ring-2 focus:ring-lime-100';

export function AdminAccessUsersPage() {
  const [accounts, setAccounts] = useState<PublicAdminAccount[]>(() => listAdminAccounts());
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('ADMISSIONS_OFFICER');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const visibleAccounts = useMemo(() => accounts.filter((account) => `${account.name} ${account.email} ${account.role}`.toLowerCase().includes(query.toLowerCase())), [accounts, query]);
  const permissions = getRolePermissions(role);
  const modules = [...new Set(ADMIN_PAGE_REGISTRY.filter((page) => permissions[page.path]?.view).map((page) => page.module))];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('');
    try {
      const created = await createAdminAccount({ name, email, password, role });
      setAccounts(listAdminAccounts());
      recordAccessAuditEvent({ actor: 'Super Administrator', role, action: 'Staff account created', module: 'Access Control', target: created.email, result: 'Success', details: `Account created with ${role} access.` });
      setName(''); setEmail(''); setPassword(''); setMessage(`Account created for ${created.name}.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create account.'); }
  }

  async function savePassword(id: string) {
    try {
      await resetAdminAccountPassword(id, resetPassword);
      const target = accounts.find((item) => item.id === id);
      recordAccessAuditEvent({ actor: 'Super Administrator', role: target?.role ?? 'ADMIN', action: 'Password reset', module: 'Access Control', target: target?.email ?? id, result: 'Success' });
      setResetTarget(null); setResetPassword(''); setMessage('Password updated successfully.'); setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to reset password.'); }
  }

  function toggleAccount(account: PublicAdminAccount) {
    setAdminAccountActive(account.id, !account.active);
    setAccounts(listAdminAccounts());
    recordAccessAuditEvent({ actor: 'Super Administrator', role: account.role, action: account.active ? 'Account suspended' : 'Account activated', module: 'Access Control', target: account.email, result: 'Success' });
  }

  return <div className="mx-auto max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500"><ShieldCheck className="size-4"/> SECURITY & GOVERNANCE / ACCESS CONTROL</div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Users & Role Assignment</h1><p className="mt-1 text-sm text-slate-500">Create staff logins and control which university modules each account can access.</p></div><div className="flex items-center gap-2 rounded-xl bg-lime-50 px-3 py-2 text-xs font-semibold text-lime-800"><LockKeyhole className="size-4"/> Role-based access enabled</div></div>
    {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}{error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(360px,.75fr)]">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Users className="size-5 text-lime-700"/> Staff accounts</h2><p className="mt-1 text-xs text-slate-500">{accounts.length} account{accounts.length === 1 ? '' : 's'} created in this browser demo</p></div><div className="relative w-full sm:max-w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input className={`${inputClass} pl-9`} placeholder="Search users..." value={query} onChange={(event) => setQuery(event.target.value)}/></div></div>
        <div className="space-y-2">{visibleAccounts.map((account) => <div key={account.id} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime-50 font-bold text-lime-800">{account.name.split(' ').map((part) => part[0]).slice(0,2).join('').toUpperCase()}</div><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{account.name}</p><p className="truncate text-xs text-slate-500">{account.email}</p><div className="mt-1 flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{ADMIN_ROLES.find((item) => item.id === account.role)?.label ?? account.role}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${account.active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{account.active ? 'Active' : 'Suspended'}</span></div></div></div><div className="flex flex-wrap gap-2"><button onClick={() => { setResetTarget(account.id); setResetPassword(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><KeyRound className="mr-1 inline size-3.5"/>Reset password</button><button onClick={() => toggleAccount(account)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${account.active ? 'border border-rose-200 text-rose-700 hover:bg-rose-50' : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'}`}>{account.active ? <><UserX className="mr-1 inline size-3.5"/>Suspend</> : <><CheckCircle2 className="mr-1 inline size-3.5"/>Activate</>}</button></div></div>)}{visibleAccounts.length === 0 && <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">No staff accounts found.</div>}</div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><UserPlus className="size-5 text-lime-700"/> Create staff account</h2><p className="mb-5 mt-1 text-xs text-slate-500">The selected role determines the pages and modules available after login.</p><form onSubmit={submit} className="space-y-3"><label className="block text-xs font-semibold text-slate-700">Full name<input required className={`${inputClass} mt-1.5`} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Ahmed Khan"/></label><label className="block text-xs font-semibold text-slate-700">Staff email<input required type="email" className={`${inputClass} mt-1.5`} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@northbridge.edu"/></label><label className="block text-xs font-semibold text-slate-700">Temporary password<input required type="password" minLength={10} className={`${inputClass} mt-1.5`} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 10 characters"/><span className="mt-1 block text-[10px] font-normal text-slate-400">Use uppercase, lowercase and at least one number.</span></label><label className="block text-xs font-semibold text-slate-700">Assign role<select className={`${inputClass} mt-1.5`} value={role} onChange={(event) => setRole(event.target.value as AdminRole)}>{ADMIN_ROLES.filter((item) => item.id !== 'SUPER_ADMIN').map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <div className="rounded-xl border border-lime-200 bg-lime-50/60 p-3"><p className="mb-2 text-xs font-bold text-slate-800">Permitted modules for this role</p><div className="flex flex-wrap gap-1.5">{modules.map((module) => <span key={module} className="rounded-full border border-lime-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-lime-800">{module}</span>)}{modules.length === 0 && <span className="text-xs text-slate-500">No modules currently enabled.</span>}</div><p className="mt-2 text-[10px] text-slate-500">Fine-grained page permissions are configured in the Visual Builder.</p></div>
        <button type="submit" className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"><UserPlus className="mr-2 inline size-4"/>Create account & assign role</button></form>
      </section>
    </div>
    {resetTarget && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"><h3 className="text-lg font-bold text-slate-900">Reset staff password</h3><p className="mt-1 text-sm text-slate-500">Set a new temporary password for this account.</p><input type="password" autoComplete="new-password" className={`${inputClass} mt-4`} value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} placeholder="New password (10+ characters)"/><div className="mt-4 flex justify-end gap-2"><button onClick={() => setResetTarget(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">Cancel</button><button onClick={() => void savePassword(resetTarget)} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Save password</button></div></div></div>}
    <p className="text-xs leading-5 text-slate-400">Demo security note: passwords are PBKDF2-hashed before local storage, but browser storage and client-side authorization are not production security boundaries. Production login and permission checks must be enforced by the backend.</p>
  </div>;
}
