import { Outlet } from 'react-router-dom';
import adminLoginBg from '@/assets/admin-login.jfif';

interface AuthLayoutProps {
  /** `student` for the public-facing student forms, `admin` for the administrator sign-in. */
  tone?: 'student' | 'admin';
}

/**
 * Centered shell for sign-in and registration screens.
 * When tone is 'student', renders full-bleed without forced outer padding.
 * The `admin` branch renders the full-bleed campus photo + dark navy overlay
 * used by the Administrator Login screen only.
 *
 * NOTE: drop the reference campus photo (lake/mountain shot) into
 * `src/assets/admin-login-bg.jpg` — this file is not included in the repo.
 */
export function AuthLayout({ tone = 'student' }: AuthLayoutProps) {
  if (tone === 'student') {
    return <Outlet />;
  }
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12 text-white font-sans bg-slate-950">
      <img src={adminLoginBg} alt="NorthBridge University Campus" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center scale-105" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/50 to-slate-950/85 backdrop-blur-[1px]" />
      <div className="relative z-10 w-full"><Outlet /></div>
    </main>
  );
}