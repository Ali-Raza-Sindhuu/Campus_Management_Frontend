import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { sidebarCatalog } from '@/config/sidebarCatalog';
import { AdminPortalShell } from '@/admin/layouts/AdminPortalShell';
import { paths } from '@/routes/paths';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getCurrentAdmin, logout } from '@/services/authService';
import { AdminRouteGuard } from '@/admin/access/AdminRouteGuard';
import { ADMIN_ROLES, filterAdminNav, getActiveAdminRole, setActiveAdminRole, setServerUserPermissions, type AdminRole } from '@/admin/access/adminAccess';
import { getMyGroupPermissions, isAccessControlApiEnabled } from '@/admin/access/adminAccessApi';
import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';

type HrNotificationItem = {
  id: number;
  title: string | null;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

type HrNotificationEnvelope = { success: boolean; message: string; data: HrNotificationItem[] };

export function AdminLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeRole, setActiveRole] = useState<AdminRole>(() => getActiveAdminRole());
  const [permissionRevision, setPermissionRevision] = useState(0);
  const [permissionsError, setPermissionsError] = useState('');
  const currentUser = useQuery({ queryKey: ['current-admin'], queryFn: getCurrentAdmin, retry: false });
  const userId = currentUser.data?.user.id;
  const notificationsQuery = useQuery({
    queryKey: ['hr-notifications', userId],
    queryFn: async () => {
      const response = await apiDataClient.get<HrNotificationEnvelope>(endpoints.admin.hrNotifications);
      if (!response.data.success) throw new Error(response.data.message);
      return response.data.data;
    },
    enabled: Boolean(userId),
    refetchInterval: 60_000,
  });
  const markNotificationRead = useMutation({
    mutationFn: async (id: number) => apiDataClient.post(endpoints.admin.hrNotificationRead(id), {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['hr-notifications', userId] }),
  });
  const notifications = notificationsQuery.data ?? [];
  const unreadNotifications = notifications.filter((item) => !item.readAt);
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
      pendingApplications={unreadNotifications.length}
      notificationContent={notificationsQuery.isError
        ? <p role="alert" className="text-xs text-rose-700">Notifications are currently unavailable.</p>
        : notificationsQuery.isPending
          ? <p className="text-xs text-ink-muted">Loading notifications…</p>
          : notifications.length
            ? <div className="max-h-80 space-y-2 overflow-y-auto">{notifications.slice(0, 8).map((item) => <Link key={item.id} to={item.link ?? paths.admin.dashboard} onClick={() => { if (!item.readAt) markNotificationRead.mutate(item.id); }} className={`block rounded-lg p-3 text-left hover:bg-slate-50 ${item.readAt ? 'opacity-70' : 'bg-blue-50/60'}`}><p className="text-xs font-semibold text-slate-800">{item.title ?? 'HR notification'}</p><p className="mt-1 text-xs leading-5 text-slate-600">{item.message}</p><time className="mt-1 block text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</time></Link>)}</div>
            : <p className="text-xs text-ink-muted">No new notifications.</p>}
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
