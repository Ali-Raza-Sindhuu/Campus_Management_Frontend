import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Outlet, useNavigate } from 'react-router-dom';
import { sidebarCatalog } from '@/config/sidebarCatalog';
import { AdminPortalShell } from '@/admin/layouts/AdminPortalShell';
import { paths } from '@/routes/paths';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getCurrentAdmin, logout } from '@/services/authService';
import { AdminRouteGuard } from '@/admin/access/AdminRouteGuard';
import { ADMIN_ROLES, filterAdminNav, getActiveAdminRole, setActiveAdminRole, setServerUserPermissions, type AdminRole } from '@/admin/access/adminAccess';
import { getMyGroupPermissions, isAccessControlApiEnabled } from '@/admin/access/adminAccessApi';

export function AdminLayout() {
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState<AdminRole>(() => getActiveAdminRole());
  const [permissionRevision, setPermissionRevision] = useState(0);
  const [permissionsError, setPermissionsError] = useState('');
  const currentUser = useQuery({ queryKey: ['current-admin'], queryFn: getCurrentAdmin, retry: false });
  const navGroups = useMemo(() => filterAdminNav(sidebarCatalog, activeRole), [activeRole, permissionRevision]);

  useEffect(() => {
    if (!isAccessControlApiEnabled() || !currentUser.data?.user.role) return;
    const role = ADMIN_ROLES.find((item) => item.id === currentUser.data?.user.role)?.id;
    if (!role) return;
    setActiveAdminRole(role);
    setActiveRole(role);
    setPermissionsError('');
    void getMyGroupPermissions().then((permissions) => {
      setServerUserPermissions(permissions);
      setPermissionRevision((revision) => revision + 1);
      window.dispatchEvent(new CustomEvent('northbridge-permissions-changed', { detail: { role } }));
    }).catch((error: unknown) => {
      setPermissionsError(error instanceof Error ? error.message : 'Unable to load your group permissions.');
    });
  }, [currentUser.data?.user.role]);

  useEffect(() => {
    function onPermissionsChanged(event: Event) {
      const customEvent = event as CustomEvent<{ role?: AdminRole }>;
      setActiveRole(customEvent.detail?.role ?? getActiveAdminRole());
      setPermissionRevision((revision) => revision + 1);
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
      canChangeRole={currentUser.data?.user.role === 'SUPER_ADMIN'}
      onRoleChange={handleRoleChange}
      onLogout={handleLogout}
    >
      {permissionsError && <p role="alert" className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{permissionsError}</p>}
      <AdminRouteGuard role={activeRole}><Outlet /></AdminRouteGuard>
    </AdminPortalShell>
  );
}
