import { apiDataClient } from './apiClient';
export type RegistrationRow = Record<string, unknown> & { id: number; status?: string };
export type Offering = RegistrationRow & { sections?: Array<RegistrationRow & { availableSeats?: number; sectionCode?: string }> };
export const registrationApi = {
  offerings: (semesterId: number) => apiDataClient.get<{ success: boolean; message: string; data: Offering[] }>('v1/student/registration/offerings', { params: { semesterId } }),
  registrations: () => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>('v1/student/registrations'),
  register: (body: { offeringId: number; sectionId: number; allowWaitlist?: boolean }) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>('v1/student/registrations', body),
  drop: (id: number) => apiDataClient.delete<{ success: boolean; message: string; data: RegistrationRow }>(`v1/student/registrations/${id}`),
  adminOfferings: (semesterId: number) => apiDataClient.get<{ success: boolean; message: string; data: Offering[] }>('v1/admin/registrations/offerings', { params: { semesterId } }),
  adminRegistrations: (studentId: number) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(`v1/admin/students/${studentId}/registrations`),
  adminRegister: (body: { studentUserId: number; offeringId: number; sectionId: number; allowWaitlist?: boolean; overrideApproved?: boolean; overrideReason?: string }) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>('v1/admin/registrations', body),
};
