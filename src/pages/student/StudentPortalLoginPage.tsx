import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { loginStudent } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { isDemoMode } from '@/lib/dataMode';
import { paths } from '@/routes/paths';

export function StudentPortalLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(isDemoMode ? 'student@example.com' : '');
  const [password, setPassword] = useState(isDemoMode ? 'student0129' : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginStudent({ email: email.trim(), password });
      const destination = (location.state as { from?: { pathname?: string } })?.from?.pathname || paths.student.dashboard;
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to sign in. Check your student email and password.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-cta font-sans text-slate-900">
      <header className="border-b border-slate-200 bg-white/90 px-5 py-4 sm:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success text-white"><GraduationCap className="h-5 w-5" /></span>
            <span><strong className="block text-sm">NorthBridge University</strong><small className="block text-[10px] uppercase tracking-[0.2em] text-slate-500">Student Services</small></span>
          </div>
          <span className="text-xs font-semibold text-slate-500">Student account access</span>
        </div>
      </header>
      <main className="mx-auto grid min-h-[calc(100dvh-75px)] max-w-7xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
        <section className="rounded-[2rem] bg-cta p-8 text-white shadow-xl sm:p-12">
          <ShieldCheck className="h-10 w-10 text-primary" />
          <p className="mt-12 text-xs font-bold uppercase tracking-[0.25em] text-primary">Academic access</p>
          <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight sm:text-6xl">Your campus, in one place.</h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-ink-muted">Access your timetable, courses, attendance, results, learning materials, and university services.</p>
          <div className="mt-10 grid gap-3 text-sm text-ink-muted sm:grid-cols-2">
            <span className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">Secure student account</span>
            <span className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">Live academic records</span>
          </div>
        </section>
        <section className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-xl sm:p-10">
          <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-success">Student portal</p><h2 className="mt-3 text-3xl font-semibold">Sign in to continue</h2><p className="mt-2 text-sm text-slate-500">Use your university-issued student credentials.</p></div>
          {isDemoMode && <div className="mb-5 rounded-xl border border-success-soft bg-success-soft p-3 text-xs text-ink"><p className="font-bold">Demo student account</p><p className="mt-1">Email: <strong>student@example.com</strong></p><p>Password: <strong>student0129</strong></p></div>}
          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
          <form onSubmit={submit} className="space-y-5">
            <label className="block text-sm font-semibold">Student email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-success focus:ring-2 focus:ring-primary/20" placeholder="student@example.com" /></label>
            <label className="block text-sm font-semibold">Password<div className="relative mt-2"><LockKeyhole className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" /><input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 text-sm outline-none focus:border-success focus:ring-2 focus:ring-primary/20" placeholder="Enter your password" /></div></label>
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-success px-4 py-3 text-sm font-bold text-white transition hover:bg-success disabled:opacity-60">{loading ? 'Signing in…' : 'Sign in to student portal'}<ArrowRight className="h-4 w-4" /></button>
          </form>
          <p className="mt-7 flex items-center justify-center gap-1 text-xs text-slate-500"><Mail className="h-3.5 w-3.5" />For account support, contact the university helpdesk.</p>
        </section>
      </main>
    </div>
  );
}
