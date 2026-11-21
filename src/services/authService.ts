import { apiDataClient as localDataClient } from './apiClient';
import { endpoints } from './endpoints';
import type { ApiResponse } from '@/types/api';
import { isAdmissionApiEnabled, isDemoMode } from '@/lib/dataMode';
import { demoAuth } from './providers/demo/demoState';
import { authenticateAdminAccount, clearAdminAccountSession } from '@/admin/access/adminUsers';
import { setActiveAdminRole, type AdminRole } from '@/admin/access/adminAccess';
import { adminApiLogin, adminApiLogout, adminApiMe, isAccessControlApiEnabled } from '@/admin/access/adminAccessApi';

export interface Credentials {
  email: string;
  password: string;
}

export interface StudentRegistration {
  name: string;
  email: string;
  phone: string;
  password: string;
  passwordConfirmation: string;
}

export type AdmissionRegistration = StudentRegistration;

export async function loginStudent(credentials: Credentials): Promise<void> {
  if (isAdmissionApiEnabled) {
    await localDataClient.post(endpoints.auth.studentLogin, credentials);
    return;
  }
  if (isDemoMode) { demoAuth.login(credentials, 'STUDENT'); return; }
  await localDataClient.post(endpoints.auth.studentLogin, credentials);
}

export async function registerStudent(registration: StudentRegistration): Promise<void> {
  if (isAdmissionApiEnabled) {
    await localDataClient.post(endpoints.auth.studentRegister, registration);
    return;
  }
  if (isDemoMode) { demoAuth.register(registration); return; }
  await localDataClient.post(endpoints.auth.studentRegister, registration);
}

export async function loginAdmission(credentials: Credentials): Promise<void> {
  if (isAdmissionApiEnabled) {
    await localDataClient.post(endpoints.auth.admissionLogin, credentials);
    return;
  }
  if (isDemoMode) { demoAuth.loginAdmission(credentials); return; }
  await localDataClient.post(endpoints.auth.admissionLogin, credentials);
}

export async function registerAdmission(registration: AdmissionRegistration): Promise<void> {
  if (isAdmissionApiEnabled) {
    await localDataClient.post(endpoints.auth.admissionRegister, registration);
    return;
  }
  if (isDemoMode) { demoAuth.registerAdmission(registration); return; }
  await localDataClient.post(endpoints.auth.admissionRegister, registration);
}

export async function loginTeacher(credentials: Credentials): Promise<void> {
  if (isDemoMode) { demoAuth.login(credentials, 'TEACHER'); return; }
  await localDataClient.post(endpoints.auth.teacherLogin, credentials);
}

export async function loginAdmin(credentials: Credentials): Promise<void> {
  if (isAccessControlApiEnabled()) {
    const user = await adminApiLogin(credentials.email, credentials.password);
    if (user.role) setActiveAdminRole(user.role as AdminRole);
    return;
  }
  if (isDemoMode) {
    const assignedAccount = await authenticateAdminAccount(credentials.email, credentials.password);
    if (assignedAccount) {
      demoAuth.loginAdminAccount(assignedAccount);
      setActiveAdminRole(assignedAccount.role);
      return;
    }
    demoAuth.login(credentials, 'ADMIN');
    setActiveAdminRole('SUPER_ADMIN');
    return;
  }
  await localDataClient.post(endpoints.auth.adminLogin, credentials);
}

export async function logout(): Promise<void> {
  if (isAccessControlApiEnabled()) {
    await adminApiLogout();
    clearAdminAccountSession();
    return;
  }
  if (isAdmissionApiEnabled) {
    await localDataClient.post(endpoints.auth.logout);
    return;
  }
  if (isDemoMode) { clearAdminAccountSession(); demoAuth.logout(); return; }
  await localDataClient.post(endpoints.auth.logout);
}

export interface CurrentUser {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role?: string;
}

export interface CurrentUserResponse {
  user: CurrentUser;
  profile: Record<string, unknown> | null;
}

export async function getCurrentStudent(): Promise<CurrentUserResponse> {
  if (isAdmissionApiEnabled) {
    const response = await localDataClient.get<ApiResponse<CurrentUserResponse>>(endpoints.auth.studentMe);
    return response.data.data;
  }
  if (isDemoMode) return demoAuth.current('STUDENT');
  const response = await localDataClient.get<ApiResponse<CurrentUserResponse>>(endpoints.auth.studentMe);
  return response.data.data;
}

export async function getCurrentAdmission(): Promise<{ account: { id: number; name: string; email: string; phone: string | null } }> {
  if (isAdmissionApiEnabled) {
    const response = await localDataClient.get<ApiResponse<{ account: { id: number; name: string; email: string; phone: string | null } }>>(endpoints.auth.admissionMe);
    return response.data.data;
  }
  if (isDemoMode) {
    const current = demoAuth.currentAdmission();
    return { account: { id: current.user.id, name: current.user.name, email: current.user.email ?? '', phone: current.user.phone } };
  }
  const response = await localDataClient.get<ApiResponse<{ account: { id: number; name: string; email: string; phone: string | null } }>>(endpoints.auth.admissionMe);
  return response.data.data;
}

export async function getCurrentTeacher(): Promise<CurrentUserResponse> {
  if (isDemoMode) return demoAuth.current('TEACHER');
  const response = await localDataClient.get<ApiResponse<CurrentUserResponse>>(endpoints.auth.teacherMe);
  return response.data.data;
}

export async function getCurrentAdmin(): Promise<CurrentUserResponse> {
  if (isAccessControlApiEnabled()) return adminApiMe();
  if (isDemoMode) return demoAuth.current('ADMIN');
  const response = await localDataClient.get<ApiResponse<CurrentUserResponse>>(endpoints.auth.adminMe);
  return response.data.data;
}
