import type { AdminRole, PagePermissions } from './adminAccess';
import { API_BASE_URL } from '@/services/apiClient';

const API_BASE = API_BASE_URL;
const API_PREFIX = `${API_BASE}/v1/admin/access-control`;

export interface AccessControlUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  groupIds: number[];
  groups: AccessControlGroup[];
  active: boolean;
  createdAt: string;
}

export interface AccessControlGroup {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  memberCount: number;
  permissionCount: number;
}

export interface AccessAuditRecord {
  id: string;
  actor: string;
  role: string;
  action: string;
  module: string;
  target: string;
  timestamp: string;
  result: 'Success' | 'Failed';
  details?: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${API_PREFIX}${path}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let payload: ApiEnvelope<T> | undefined;
  try {
    payload = await response.json() as ApiEnvelope<T>;
  } catch {
    throw new Error(`Access-control API returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || `Access-control API request failed (HTTP ${response.status}).`);
  }
  return payload.data;
}

export async function adminApiLogin(email: string, password: string): Promise<{ id: number; name: string; email: string | null; phone: string | null; role?: string }> {
  const response = await fetch(`${API_BASE}/v1/admin/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = await response.json() as ApiEnvelope<{ user: { id: number; name: string; email: string | null; phone: string | null; role?: string } }>;
  if (!response.ok || !payload.success) throw new Error(payload.message || `Administrator login failed (HTTP ${response.status}).`);
  return payload.data.user;
}

export async function adminApiMe(): Promise<{ user: { id: number; name: string; email: string | null; phone: string | null; role?: string }; profile: Record<string, unknown> | null }> {
  const response = await fetch(`${API_BASE}/v1/admin/me`, { credentials: 'include' });
  const payload = await response.json() as ApiEnvelope<{ user: { id: number; name: string; email: string | null; phone: string | null; role?: string }; profile: Record<string, unknown> | null }>;
  if (!response.ok || !payload.success) throw new Error(payload.message || `Administrator session check failed (HTTP ${response.status}).`);
  return payload.data;
}

export async function adminApiLogout(): Promise<void> {
  const response = await fetch(`${API_BASE}/v1/logout`, { method: 'POST', credentials: 'include' });
  if (!response.ok) throw new Error(`Administrator logout failed (HTTP ${response.status}).`);
}

export async function getAccessRoles(): Promise<Array<{ name: AdminRole; userCount: number }>> {
  return request('/roles');
}

export async function getAccessUsers(query = '', page = 1, pageSize = 25): Promise<{ items: AccessControlUser[]; total: number }> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (query.trim()) params.set('search', query.trim());
  const result = await request<{ items: Array<Omit<AccessControlUser, 'id'> & { id: number }>; total: number }>(`/users?${params}`);
  return {
    items: result.items.map((user) => ({ ...user, id: String(user.id), createdAt: String(user.createdAt) })),
    total: result.total,
  };
}

export async function createAccessUser(input: { name: string; email: string; password: string; role: AdminRole; groupIds?: number[] }): Promise<AccessControlUser> {
  const user = await request<Omit<AccessControlUser, 'id'> & { id: number }>('/users', 'POST', { ...input, groupIds: input.groupIds ?? [] });
  return { ...user, id: String(user.id), createdAt: String(user.createdAt) };
}

export async function getAccessGroups(): Promise<AccessControlGroup[]> {
  return request('/groups');
}

export async function createAccessGroup(input: { name: string; description?: string }): Promise<AccessControlGroup> {
  return request('/groups', 'POST', input);
}

export async function updateAccessGroup(id: number, input: { name: string; description?: string }): Promise<AccessControlGroup> {
  return request(`/groups/${id}`, 'PATCH', input);
}

export async function getAccessGroupPermissions(groupId: number): Promise<Record<string, PagePermissions>> {
  return request(`/groups/${groupId}/permissions`);
}

export async function saveAccessGroupPermissions(groupId: number, permissions: Record<string, PagePermissions>): Promise<Record<string, PagePermissions>> {
  return request(`/groups/${groupId}/permissions`, 'PUT', permissions);
}

export async function setAccessUserGroups(id: string, groupIds: number[]): Promise<void> {
  await request(`/users/${encodeURIComponent(id)}/groups`, 'PATCH', { groupIds });
}

export async function getMyGroupPermissions(): Promise<Record<string, PagePermissions>> {
  return request('/me/permissions');
}

export async function setAccessUserStatus(id: string, active: boolean): Promise<void> {
  await request(`/users/${encodeURIComponent(id)}/status`, 'PATCH', { active });
}

export async function resetAccessUserPassword(id: string, password: string): Promise<void> {
  await request(`/users/${encodeURIComponent(id)}/reset-password`, 'POST', { password });
}

export async function getAccessRolePermissions(role: AdminRole): Promise<Record<string, PagePermissions>> {
  return request(`/roles/${encodeURIComponent(role)}/permissions`);
}

export async function saveAccessRolePermissions(role: AdminRole, permissions: Record<string, PagePermissions>): Promise<Record<string, PagePermissions>> {
  return request(`/roles/${encodeURIComponent(role)}/permissions`, 'PUT', permissions);
}

export async function getAccessAuditLog(query = '', page = 1, pageSize = 25): Promise<{ items: AccessAuditRecord[]; total: number }> {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (query.trim()) params.set('search', query.trim());
  return request<{ items: AccessAuditRecord[]; total: number }>(`/audit-log?${params}`);
}

