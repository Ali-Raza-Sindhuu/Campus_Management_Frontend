import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { canAccessAdminPath, getActiveAdminRole, type AdminRole } from './adminAccess';

export function AdminRouteGuard({ children, role }: { children: ReactNode; role?: AdminRole | null }) {
  const location = useLocation();
  const activeRole = role === undefined ? getActiveAdminRole() : role;
  if (canAccessAdminPath(`${location.pathname}${location.hash}`, 'view', activeRole)) return <>{children}</>;

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-700"><LockKeyhole className="size-6" /></span>
      <h1 className="mt-4 text-xl font-bold text-slate-900">Access restricted</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Your assigned group permissions do not allow you to view this page. Ask a Super Administrator to update your group access.</p>
      <Link to="/admin/dashboard" className="mt-5 inline-flex rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white">Return to dashboard</Link>
    </div>
  );
}
