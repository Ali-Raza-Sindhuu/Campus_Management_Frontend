import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { loginAdmission, loginStudent } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import { isDemoMode } from '@/lib/dataMode';
import studentLoginBg from '@/assets/student-login.jfif';

export function StudentLoginPage({ experience = 'official' }: { experience?: 'official' | 'applicant' }) {
  const [activeTab, setActiveTab] = useState<'official' | 'applicant'>(experience);
  const applicant = activeTab === 'applicant';
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState(isDemoMode ? (applicant ? 'applicant@example.com' : 'student@example.com') : '');
  const [password, setPassword] = useState(isDemoMode ? 'student0129' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleTabChange(nextTab: 'official' | 'applicant') {
    setActiveTab(nextTab);
    setFormError('');
    if (isDemoMode) {
      setIdentifier(nextTab === 'applicant' ? 'applicant@example.com' : 'student@example.com');
      setPassword('student0129');
    } else {
      setIdentifier('');
      setPassword('');
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    if (!identifier.trim()) {
      setFormError(applicant ? 'Please enter your registered applicant email.' : 'Please enter your student ID or email.');
      return;
    }
    if (!password) {
      setFormError('Please enter your account password.');
      return;
    }

    setLoading(true);
    try {
      if (applicant) await loginAdmission({ email: identifier.trim(), password });
      else await loginStudent({ email: identifier.trim(), password });
      const destination = (location.state as { from?: { pathname?: string } })?.from?.pathname || (applicant ? paths.student.applications : paths.student.dashboard);
      navigate(destination, { replace: true });
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Invalid credentials. Please verify your email and password.'));
    } finally {
      setLoading(false);
    }
  }

  function handleDemoAutofill() {
    setIdentifier(applicant ? 'applicant@example.com' : 'student@example.com');
    setPassword('student0129');
    setFormError('');
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12 text-white font-sans bg-slate-950">
      {/* Background Image with Cinematic Vignette */}
      <img
        src={studentLoginBg}
        alt="NorthBridge University Campus"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/50 to-slate-950/85 backdrop-blur-[1px]" />

      <div className="relative z-10 w-full max-w-[460px] mx-auto">
        {/* Top Navigation Strip */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            <span>NorthBridge Home</span>
          </Link>
          <span className="rounded-full bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400 border border-slate-700/60">
            {applicant ? 'Applicant Portal' : 'Student Gateway'}
          </span>
        </div>

        {/* Polished Glassmorphic Card */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/85 p-7 shadow-2xl backdrop-blur-xl sm:p-9 text-white">
          {/* Subtle Ambient Brand Glows */}
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 size-48 rounded-full bg-amber-500/10 blur-3xl" />

          {/* Header */}
          <div className="relative text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/25">
              <GraduationCap className="size-6 text-white" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
              {applicant ? 'Admissions Gateway' : 'Student Academic Portal'}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {applicant ? 'Applicant Sign In' : 'Student Sign In'}
            </h1>
            <p className="mt-2 text-xs text-slate-400 max-w-xs mx-auto">
              {applicant
                ? 'Sign in to continue your application and check review status.'
                : 'Access course registration, timetable, results, and services.'}
            </p>
          </div>

          {/* Persona Switcher Tabs */}
          <div className="relative mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-950/70 p-1 border border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleTabChange('official')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
                !applicant
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCheck className="size-3.5" />
              <span>Enrolled Student</span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('applicant')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
                applicant
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="size-3.5" />
              <span>Applicant</span>
            </button>
          </div>

          {/* Quick Demo Autofill Helper */}
          <div className="relative mt-4">
            {isDemoMode ? (
              <div className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-800/50 p-3 text-xs text-slate-300">
                <div className="min-w-0 pr-2">
                  <span className="inline-block rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300 mb-0.5">
                    {applicant ? 'Demo Applicant' : 'Demo Student'}
                  </span>
                  <p className="truncate font-mono text-[11px] text-slate-200">
                    {applicant ? 'applicant@example.com' : 'student@example.com'} · student0129
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDemoAutofill}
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
                      Live Backend Mode
                    </span>
                    <p className="truncate text-[11px] text-slate-400">
                      {applicant ? 'Applicant credentials' : 'Enrolled student ID'}
                    </p>
                  </div>
                  {applicant && (
                    <Link
                      to={paths.student.register}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-700/70 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:text-white"
                    >
                      Register
                    </Link>
                  )}
                </div>
              )
            )}
          </div>

          {/* Form Error */}
          {formError && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
              {formError}
            </p>
          )}

          {/* Form Fields */}
          <form onSubmit={handleSubmit} noValidate className="relative mt-5 space-y-4">
            <div>
              <label htmlFor="student-identifier" className="block text-xs font-semibold text-slate-300 mb-1.5">
                {applicant ? 'Registered Applicant Email' : 'Student Email Address or ID'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  id="student-identifier"
                  required
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  placeholder={applicant ? 'applicant@example.com' : 'student@example.com'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-10 pr-4 text-xs font-medium text-white placeholder:text-slate-500 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="student-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Account Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  id="student-password"
                  required
                  minLength={1}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your account password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            {/* Remember & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label htmlFor="student-remember" className="flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  id="student-remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="size-3.5 rounded border-slate-700 bg-slate-950 text-primary accent-primary"
                />
                <span>Remember me</span>
              </label>
              <Link to={paths.contact} className="text-xs font-semibold text-rose-300 hover:text-rose-200 hover:underline">
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 px-4 text-xs font-bold uppercase tracking-wider text-white shadow-md transition hover:bg-primary-hover active:translate-y-px disabled:opacity-60"
            >
              <span>{loading ? 'Authenticating…' : (applicant ? 'Sign In to Applications' : 'Sign In to Student Portal')}</span>
              <ArrowRight className="size-4" />
            </button>
          </form>

          {/* Footer note & Portal Switcher */}
          <div className="relative mt-6 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400 space-y-2">
            {applicant ? (
              <div>
                <span>New applicant? </span>
                <Link to={paths.admissionsApply} className="text-amber-400 font-bold hover:underline">
                  Create admission account
                </Link>
              </div>
            ) : (
              <div>
                <span>Official enrollment required. </span>
                <Link to={paths.contact} className="text-rose-300 font-bold hover:underline">
                  Need Help?
                </Link>
              </div>
            )}
            <div className="flex items-center justify-center gap-3 pt-1 text-xs text-slate-500">
              <Link to={paths.teacher.login} className="text-slate-400 hover:text-amber-400 transition-colors">
                Faculty Gateway →
              </Link>
              <span className="text-slate-700">·</span>
              <Link to={paths.admin.login} className="text-slate-400 hover:text-amber-400 transition-colors">
                Admin Gateway →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
