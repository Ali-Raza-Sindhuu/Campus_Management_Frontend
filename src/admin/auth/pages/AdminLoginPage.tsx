import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Shield, Sparkles } from 'lucide-react';
import { loginAdmin } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { isDemoMode } from '@/lib/dataMode';
import { paths } from '@/routes/paths';
import { university } from '@/data/university';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(
    isDemoMode ? 'admin@northbridge-university.edu' : (import.meta.env.DEV ? 'admin@gmail.com' : '')
  );
  const [password, setPassword] = useState(
    isDemoMode ? 'AdminDemo2026!' : (import.meta.env.DEV ? 'demo123@R' : '')
  );
  const [showPassword, setShowPassword] = useState(false);
  const [stayLoggedIn, setStayLoggedIn] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginAdmin({ email: email.trim(), password });
      navigate(paths.admin.root, { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to sign in with those administrator credentials.'));
    } finally {
      setLoading(false);
    }
  }

  function handleAutofillDemo() {
    setEmail('admin@northbridge-university.edu');
    setPassword('AdminDemo2026!');
    setError('');
  }

  function handleAutofillLive() {
    setEmail('admin@gmail.com');
    setPassword('demo123@R');
    setError('');
  }

  return (
    <div className="mx-auto w-full max-w-[460px] px-4">
      {/* Top Brand Link */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="size-3.5" />
          <span>NorthBridge Home</span>
        </Link>
        <span className="rounded-full bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400 border border-slate-700/60">
          Admin Gateway
        </span>
      </div>

      {/* Main Glass/Card Container */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/85 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
        {/* Subtle Brand Watermark Glow */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 size-48 rounded-full bg-amber-500/10 blur-3xl" />

        {/* Header */}
        <div className="relative text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/25">
            <Shield className="size-6 text-white" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
            University Workspace
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Administrator Sign In
          </h1>
          <p className="mt-2 text-xs text-slate-400">
            Sign in with your verified staff credentials to manage campus operations.
          </p>
        </div>

        {/* Quick Autofill / Demo Helper */}
        <div className="relative mt-6">
          {isDemoMode ? (
            <div className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-800/50 p-3 text-xs text-slate-300">
              <div className="min-w-0 pr-2">
                <span className="inline-block rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300 mb-0.5">
                  Demo Admin
                </span>
                <p className="truncate font-mono text-[11px] text-slate-200">
                  admin@northbridge-university.edu
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutofillDemo}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-700/70 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-600"
              >
                <Sparkles className="size-3 text-amber-300" />
                <span>Autofill</span>
              </button>
            </div>
          ) : (
            import.meta.env.DEV && (
              <div className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-800/50 p-3 text-xs text-slate-300">
                <div className="min-w-0 pr-2">
                  <span className="inline-block rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 mb-0.5">
                    Live API Mode
                  </span>
                  <p className="truncate font-mono text-[11px] text-slate-200">
                    admin@gmail.com · demo123@R
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAutofillLive}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-700/70 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-600"
                >
                  <Sparkles className="size-3 text-emerald-300" />
                  <span>Autofill</span>
                </button>
              </div>
            )
          )}
        </div>

        {/* Error message */}
        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </p>
        )}

        {/* Sign In Form */}
        <form onSubmit={submit} noValidate className="relative mt-5 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Staff Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                id="admin-email"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="admin@northbridge-university.edu"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-10 pr-4 text-xs font-medium text-white placeholder:text-slate-500 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Account Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                id="admin-password"
                required
                minLength={1}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-10 pr-10 text-xs font-medium text-white placeholder:text-slate-500 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Remember me & forgot */}
          <div className="flex items-center justify-between text-xs pt-0.5">
            <label htmlFor="admin-stay-logged-in" className="flex cursor-pointer items-center gap-2 text-slate-300">
              <input
                id="admin-stay-logged-in"
                type="checkbox"
                checked={stayLoggedIn}
                onChange={(event) => setStayLoggedIn(event.target.checked)}
                className="size-3.5 rounded border-slate-700 bg-slate-950 text-primary accent-primary"
              />
              <span>Remember me</span>
            </label>
            <a
              href={`mailto:${university.contact.generalEmail}?subject=${encodeURIComponent('Admin password reset request')}`}
              className="text-xs font-semibold text-rose-300 hover:text-rose-200 hover:underline"
            >
              Forgot password?
            </a>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 px-4 text-xs font-bold uppercase tracking-wider text-white shadow-md transition hover:bg-primary-hover active:translate-y-px disabled:opacity-60"
          >
            <span>{loading ? 'Authenticating…' : 'Sign in to Workspace'}</span>
            <ArrowRight className="size-4" />
          </button>
        </form>

        {/* Footer info & Portal Switcher */}
        <div className="relative mt-6 border-t border-slate-800/80 pt-4 text-center text-[11px] text-slate-400 space-y-2">
          <p className="text-slate-500">Restricted to authorized university personnel only.</p>
          <div className="flex items-center justify-center gap-3 pt-1 text-xs">
            <Link to={paths.student.portalLogin} className="text-slate-400 hover:text-amber-400 transition-colors">
              Student Portal →
            </Link>
            <span className="text-slate-700">·</span>
            <Link to={paths.teacher.login} className="text-slate-400 hover:text-amber-400 transition-colors">
              Faculty Gateway →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
