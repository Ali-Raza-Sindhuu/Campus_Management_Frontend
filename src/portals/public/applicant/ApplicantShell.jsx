import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useApplicant, useApplicantSignOut } from '@/features/applicant/queries';
import { ErrorState } from '@/shared/ui';
import { BrandLoader } from '@/shared/ui/Loader';
import { cn } from '@/shared/lib/cn';

const tab = ({ isActive }) => cn('flex h-12 items-center border-b-[3px] pt-[3px] text-[14px] font-semibold transition-colors', isActive ? 'border-white text-white' : 'border-transparent text-white/75 hover:text-white');

/** The applicant's own pages — docs/12 "Applicant Portal": the website stays around them, one dark bar says whose account this is. */
export function ApplicantShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const me = useApplicant();
  const signOut = useApplicantSignOut();
  if (me.isPending) return <BrandLoader />;
  if (me.isError) return <div className="container-page py-16"><ErrorState error={me.error} onRetry={me.refetch} /></div>;
  if (!me.data) return <Navigate to={`/apply/login?next=${encodeURIComponent(pathname)}`} replace />;
  if (me.data.mustChangePassword && pathname !== '/apply/password') return <Navigate to="/apply/password" replace />;
  return (
    <>
      <div className="bg-side-900 text-night-0">
        <div className="container-page flex items-center gap-6">
          <p className="hidden min-w-0 flex-1 truncate font-display text-[17px] sm:block">{me.data.fullName}</p>
          <nav aria-label="Your account" className="flex gap-6">
            {!me.data.mustChangePassword && <><NavLink to="/apply/home" className={({ isActive }) => tab({ isActive: isActive || pathname.startsWith('/apply/applications/') })}>My applications</NavLink><NavLink to="/apply/account" className={tab}>Account</NavLink></>}
          </nav>
          <button type="button" onClick={() => signOut.mutate(undefined, { onSettled: () => navigate('/apply/login', { replace: true }) })} className="ml-auto flex h-12 items-center gap-2 text-[14px] font-semibold text-white/75 hover:text-white sm:ml-0">
            <LogOut className="size-4" aria-hidden="true" /><span className="max-sm:sr-only">Sign out</span>
          </button>
        </div>
      </div>
      <Outlet />
    </>
  );
}

/** Title line of an applicant page. */
export const AccountHead = ({ title, back, children }) => (
  <div className="mb-7">
    {back && <Link to={back.to} className="mb-3 inline-block text-[13.5px] font-semibold text-brand-700 hover:underline">{back.label}</Link>}
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-[30px] font-medium leading-[1.12] text-ink-950 md:text-[38px]">{title}</h1>
      {children}
    </div>
  </div>
);
