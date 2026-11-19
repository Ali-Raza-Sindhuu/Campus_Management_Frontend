import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff, KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { getCurrentAdmin } from '@/services/authService';
import { localDataClient } from '@/services/localDataClient';
import { endpoints } from '@/services/endpoints';
import { getApiErrorMessage } from '@/services/apiErrors';
import { isDemoMode } from '@/lib/dataMode';

export function AdminProfilePage() {
  const account = useQuery({ queryKey: ['current-admin'], queryFn: getCurrentAdmin, retry: false });
  const user = account.data?.user;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? ''); setEmail(user.email ?? ''); setPhone(user.phone ?? '');
  }, [user]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(''); setError('');
    if (!name.trim() || !email.trim()) { setError('Name and email are required.'); return; }
    if (isDemoMode) { setError('Profile updates are not connected to a writable authentication API in demo mode.'); return; }
    setBusy(true);
    try {
      await localDataClient.patch(endpoints.auth.adminProfile, { name: name.trim(), email: email.trim(), phone: phone.trim() });
      setMessage('Profile update saved.'); await account.refetch();
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to update your profile.')); }
    finally { setBusy(false); }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordMessage(''); setPasswordError('');
    if (!currentPassword || !newPassword || !confirmPassword) { setPasswordError('Complete all password fields.'); return; }
    if (newPassword.length < 12) { setPasswordError('Use at least 12 characters.'); return; }
    if (newPassword !== confirmPassword) { setPasswordError('New password and confirmation do not match.'); return; }
    if (newPassword === currentPassword) { setPasswordError('Choose a password different from your current password.'); return; }
    if (isDemoMode) { setPasswordError('Password changes require the real authentication backend. Demo mode cannot securely change or store passwords.'); return; }
    setPasswordBusy(true);
    try {
      await localDataClient.post(endpoints.auth.adminChangePassword, { currentPassword, newPassword, passwordConfirmation: confirmPassword });
      setPasswordMessage('Password change request completed.');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) { setPasswordError(getApiErrorMessage(err, 'Password change failed. Verify that the backend password-change endpoint is available.')); }
    finally { setPasswordBusy(false); }
  }

  const initials = (user?.name ?? 'Admin').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const input = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10';
  const passwordFields = [
    { label: 'Current password', value: currentPassword, set: setCurrentPassword },
    { label: 'New password', value: newPassword, set: setNewPassword },
    { label: 'Confirm new password', value: confirmPassword, set: setConfirmPassword },
  ];

  return <div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-700">Account settings</p><h1 className="mt-1 text-2xl font-bold text-slate-900">My Profile</h1><p className="mt-1 text-sm text-slate-500">Manage your administrator details and account security.</p></header>
    {account.isLoading ? <div className="rounded-2xl border bg-white p-8 text-sm text-slate-500">Loading account details…</div> : account.error ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(account.error, 'Unable to load your account.')}</div> : <>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="h-24 bg-gradient-to-r from-emerald-950 via-emerald-800 to-lime-600"/><div className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end"><div className="-mt-9 flex size-20 items-center justify-center rounded-2xl border-4 border-white bg-lime-100 text-xl font-bold text-emerald-900">{initials}</div><div className="pb-1"><h2 className="text-lg font-bold text-slate-900">{user?.name ?? 'Administrator'}</h2><p className="text-xs text-slate-500">{user?.role ?? 'Administrator'} · Account ID {user?.id ?? '—'}</p></div><span className="mb-1 inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"><ShieldCheck size={13}/> Authenticated account</span></div></section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><UserRound className="text-emerald-700" size={19}/><h2 className="font-bold text-slate-900">Personal information</h2></div><p className="mt-1 text-xs text-slate-500">Update the contact details associated with your administrator account.</p><form className="mt-5 space-y-4" onSubmit={saveProfile}><label className="block text-xs font-semibold text-slate-600">Full name<input className={input} value={name} onChange={(e)=>setName(e.target.value)} required/></label><label className="block text-xs font-semibold text-slate-600">Email address<input className={input} type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required/></label><label className="block text-xs font-semibold text-slate-600">Phone number<input className={input} value={phone} onChange={(e)=>setPhone(e.target.value)}/></label>{error&&<p className="text-xs text-rose-600">{error}</p>}{message&&<p className="text-xs text-emerald-700">{message}</p>}<button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><Save size={15}/>{busy?'Saving…':'Save profile'}</button></form></section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><KeyRound className="text-emerald-700" size={19}/><h2 className="font-bold text-slate-900">Change password</h2></div><p className="mt-1 text-xs leading-5 text-slate-500">Your existing password cannot be viewed. Change it by confirming your current password.</p><form className="mt-5 space-y-4" onSubmit={updatePassword}>{passwordFields.map((field)=><label key={field.label} className="block text-xs font-semibold text-slate-600">{field.label}<span className="relative mt-1.5 block"><input className={`${input} pr-11`} type={showPasswords?'text':'password'} autoComplete="off" value={field.value} onChange={(e)=>field.set(e.target.value)}/><button type="button" onClick={()=>setShowPasswords(v=>!v)} aria-label={showPasswords?'Hide entered passwords':'Show entered passwords'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showPasswords?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>)}<p className="text-[11px] text-slate-400">Use at least 12 characters and never reuse your password.</p>{passwordError&&<p className="text-xs text-rose-600">{passwordError}</p>}{passwordMessage&&<p className="text-xs text-emerald-700">{passwordMessage}</p>}<button disabled={passwordBusy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><KeyRound size={15}/>{passwordBusy?'Updating…':'Update password'}</button></form></section>
      </div>
    </>}
  </div>;
}
