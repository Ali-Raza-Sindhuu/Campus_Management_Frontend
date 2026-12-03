import type { AdminRole, PagePermissions } from './adminAccess';
import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import { ApiError } from '@/shared/api/errors';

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

async function request<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' = 'GET',
  body?: unknown,
  params?: Record<string, string | number>,
): Promise<T> {
  const response = method === 'GET'
    ? await apiDataClient.get<ApiEnvelope<T>>(path, { params })
    : method === 'POST'
      ? await apiDataClient.post<ApiEnvelope<T>>(path, body, { params })
      : method === 'PUT'
        ? await apiDataClient.put<ApiEnvelope<T>>(path, body, { params })
        : await apiDataClient.patch<ApiEnvelope<T>>(path, body, { params });
  const payload = response.data;
  if (!payload?.success) throw new ApiError(200, payload?.message || 'Access-control API request failed.');
  return payload.data;
}

export async function adminApiLogin(email: string, password: string): Promise<{ id: number; name: string; email: string | null; phone: string | null; role?: string }> {
  const result = await request<{ user: { id: number; name: string; email: string | null; phone: string | null; role?: string } }>(
    apiEndpoints.accessControl.login,
    'POST',
    { email, password },
  );
  return result.user;
}

export function adminApiMe(): Promise<{ user: { id: number; name: string; email: string | null; phone: string | null; role?: string }; profile: Record<string, unknown> | null }> {
  return request(apiEndpoints.accessControl.me);
}

export async function adminApiLogout(): Promise<void> {
  await apiDataClient.post(apiEndpoints.accessControl.logout);
}

export function getAccessRoles(): Promise<Array<{ name: AdminRole; userCount: number }>> {
  return request(apiEndpoints.accessControl.roles);
}

export async function getAccessUsers(query = '', page = 1, pageSize = 25): Promise<{ items: AccessControlUser[]; total: number }> {
  const result = await request<{ items: Array<Omit<AccessControlUser, 'id'> & { id: number }>; total: number }>(
    apiEndpoints.accessControl.users,
    'GET',
    undefined,
    { page, pageSize, ...(query.trim() ? { search: query.trim() } : {}) },
  );
  return {
    items: result.items.map((user) => ({ ...user, id: String(user.id), createdAt: String(user.createdAt) })),
    total: result.total,
  };
}

export async function createAccessUser(input: { name: string; email: string; password: string; role: AdminRole; groupIds?: number[] }): Promise<AccessControlUser> {
  const user = await request<Omit<AccessControlUser, 'id'> & { id: number }>(
    apiEndpoints.accessControl.users,
    'POST',
    { ...input, groupIds: input.groupIds ?? [] },
  );
  return { ...user, id: String(user.id), createdAt: String(user.createdAt) };
}

export function getAccessGroups(): Promise<AccessControlGroup[]> {
  return request(apiEndpoints.accessControl.groups);
}

export function createAccessGroup(input: { name: string; description?: string }): Promise<AccessControlGroup> {
  return request(apiEndpoints.accessControl.groups, 'POST', input);
}

export function updateAccessGroup(id: number, input: { name: string; description?: string }): Promise<AccessControlGroup> {
  return request(apiEndpoints.accessControl.group(id), 'PATCH', input);
}

export function getAccessGroupPermissions(groupId: number): Promise<Record<string, PagePermissions>> {
  return request(apiEndpoints.accessControl.groupPermissions(groupId));
}

export function saveAccessGroupPermissions(groupId: number, permissions: Record<string, PagePermissions>): Promise<Record<string, PagePermissions>> {
  return request(apiEndpoints.accessControl.groupPermissions(groupId), 'PUT', permissions);
}

export async function setAccessUserGroups(id: string, groupIds: number[]): Promise<void> {
  await request(apiEndpoints.accessControl.userGroups(id), 'PATCH', { groupIds });
}

export function getMyGroupPermissions(): Promise<Record<string, PagePermissions>> {
  return request(apiEndpoints.accessControl.myPermissions);
}

export async function setAccessUserStatus(id: string, active: boolean): Promise<void> {
  await request(apiEndpoints.accessControl.userStatus(id), 'PATCH', { active });
}

export async function resetAccessUserPassword(id: string, password: string): Promise<void> {
  await request(apiEndpoints.accessControl.resetUserPassword(id), 'POST', { password });
}

export function getAccessRolePermissions(role: AdminRole): Promise<Record<string, PagePermissions>> {
  return request(apiEndpoints.accessControl.rolePermissions(role));
}

export function saveAccessRolePermissions(role: AdminRole, permissions: Record<string, PagePermissions>): Promise<Record<string, PagePermissions>> {
  return request(apiEndpoints.accessControl.rolePermissions(role), 'PUT', permissions);
}

export function getAccessAuditLog(query = '', page = 1, pageSize = 25): Promise<{ items: AccessAuditRecord[]; total: number }> {
  return request(apiEndpoints.accessControl.auditLog, 'GET', undefined, {
    page,
    pageSize,
    ...(query.trim() ? { search: query.trim() } : {}),
  });
}
