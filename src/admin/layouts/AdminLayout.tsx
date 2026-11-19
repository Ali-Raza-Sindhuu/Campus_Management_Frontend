import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Outlet, useNavigate } from 'react-router-dom';
import { sidebarCatalog } from '@/config/sidebarCatalog';
import { AdminPortalShell } from '@/admin/layouts/AdminPortalShell';
import { paths } from '@/routes/paths';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getCurrentAdmin, logout } from '@/services/authService';
import { AdminRouteGuard } from '@/admin/access/AdminRouteGuard';
import { filterAdminNav, getActiveAdminRole, setActiveAdminRole, type AdminRole } from '@/admin/access/adminAccess';

export function AdminLayout() {
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState<AdminRole>(() => getActiveAdminRole());
  const currentUser = useQuery({ queryKey: ['current-admin'], queryFn: getCurrentAdmin, retry: false });
  const navGroups = useMemo(() => filterAdminNav(sidebarCatalog, activeRole), [activeRole]);

  useEffect(() => {
    function onPermissionsChanged(event: Event) {
      const customEvent = event as CustomEvent<{ role?: AdminRole }>;
      setActiveRole(customEvent.detail?.role ?? getActiveAdminRole());
    }
    window.addEventListener('northbridge-permissions-changed', onPermissionsChanged);
    return () => window.removeEventListener('northbridge-permissions-changed', onPermissionsChanged);
  }, []);

  function handleRoleChange(role: AdminRole) {
    setActiveAdminRole(role);
    setActiveRole(role);
    navigate(paths.admin.dashboard, { replace: true });
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate(paths.admin.login);
    }
  }

  return (
    <AdminPortalShell
      navGroups={navGroups}
      user={currentUser.data?.user ?? null}
      userError={currentUser.error ? getApiErrorMessage(currentUser.error, 'Unable to load your account details.') : undefined}
      pendingApplications={0}
      notificationContent={<p className="text-xs text-ink-muted">No new notifications in this demo workspace.</p>}
      activeRole={activeRole}
      onRoleChange={handleRoleChange}
      onLogout={handleLogout}
    >
      <AdminRouteGuard role={activeRole}><Outlet /></AdminRouteGuard>
    </AdminPortalShell>
  );
}
