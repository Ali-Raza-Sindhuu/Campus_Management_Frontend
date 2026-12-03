import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
export type RegistrationRow = Record<string, unknown> & { id: number; status?: string };
export type Offering = RegistrationRow & { sections?: Array<RegistrationRow & { availableSeats?: number; sectionCode?: string }> };
export const registrationApi = {
  offerings: (semesterId: number) => apiDataClient.get<{ success: boolean; message: string; data: Offering[] }>(apiEndpoints.academic.registration.studentOfferings, { params: { semesterId } }),
  registrations: () => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(apiEndpoints.academic.registration.studentRegistrations),
  register: (body: { offeringId: number; sectionId: number; allowWaitlist?: boolean }) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.studentRegistrations, body),
  drop: (id: number) => apiDataClient.delete<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.studentRegistration(id)),
  adminOfferings: (semesterId: number) => apiDataClient.get<{ success: boolean; message: string; data: Offering[] }>(apiEndpoints.academic.registration.adminOfferings, { params: { semesterId } }),
  adminRegistrations: (studentId: number) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(apiEndpoints.academic.registration.adminStudentRegistrations(studentId)),
  adminRegister: (body: { studentUserId: number; offeringId: number; sectionId: number; allowWaitlist?: boolean; overrideApproved?: boolean; overrideReason?: string }) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.adminRegistrations, body),
};
