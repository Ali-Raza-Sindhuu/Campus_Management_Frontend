import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
export type RegistrationRow = Record<string, unknown> & { id: number; status?: string };
export type Offering = RegistrationRow & { sections?: Array<RegistrationRow & { availableSeats?: number; sectionCode?: string }> };
export type RuleCheck = { rule: string; code?: string; passed: boolean; message: string; blocking?: boolean };
export type AddDropRequest = RegistrationRow & {
  id: number;
  studentName?: string;
  studentId?: number;
  student?: { id?: number; name?: string };
  action?: 'add' | 'drop' | 'withdraw' | 'swap';
  status?: 'pending_advisor' | 'advisor_approved' | 'approved' | 'rejected' | 'cancelled';
  ruleChecks?: RuleCheck[];
};
export const registrationApi = {
  offerings: (semesterId: number) => apiDataClient.get<{ success: boolean; message: string; data: Offering[] }>(apiEndpoints.academic.registration.studentOfferings, { params: { semesterId } }),
  registrations: (semesterId?: number) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(apiEndpoints.academic.registration.studentRegistrations, { params: { semesterId } }),
  register: (body: { offeringId: number; sectionId: number; allowWaitlist?: boolean }) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.studentRegistrations, body),
  drop: (id: number) => apiDataClient.delete<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.studentRegistration(id)),
  adminOfferings: (semesterId: number) => apiDataClient.get<{ success: boolean; message: string; data: Offering[] }>(apiEndpoints.academic.registration.adminOfferings, { params: { semesterId } }),
  adminRegistrations: (studentId: number) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(apiEndpoints.academic.registration.adminStudentRegistrations(studentId)),
  adminRegister: (body: { studentUserId: number; offeringId: number; sectionId: number; allowWaitlist?: boolean; overrideApproved?: boolean; overrideReason?: string }) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.adminRegistrations, body),
  promotion: (waitlistId: number) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(`${apiEndpoints.academic.registration.adminRegistrations}/waitlist/${waitlistId}/promote`, {}),
  registrationWindows: (params: Record<string, unknown> = {}) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[]; meta?: { total: number } }>(apiEndpoints.academic.registration.registrationWindows, { params }),
  createRegistrationWindow: (body: Record<string, unknown>) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.registrationWindows, body),
  updateRegistrationWindow: (id: number, body: Record<string, unknown>) => apiDataClient.patch<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.registrationWindow(id), body),
  underLoaded: (termId: number, batchId?: number) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(apiEndpoints.academic.registration.underLoadedStudents, { params: { termId, batchId } }),
  studentRequests: () => apiDataClient.get<{ success: boolean; message: string; data: AddDropRequest[] }>(apiEndpoints.academic.registration.addDropRequests),
  createRequest: (body: Record<string, unknown>) => apiDataClient.post<{ success: boolean; message: string; data: AddDropRequest }>(apiEndpoints.academic.registration.addDropRequests, body),
  requestDetail: (id: number) => apiDataClient.get<{ success: boolean; message: string; data: AddDropRequest }>(`${apiEndpoints.academic.registration.addDropRequests}/${id}`),
  adminRequestDetail: (id: number) => apiDataClient.get<{ success: boolean; message: string; data: AddDropRequest }>(`${apiEndpoints.academic.registration.adminAddDropRequests}-v2/${id}`),
  cancelRequest: (id: number) => apiDataClient.delete<{ success: boolean; message: string; data: unknown }>(`${apiEndpoints.academic.registration.addDropRequests}/${id}`),
  adminRequests: (params: Record<string, unknown> = {}) => apiDataClient.get<{ success: boolean; message: string; data: AddDropRequest[]; meta?: { total: number } }>(`${apiEndpoints.academic.registration.adminAddDropRequests}-v2`, { params }),
  bulkDecide: (ids: number[], decision: 'approve' | 'reject', note?: string) => apiDataClient.post<{ success: boolean; message: string; data: Array<{ id: number; success: boolean; message?: string }> }>(`${apiEndpoints.academic.registration.adminAddDropRequests}/bulk-decide`, { ids, decision, note }),
  decideRequest: (id: number, decision: 'approve' | 'reject', note: string) => apiDataClient.post<{ success: boolean; message: string; data: AddDropRequest }>(`${apiEndpoints.academic.registration.adminAddDropRequests}-v2/${id}/${decision}`, { decision, note }),
  advisorAssignments: (params: Record<string, unknown> = {}) => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(`${apiEndpoints.academic.registration.advisorAssignments}-v2`, { params }),
  advisorLookup: () => apiDataClient.get<{ success: boolean; message: string; data: RegistrationRow[] }>(`${apiEndpoints.academic.registration.advisorAssignments}-v2/lookups/advisors`),
  createAdvisorAssignment: (body: Record<string, unknown>) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(`${apiEndpoints.academic.registration.advisorAssignments}-v2`, body),
  bulkAdvisorAssignment: (body: Record<string, unknown>) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(`${apiEndpoints.academic.registration.advisorAssignments}-v2/bulk-batch`, body),
  deactivateAdvisorAssignment: (id: number) => apiDataClient.post<{ success: boolean; message: string; data: unknown }>(`${apiEndpoints.academic.registration.advisorAssignments}-v2/${id}/deactivate`, {}),
  advanceBatch: (id: number) => apiDataClient.post<{ success: boolean; message: string; data: RegistrationRow }>(apiEndpoints.academic.registration.batchAdvance(id), {}),
};
