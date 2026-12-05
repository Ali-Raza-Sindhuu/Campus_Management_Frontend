import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { sidebarCatalog } from '@/config/sidebarCatalog';
import { AdminPortalShell } from '@/admin/layouts/AdminPortalShell';
import { paths } from '@/routes/paths';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getCurrentAdmin, logout } from '@/services/authService';
import { AdminRouteGuard } from '@/admin/access/AdminRouteGuard';
import { ADMIN_ROLES, filterAdminNav, setAuthenticatedAdminRole, setServerUserPermissions } from '@/admin/access/adminAccess';
import { getMyGroupPermissions } from '@/admin/access/adminAccessApi';
import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { getAcademicSidebarBadges } from '@/services/academicModuleService';
import type { NavItem } from '@/config/sidebarCatalog';

type HrNotificationItem = {
  id: number;
  title: string | null;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

type HrNotificationEnvelope = { success: boolean; message: string; data: HrNotificationItem[] };

// UI-only placeholder counts until the Admission dashboard has live data.
const ADMISSION_SIDEBAR_COUNTS: Record<string, number> = {
  'Document Scrutiny': 12,
  'Offers and Letters': 4,
  'Application Payments': 8,
  'Applicant Grievances': 3,
};
// UI-only SIS placeholder counts until the SIS dashboard has live data.
const SIS_SIDEBAR_COUNTS: Record<string, number> = {
  'Data Correction Requests': 7,
  'Student Documents': 18,
  'Status Changes': 5,
  'Graduation and Clearance': 11,
};

export function AdminLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [permissionRevision, setPermissionRevision] = useState(0);
  const [permissionsError, setPermissionsError] = useState('');
  const currentUser = useQuery({ queryKey: ['current-admin'], queryFn: getCurrentAdmin, retry: false });
  const userId = currentUser.data?.user.id;
  const activeRole = ADMIN_ROLES.find((item) => item.id === currentUser.data?.user.role)?.id ?? null;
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
  const academicBadges = useQuery({ queryKey: ['academic-sidebar-badges'], queryFn: getAcademicSidebarBadges, refetchInterval: 180_000, retry: false });
  const unreadNotifications = notifications.filter((item) => !item.readAt);
  const navGroups = useMemo(() => {
    const badges = academicBadges.data ?? {};
    const badgeByLabel: Record<string, number | undefined> = { 'Add/Drop Requests': badges.pendingAddDropRequests, 'Advisor Approvals': badges.pendingAdvisorApprovals, 'Result Approval and Publishing': badges.resultsAwaitingApproval, 'Publishing Queue': badges.programOfferingsInReview, Curricula: badges.curriculaInDraft, ...ADMISSION_SIDEBAR_COUNTS, ...SIS_SIDEBAR_COUNTS };
    const decorate = (items: NavItem[]): NavItem[] => items.map((item) => item.kind === 'link' ? { ...item, count: badgeByLabel[item.label] } : { ...item, children: decorate(item.children) });
    return filterAdminNav(sidebarCatalog.map((section) => ({ ...section, items: decorate(section.items) })), activeRole);
  }, [academicBadges.data, activeRole, permissionRevision]);

  useEffect(() => {
    setAuthenticatedAdminRole(activeRole);
    setServerUserPermissions(null);
    if (!activeRole || !userId) return;
    setPermissionsError('');
    void getMyGroupPermissions().then((permissions) => {
      setServerUserPermissions(permissions);
      setPermissionRevision((revision) => revision + 1);
    }).catch((error: unknown) => {
      setPermissionsError(error instanceof Error ? error.message : 'Unable to load your group permissions.');
    });
  }, [activeRole, userId]);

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
      onLogout={handleLogout}
    >
      {permissionsError && <p role="alert" className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{permissionsError}</p>}
      {currentUser.isPending
        ? <p role="status" className="p-6 text-sm text-slate-500">Loading administrator session…</p>
        : <AdminRouteGuard role={activeRole}><Outlet /></AdminRouteGuard>}
    </AdminPortalShell>
  );
}
