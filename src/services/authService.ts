import { apiDataClient } from './apiClient';
import { endpoints } from './endpoints';
import type { ApiResponse } from '@/types/api';

export interface Credentials { email: string; password: string }
export interface AdminCredentials { username: string; password: string }
export interface StudentRegistration extends Credentials { name: string; phone: string; passwordConfirmation: string }
export type AdmissionRegistration = StudentRegistration;
export interface CurrentUser { id: number; name: string; email: string | null; phone: string | null; role?: string }
export interface CurrentUserResponse { user: CurrentUser; profile: Record<string, unknown> | null; mustChangePassword?: boolean }
export interface AdminMeData {
  user: CurrentUser & { avatarUrl: string | null; version: number; createdAt: string };
  profile: { avatarUrl: string | null };
  linkedRecords: {
    administrationAccount: { id: number; staffNumber: string | null; username: string; accountStatus: string } | null;
    employee: { id: number; employeeNumber: string | null; fullName: string; officialEmail: string | null; status: string } | null;
  };
}
export interface AdminProfileUpdate {
  version: number;
  name?: string;
  phone?: string | null;
  username?: string;
  email?: string;
}
export interface PasswordChangeInput { currentPassword: string; newPassword: string }
export const loginStudent = async (credentials: Credentials): Promise<{ mustChangePassword: boolean }> => {
  const response = await apiDataClient.post<ApiResponse<{ user: CurrentUser; mustChangePassword: boolean }>>(endpoints.auth.studentLogin, credentials);
  return { mustChangePassword: response.data.data.mustChangePassword };
};
export const registerStudent = async (registration: StudentRegistration): Promise<void> => { await apiDataClient.post(endpoints.auth.studentRegister, registration); };
export const loginAdmission = async (credentials: Credentials): Promise<void> => { await apiDataClient.post(endpoints.auth.admissionLogin, credentials); };
export const registerAdmission = async (registration: AdmissionRegistration): Promise<void> => { await apiDataClient.post(endpoints.auth.admissionRegister, registration); };
export const loginTeacher = async (credentials: Credentials): Promise<CurrentUserResponse> => { const response = await apiDataClient.post<ApiResponse<{ user: CurrentUser; mustChangePassword?: boolean }>>(endpoints.auth.teacherLogin, credentials); return { user: response.data.data.user, profile: null, mustChangePassword: response.data.data.mustChangePassword }; };
export const loginAdmin = async (credentials: AdminCredentials): Promise<void> => { await apiDataClient.post(endpoints.auth.adminLogin, credentials); };
export const logout = async (role: 'ADMIN' | 'ADMISSION' | 'STUDENT' | 'TEACHER' = 'ADMIN'): Promise<void> => { await apiDataClient.post(role === 'TEACHER' ? endpoints.auth.teacherLogout : endpoints.auth.logout); };
export async function getCurrentStudent(): Promise<CurrentUserResponse> { const response = await apiDataClient.get<ApiResponse<CurrentUserResponse>>(endpoints.auth.studentMe); return response.data.data; }
export async function getCurrentAdmission(): Promise<{ account: { id: number; name: string; email: string; phone: string | null } }> { const response = await apiDataClient.get<ApiResponse<{ account: { id: number; name: string; email: string; phone: string | null } }>>(endpoints.auth.admissionMe); return response.data.data; }
export async function getCurrentTeacher(): Promise<CurrentUserResponse> { const response = await apiDataClient.get<ApiResponse<CurrentUserResponse>>(endpoints.auth.teacherMe); return response.data.data; }
export async function getCurrentAdmin(): Promise<AdminMeData> { const response = await apiDataClient.get<ApiResponse<AdminMeData>>(endpoints.auth.adminMe); return response.data.data; }
export async function updateCurrentAdminProfile(input: AdminProfileUpdate): Promise<AdminMeData> { const response = await apiDataClient.patch<ApiResponse<AdminMeData>>(endpoints.auth.adminMe, input); return response.data.data; }
export async function uploadCurrentAdminAvatar(file: File, version: number): Promise<AdminMeData['user']> {
  const form = new FormData();
  form.append('file', file);
  form.append('version', String(version));
  const response = await apiDataClient.post<ApiResponse<{ user: AdminMeData['user'] }>>(endpoints.auth.adminAvatar, form);
  return response.data.data.user;
}
export async function getCurrentAdminAvatar(): Promise<Blob> {
  const response = await apiDataClient.get<Blob>(endpoints.auth.adminAvatar, { responseType: 'blob' });
  return response.data;
}
export async function changeCurrentPassword(role: 'admin' | 'teacher' | 'student', input: PasswordChangeInput): Promise<void> {
  const endpoint = role === 'admin' ? endpoints.auth.adminChangePassword : role === 'teacher' ? endpoints.auth.teacherChangePassword : endpoints.auth.studentChangePassword;
  await apiDataClient.post<ApiResponse<null>>(endpoint, input);
}
