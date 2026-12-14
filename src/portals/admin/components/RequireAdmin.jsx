import { Navigate, useLocation } from 'react-router-dom';
import { useMe } from '@/features/identity/queries';
import { ErrorState } from '@/shared/ui';
import { BrandMark } from './Brand';

function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-ink-50" role="status" aria-label="Loading the admin portal">
      <BrandMark className="size-12 animate-pulse" />
      <span className="h-1 w-32 overflow-hidden rounded-full bg-ink-200"><span className="block h-full w-1/2 animate-[shimmer_1s_ease-in-out_infinite] rounded-full bg-brand-600" /></span>
    </div>
  );
}

/** Gate for every /admin page: signed in → in the admin portal → password changed (docs/01 §3). */
export function RequireAdmin({ children }) {
  const { data: me, isPending, isError, error, refetch } = useMe();
  const location = useLocation();
  const next = encodeURIComponent(location.pathname + location.search);
  if (isPending) return <Splash />;
  if (isError) {
    if (error.status === 401) return <Navigate to={`/admin/login?next=${next}`} replace />;
    return <div className="flex min-h-screen items-center justify-center p-6"><ErrorState error={error} onRetry={refetch} className="max-w-md" /></div>;
  }
  if (!me.portals.includes('admin')) return <Navigate to="/admin/login?denied=1" replace />;
  if (me.user.mustChangePassword) return <Navigate to="/admin/change-password" replace />;
  return children;
}
