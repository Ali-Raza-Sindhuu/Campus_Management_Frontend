import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Eye, EyeOff, GraduationCap, Lock, ShieldCheck, User, Workflow } from 'lucide-react';
import { loginAdmin } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { isDemoMode } from '@/lib/dataMode';
import { paths } from '@/routes/paths';
import { university } from '@/data/university';
import { isAccessControlApiEnabled } from '@/admin/access/adminAccessApi';
import adminLoginImage from '@/assets/admin-login.jfif';

const features = [
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Security',
    text: 'Every action is permission-controlled and protects student and staff records.',
    tone: 'bg-emerald-400/15 text-emerald-300',
  },
  {
    icon: Activity,
    title: 'Real-Time Campus Analytics',
    text: 'Live dashboards for enrollment, attendance, fees and department performance.',
    tone: 'bg-amber-400/15 text-amber-300',
  },
  {
    icon: Workflow,
    title: 'Integrated Academic Workflows',
    text: 'One connected process from admission and registration to graduation.',
    tone: 'bg-rose-400/15 text-rose-300',
  },
];

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState(
    isDemoMode && !isAccessControlApiEnabled() ? 'admin@northbridge-university.edu' : ''
  );
  const [password, setPassword] = useState(
    isDemoMode && !isAccessControlApiEnabled() ? 'AdminDemo2026!' : ''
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
      // The backend still receives this value as `email`.
      await loginAdmin({ email: username.trim(), password });
      navigate(paths.admin.root, { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to sign in with those administrator credentials.'));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20';

  return (
    // Fixed, non-scrolling full-screen layer (scroll only as a fallback on very small phones).
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 lg:overflow-hidden">
      <div className="grid h-full min-h-0 lg:grid-cols-2">
        {/* ───────── Left: image panel ───────── */}
        <aside className="relative hidden h-full overflow-hidden bg-[#30353d] text-white lg:flex lg:flex-col lg:justify-center lg:px-14">
          {/* Background image */}
          <img
            src={adminLoginImage}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover"
          />
          {/* Charcoal overlay (not too dark) */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#3b414a]/90 via-[#30353d]/85 to-[#272b32]/90" />
          <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-amber-500/10 blur-3xl" />

          <div className="relative">
            <Link to="/" aria-label="Go to NorthBridge University website" className="inline-flex items-center gap-4">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/30 transition hover:scale-105">
                <GraduationCap className="size-7 text-white" />
              </div>
              <div>
                <p className="text-2xl font-extrabold leading-none tracking-tight">NorthBridge</p>
                <p className="mt-1 text-sm text-amber-300">University Administration Portal</p>
              </div>
            </Link>

            <h2 className="mt-8 text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
              Campus Management,
              <br />
              Simplified.
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-slate-200 [@media(max-height:720px)]:hidden">
              Empowering university staff with one secure workspace for admissions, academics, finance and
              everything in between.
            </p>

            <div className="mt-7 space-y-3">
              {features.map(({ icon: Icon, title, text, tone }) => (
                <div
                  key={title}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-3.5 backdrop-blur-sm"
                >
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-0.5 text-xs text-slate-200 [@media(max-height:760px)]:hidden">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ───────── Right: sign-in ───────── */}
        <main className="flex h-full min-h-0 flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-white to-rose-50/60 px-4 py-6 sm:px-8">
          <div className="w-full max-w-[440px]">
            <Link to="/" aria-label="Go to NorthBridge University website" className="mb-4 flex items-center gap-3 lg:hidden">
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary shadow-md shadow-primary/25">
                <GraduationCap className="size-6 text-white" />
              </div>
              <div>
                <p className="text-lg font-extrabold leading-none text-slate-900">NorthBridge</p>
                <p className="mt-0.5 text-xs text-slate-500">University Administration Portal</p>
              </div>
            </Link>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Welcome Back</h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Sign in with your verified staff credentials to manage campus operations.
              </p>

              {error && (
                <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                  {error}
                </p>
              )}

              <form onSubmit={submit} noValidate className="mt-5 space-y-4">
                <div>
                  <label htmlFor="admin-username" className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Username
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="admin-username"
                      required
                      type="text"
                      autoComplete="username"
                      placeholder="Enter your username"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      className={`${inputClass} pr-4`}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-800">
                      Password
                    </label>
                    <a
                      href={`mailto:${university.contact.generalEmail}?subject=${encodeURIComponent('Admin password reset request')}`}
                      tabIndex={-1}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Forgot password?
                    </a>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="admin-password"
                      required
                      minLength={1}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <label htmlFor="admin-stay-logged-in" className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                  <input
                    id="admin-stay-logged-in"
                    type="checkbox"
                    checked={stayLoggedIn}
                    onChange={(event) => setStayLoggedIn(event.target.checked)}
                    className="size-4 rounded border-slate-300 accent-primary"
                  />
                  <span>Remember me for 30 days</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-md shadow-primary/25 transition hover:bg-primary-hover active:translate-y-px disabled:opacity-60"
                >
                  <Lock className="size-4" />
                  <span>{loading ? 'Authenticating…' : 'Sign in to Workspace'}</span>
                  {!loading && <ArrowRight className="size-4" />}
                </button>
              </form>

              <div className="mt-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                <span>Secure login</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="mt-3 flex items-center justify-center gap-5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="size-3.5" /> SSL Encrypted
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" /> Authorized Staff Only
                </span>
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-slate-400">
              © {new Date().getFullYear()} NorthBridge University. Restricted to authorized personnel only.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}