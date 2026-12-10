import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, GraduationCap, Lock, ShieldCheck, User } from 'lucide-react';
import { loginAdmin } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import { notifications } from '@/shared/ui/notifications';
import educationIllustration from '@/assets/admin-education-illustration.svg';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [stayLoggedIn, setStayLoggedIn] = useState(true);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      await loginAdmin({ username: username.trim(), password });
      notifications.success('Signed in successfully', 'Welcome to the workspace.');
      navigate(paths.admin.root, { replace: true });
    } catch (requestError) {
      notifications.error('Sign-in failed', getApiErrorMessage(requestError, 'Unable to sign in with those administrator credentials.'));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-white/70 bg-white py-3 pl-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-rose-200 focus:ring-4 focus:ring-white/20';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f7f4f4] p-4 sm:p-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_24px_80px_-28px_rgba(54,19,32,0.28)] lg:min-h-[640px] lg:grid-cols-2">
        <section className="relative flex min-h-[620px] flex-col overflow-hidden bg-[#881337] px-6 py-7 text-white sm:px-10 sm:py-9 lg:px-14 lg:py-11">
          <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-40 size-[26rem] rounded-full border border-white/15" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 size-[22rem] rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 -left-24 size-80 rounded-full border border-white/15" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-16 size-64 rounded-full border border-white/10" />

          <header className="relative flex items-center justify-between gap-4">
            <Link to="/" aria-label="Go to NorthBridge University website" className="inline-flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <GraduationCap className="size-6 text-white" />
              </span>
              <span>
                <span className="block text-lg font-extrabold leading-none tracking-tight">NorthBridge</span>
                <span className="mt-1 block text-[10px] font-medium tracking-[0.12em] text-rose-100">UNIVERSITY</span>
              </span>
            </Link>
            <span className="shrink-0 rounded-full border border-white/25 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-rose-50 sm:text-xs">
              SUPER ADMIN
            </span>
          </header>

          <div className="relative m-auto w-full max-w-md py-10">
            <p className="text-xs font-bold tracking-[0.2em] text-rose-200">ADMINISTRATOR ACCESS</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Login</h1>
            <p className="mt-2 text-sm font-medium text-rose-100">Welcome back! Sign in to your workspace.</p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="admin-username" className="mb-2 block !text-sm font-semibold !text-white">
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#881337]/65" aria-hidden="true" />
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
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="admin-password" className="block !text-sm font-semibold !text-white">
                    Password
                  </label>
                  <Link to={paths.contact} className="text-xs font-semibold text-rose-100 underline-offset-4 hover:underline">
                    Need access help?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#881337]/65" aria-hidden="true" />
                  <input
                    id="admin-password"
                    required
                    minLength={1}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#881337]"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <label htmlFor="admin-stay-logged-in" className="flex cursor-pointer items-center gap-2.5 !text-sm !text-rose-50">
                <input
                  id="admin-stay-logged-in"
                  type="checkbox"
                  checked={stayLoggedIn}
                  onChange={(event) => setStayLoggedIn(event.target.checked)}
                  className="size-4 rounded border-white/60 !accent-white"
                />
                <span>Remember me</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full !min-h-14 items-center justify-center gap-2 rounded-xl bg-[#70102b] !px-4 !py-3.5 !text-sm font-bold text-white shadow-lg shadow-[#4c0b20]/20 transition hover:bg-[#5e0d24] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{loading ? 'Authenticating…' : 'Login'}</span>
                {!loading && <ArrowRight className="size-4" aria-hidden="true" />}
              </button>
            </form>

            <div className="mt-7 flex items-center justify-center gap-2 text-xs text-rose-100/90">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span>Secure access for authorized staff</span>
            </div>
          </div>

          <p className="relative text-center text-[11px] text-rose-100/75">
            © {new Date().getFullYear()} NorthBridge University
          </p>
        </section>

        <aside className="hidden items-center justify-center bg-white px-8 py-12 lg:flex xl:px-14">
          <div className="w-full max-w-[500px] text-center">
            <img
              src={educationIllustration}
              alt="3D-style illustration of books, a graduation cap, and a diploma"
              className="mx-auto w-full"
            />
            <p className="mt-3 text-xs font-semibold tracking-[0.18em] text-[#881337]/70">
              NORTHBRIDGE UNIVERSITY · ADMINISTRATION PORTAL
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
