import { AuthLayout } from '@/layouts/AuthLayout';

/**
 * Public shell for the admission login and registration pages.
 *
 * Admission pages must render independently from the student portal. In
 * particular, do not run a session redirect here: the two portals have
 * separate accounts and a portal session must never replace this page.
 */
export function AdmissionGuestLayout() {
  return <AuthLayout tone="student" />;
}
