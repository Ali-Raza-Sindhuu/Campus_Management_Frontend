import { AuthShell } from '@/shared/ui/AuthShell';
import { BrandMark } from './Brand';

/** Admin sign-in and password pages — the shared AuthShell. */
export function AuthLayout({ children }) {
  return (
    <AuthShell brand={<BrandMark />} portal="admin" label="Administration" image="/images/login-admin.jpg" headline="Run the whole university from one place." footer="Authorised staff only. Sign-ins are recorded.">
      {children}
    </AuthShell>
  );
}
