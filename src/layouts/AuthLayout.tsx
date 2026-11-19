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
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10 text-white font-sans">
      <img src={adminLoginBg} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#04203d]/88 via-[#03182c]/82 to-[#020f1c]/92" />
      <div className="relative z-10 w-full"><Outlet /></div>
    </main>
  );
}