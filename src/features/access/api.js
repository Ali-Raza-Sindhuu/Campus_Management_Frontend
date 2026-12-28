import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL, del, get, post, request } from '@/shared/api/httpClient';

/** Users, roles, sessions and audit log — backend `/admin/access/*` (docs/13 §14.0, SE1–SE10). */
const root = 'admin/access';
const put = (path, body) => request(path, { method: 'PUT', body });
const list = async (path, params, signal) => { const { data, meta } = await request(path, { params, signal }); return { rows: data, meta }; };

export const useUsers = (params) => useQuery({ queryKey: ['access', 'users', params], queryFn: ({ signal }) => list(`${root}/users`, params, signal), placeholderData: (previous) => previous });
export const useUserCounts = () => useQuery({ queryKey: ['access', 'user-counts'], queryFn: ({ signal }) => get(`${root}/users/counts`, undefined, signal) });
export const useUser = (id) => useQuery({ queryKey: ['access', 'user', String(id)], queryFn: ({ signal }) => get(`${root}/users/${id}`, undefined, signal), enabled: Boolean(id) });
export const useRoles = (enabled = true) => useQuery({ queryKey: ['access', 'roles'], queryFn: ({ signal }) => get(`${root}/roles`, undefined, signal), enabled });
/** Departments and faculties a scoped role can be given for (RS1). */
export const useRoleScopes = (enabled = true) => useQuery({ queryKey: ['access', 'scopes'], queryFn: ({ signal }) => get(`${root}/scopes`, undefined, signal), enabled, staleTime: 300_000 });
export const useRole = (id) => useQuery({ queryKey: ['access', 'role', String(id)], queryFn: ({ signal }) => get(`${root}/roles/${id}`, undefined, signal), enabled: Boolean(id) });
export const usePermissions = () => useQuery({ queryKey: ['access', 'permissions'], queryFn: ({ signal }) => get(`${root}/permissions`, undefined, signal), staleTime: 300_000 });
export const useLiveSessions = (params) => useQuery({ queryKey: ['access', 'sessions', params], queryFn: ({ signal }) => get(`${root}/sessions`, params, signal), refetchInterval: 60_000, placeholderData: (previous) => previous });
export const useAuditLog = (params) => useQuery({ queryKey: ['access', 'audit', params], queryFn: ({ signal }) => list(`${root}/audit-log`, params, signal), placeholderData: (previous) => previous });
export const useAuditFilters = () => useQuery({ queryKey: ['access', 'audit-filters'], queryFn: ({ signal }) => get(`${root}/audit-log/filters`, undefined, signal) });
export const useAuditEntry = (id) => useQuery({ queryKey: ['access', 'audit-entry', String(id)], queryFn: ({ signal }) => get(`${root}/audit-log/${id}`, undefined, signal), enabled: Boolean(id) });

export const createUser = (body) => post(`${root}/users`, body);
export const updateUser = ({ id, ...body }) => put(`${root}/users/${id}`, body);
export const setUserRoles = ({ id, roles }) => put(`${root}/users/${id}/roles`, { roles });
export const setUserStatus = ({ id, ...body }) => post(`${root}/users/${id}/status`, body);
export const resetPassword = (id) => post(`${root}/users/${id}/reset-password`);
export const removeTwoStep = (id) => post(`admin/access/users/${id}/two-step-off`);
export const unlockUser = (id) => post(`admin/security/users/${id}/unlock`);
export const endUserSessions = (id) => post(`${root}/users/${id}/end-sessions`);
export const endSession = (id) => del(`admin/security/sessions/${id}`);
export const createRole = (body) => post(`${root}/roles`, body);
export const updateRole = ({ id, ...body }) => put(`${root}/roles/${id}`, body);
export const deleteRole = (id) => del(`${root}/roles/${id}`);

/** Every change refreshes the whole module: a role change shows in users, permissions and the log. */
export function useAccessMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => { client.invalidateQueries({ queryKey: ['access'] }); client.invalidateQueries({ queryKey: ['admin', 'security'] }); } });
}

export async function downloadAuditLog(params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  const response = await fetch(`${API_BASE_URL}/${root}/audit-log/export?${query}`, { credentials: 'include' });
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message ?? 'The file could not be made.');
  const url = URL.createObjectURL(await response.blob());
  Object.assign(document.createElement('a'), { href: url, download: 'audit-log.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
