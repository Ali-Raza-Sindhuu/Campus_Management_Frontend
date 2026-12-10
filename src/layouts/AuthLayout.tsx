import { Outlet } from 'react-router-dom';

interface AuthLayoutProps {
  /** `student` for the public-facing student forms, `admin` for the administrator sign-in. */
  tone?: 'student' | 'admin';
}

/**
 * Centered shell for sign-in and registration screens.
 * When tone is 'student', renders full-bleed without forced outer padding.
 */
export function AuthLayout(_props: AuthLayoutProps) {
  return <Outlet />;
}