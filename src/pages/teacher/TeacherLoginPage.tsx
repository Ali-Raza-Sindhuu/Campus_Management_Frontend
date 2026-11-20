import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { loginTeacher } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import { isDemoMode } from '@/lib/dataMode';
import teacherLoginBg from '@/assets/teacher-login.jfif';

export function TeacherLoginPage() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState(isDemoMode ? 'teacher@example.com' : '');
  const [password, setPassword] = useState(isDemoMode ? 'teacher0129' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [stayLoggedIn, setStayLoggedIn] = useState(true);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    if (!identifier.trim()) {
      setFormError('Please enter your faculty email address.');
      return;
    }
    if (!password) {
      setFormError('Please enter your account password.');
      return;
    }

    setLoading(true);
    try {
      await loginTeacher({ email: identifier.trim(), password });
      navigate(paths.teacher.dashboard, { replace: true });
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        setFormError('Faculty authentication route is not provisioned on this backend deployment. Please switch to Demo Mode to explore the Teacher Portal.');
      } else {
        setFormError(getApiErrorMessage(err, 'Invalid credentials. Please verify your faculty email and password.'));
      }
    } finally {
      setLoading(false);
    }
  }

  function handleDemoAutofill() {
    setIdentifier('teacher@example.com');
    setPassword('teacher0129');
    setFormError('');
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12 text-white font-sans bg-slate-950">
      {/* Background Image with Cinematic Vignette */}
      <img
        src={teacherLoginBg}
        alt="NorthBridge Faculty Campus"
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
            Faculty Gateway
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
              <BookOpen className="size-6 text-white" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Academic Faculty Portal
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Faculty Workspace Sign In
            </h1>
            <p className="mt-2 text-xs text-slate-400 max-w-xs mx-auto">
              Manage assigned courses, mark class attendance, enter assessment marks, and post resources.
            </p>
          </div>

          {/* Quick Demo Autofill Helper */}
          <div className="relative mt-5">
            {isDemoMode ? (
              <div className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-800/50 p-3 text-xs text-slate-300">
                <div className="min-w-0 pr-2">
                  <span className="inline-block rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300 mb-0.5">
                    Demo Faculty
                  </span>
                  <p className="truncate font-mono text-[11px] text-slate-200">
                    teacher@example.com · teacher0129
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
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <span className="font-semibold">Backend API Notice:</span> Live backend provisions Admin, Student, and Applicant accounts. Faculty workflows are demonstrated in Demo Mode.
              </div>
            )}
          </div>

          {/* Form Error */}
          {formError && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-rose-400" />
              <span>{formError}</span>
            </div>
          )}

          {/* Form Fields */}
          <form onSubmit={handleSubmit} noValidate className="relative mt-5 space-y-4">
            <div>
              <label htmlFor="teacher-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Faculty Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  id="teacher-email"
                  required
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  placeholder="e.g. arjun.sharma@example.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-10 pr-4 text-xs font-medium text-white placeholder:text-slate-500 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="teacher-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Account Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  id="teacher-password"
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
              <label htmlFor="teacher-remember" className="flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  id="teacher-remember"
                  type="checkbox"
                  checked={stayLoggedIn}
                  onChange={(e) => setStayLoggedIn(e.target.checked)}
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
              <span>{loading ? 'Authenticating…' : 'Log In to Faculty Portal'}</span>
              <ArrowRight className="size-4" />
            </button>
          </form>

          {/* Footer note & Portal Switcher */}
          <div className="relative mt-6 border-t border-slate-800/80 pt-4 text-center text-[11px] text-slate-400 space-y-2">
            <p className="text-slate-500">University-issued faculty credentials only · Registrar Desk support.</p>
            <div className="flex items-center justify-center gap-3 pt-1 text-xs">
              <Link to={paths.student.portalLogin} className="text-slate-400 hover:text-amber-400 transition-colors">
                Student Portal →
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
