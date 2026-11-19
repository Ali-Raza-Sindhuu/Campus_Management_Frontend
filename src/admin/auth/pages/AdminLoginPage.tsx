import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Eye, EyeOff, Globe, Lock, Mail, Shield } from 'lucide-react';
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
      setError(getApiErrorMessage(requestError, 'Unable to sign in.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[440px] px-4">
      <form onSubmit={submit} noValidate>
        {/* Brand header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/5">
              <Shield className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-xl font-extrabold tracking-wide text-white">NORTHBRIDGE</span>
            <span className="h-5 w-px bg-white/30" aria-hidden="true" />
            <Globe className="h-5 w-5 text-white/85" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-white/60">
            University Administration Portal
          </p>
        </div>

        {/* Heading */}
        <div className="mb-7 text-center">
          <h1 className="text-[28px] font-extrabold leading-tight text-white sm:text-[32px]">Welcome Back!</h1>
          <p className="mt-2 text-sm text-white/70">
            Please sign in to OneAdmin&trade; with your NorthBridge staff email
          </p>
        </div>

        {isDemoMode ? (
          <div className="mb-5 rounded-lg border border-white/20 bg-white/5 p-3 text-xs text-white/80 backdrop-blur-sm">
            <p className="font-semibold uppercase tracking-wide text-white/60">Demo credentials</p>
            <p className="mt-1">admin@northbridge-university.edu</p>
            <p>AdminDemo2026!</p>
          </div>
        ) : (
          import.meta.env.DEV && (
            <div className="mb-5 rounded-lg border border-white/20 bg-white/5 p-3 text-xs text-white/80 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold uppercase tracking-wide text-white/60">Live Backend API</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@gmail.com');
                    setPassword('demo123@R');
                  }}
                  className="text-xs font-semibold text-white underline-offset-2 hover:underline"
                >
                  Reset to Dev Admin
                </button>
              </div>
              <p className="mt-1 font-mono text-[11px] text-white/60">admin@gmail.com · demo123@R</p>
            </div>
          )
        )}

        {error && (
          <p role="alert" className="mb-5 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-100">
            {error}
          </p>
        )}

        <div className="space-y-4">
          {/* Email */}
          <label className="block">
            <span className="sr-only">Email address</span>
            <div className="flex items-center gap-3 rounded-md border border-white/35 bg-white/[0.03] px-4 py-3 transition-colors focus-within:border-white/70 focus-within:bg-white/[0.07]">
              <Mail className="h-4 w-4 shrink-0 text-white/80" strokeWidth={1.75} aria-hidden="true" />
              <span className="h-5 w-px shrink-0 bg-white/25" aria-hidden="true" />
              <input
                id="admin-email"
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-white placeholder:font-semibold placeholder:text-white/60 focus:outline-none"
              />
            </div>
          </label>

          {/* Password */}
          <label className="block">
            <span className="sr-only">Password</span>
            <div className="flex items-center gap-3 rounded-md border border-white/35 bg-white/[0.03] px-4 py-3 transition-colors focus-within:border-white/70 focus-within:bg-white/[0.07]">
              <Lock className="h-4 w-4 shrink-0 text-white/80" strokeWidth={1.75} aria-hidden="true" />
              <span className="h-5 w-px shrink-0 bg-white/25" aria-hidden="true" />
              <input
                id="admin-password"
                required
                minLength={1}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-white placeholder:font-semibold placeholder:text-white/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="shrink-0 text-white/60 transition-colors hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          {/* Stay logged in + forgot password */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <label htmlFor="admin-stay-logged-in" className="flex cursor-pointer items-center gap-2 text-white/85">
              <input
                id="admin-stay-logged-in"
                type="checkbox"
                checked={stayLoggedIn}
                onChange={(event) => setStayLoggedIn(event.target.checked)}
                className="h-4 w-4 cursor-pointer rounded-[3px] border-white/50 bg-transparent text-white accent-white"
              />
              Stay logged in
            </label>
            <a
              href={`mailto:${university.contact.generalEmail}?subject=${encodeURIComponent('Admin password reset request')}`}
              className="font-medium text-white/85 underline-offset-2 hover:underline"
            >
              I&apos;ve forgotten my password
            </a>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-white/70 bg-white/[0.04] py-3 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              'Signing in…'
            ) : (
              <>
                Sign in
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}