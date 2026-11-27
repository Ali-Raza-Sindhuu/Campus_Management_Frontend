import { apiDataClient as localDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import type { ApiResponse, NamedRecord, PagedResult } from '@/types/api';
import type {
  ApplicationDetail,
  ApplicationFilters,
  ApplicationRow,
  DashboardData,
  ReviewCommand,
} from '@/admin/types/admin';
import type { AdmissionDocumentRequirement } from '@/types/admission';

export interface AdminProgramOffering {
  id: number;
  programId: number;
  admissionSessionId: number;
  curriculumVersionId?: number | null;
  applicationFee: number | string;
  availableSeats: number;
  minimumPercentage: number | string | null;
  eligibilityDescription: string | null;
  requiredQualifications: string[] | null;
  requiredDocuments: AdmissionDocumentRequirement[] | null;
  isAvailable: boolean;
  paymentTiming: 'BEFORE_SUBMISSION' | 'AFTER_SUBMISSION';
  program?: {
    code?: string;
    name: string;
    department?: { name: string };
    degree?: { name: string; abbreviation?: string };
  };
  curriculumVersion?: {
    id: number;
    versionNumber: number;
    name: string;
    status: string;
  } | null;
}
export interface AdminAdmissionSession {
  id: number;
  name: string;
  academicYear: string;
  sessionType: string;
  applicationStartDate: string;
  applicationEndDate: string;
  status: string;
  isActive: boolean;
  programs: AdminProgramOffering[];
}
export interface SessionConfigurationUpdate {
  name: string;
  academicYear: string;
  sessionType: string;
  applicationStartDate: string;
  applicationEndDate: string;
  status: string;
  isActive: boolean;
}

export type ProgramOfferingConfigurationUpdate = Partial<Pick<
  AdminProgramOffering,
  | 'applicationFee'
  | 'availableSeats'
  | 'minimumPercentage'
  | 'eligibilityDescription'
  | 'requiredQualifications'
  | 'requiredDocuments'
  | 'isAvailable'
  | 'paymentTiming'
>>;

export interface AdmissionBankSettings {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string | null;
  instructions: string;
}

export interface PaymentConfiguration {
  currency: string;
  admissionProcessingFee: number;
  voucherValidityDays: number;
  paymentInstructions: string;
  refundPolicy: string;
  futureGatewayNote: string;
}

export type AdmissionInquiryStatus = 'NEW' | 'CONTACTED' | 'FOLLOW_UP' | 'CONVERTED' | 'LOST';

export interface AdminAdmissionInquiry {
  id: number;
  reference: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  status: AdmissionInquiryStatus;
  nextFollowUpAt: string | null;
  createdAt: string;
}

export async function getAdminAdmissionInquiries(): Promise<AdminAdmissionInquiry[]> {
  const response = await localDataClient.get<ApiResponse<AdminAdmissionInquiry[]>>(
    endpoints.admin.admissionInquiries,
  );
  return response.data.data;
}

export async function updateAdminAdmissionInquiry(
  id: number,
  input: { status: Exclude<AdmissionInquiryStatus, 'CONVERTED'>; nextFollowUpAt: string | null },
): Promise<AdminAdmissionInquiry> {
  const response = await localDataClient.patch<ApiResponse<AdminAdmissionInquiry>>(
    endpoints.admin.admissionInquiry(id),
    input,
  );
  return response.data.data;
}

export async function getAdmissionBankSettings(): Promise<AdmissionBankSettings> {
  const response = await localDataClient.get<ApiResponse<AdmissionBankSettings>>(
    endpoints.admin.bankInstructions
  );
  return response.data.data;
}

export async function updateAdmissionBankSettings(
  input: AdmissionBankSettings
): Promise<AdmissionBankSettings> {
  const response = await localDataClient.put<ApiResponse<AdmissionBankSettings>>(
    endpoints.admin.bankInstructions,
    input
  );
  return response.data.data;
}

export async function recordDirectAdmissionDecision(
  id: number,
  decision: 'APPROVED' | 'REJECTED',
  remarks: string
) {
  const response = await localDataClient.post<
    ApiResponse<{ decision: { id: number; decision: string }; readiness: unknown }>
  >(endpoints.admin.directDecision(id), { decision, remarks });
  return response.data.data;
}
export async function issueDirectAdmissionOffer(id: number, expiresAt: string) {
  const response = await localDataClient.post<
    ApiResponse<{ id: number; status: string; expiresAt: string }>
  >(endpoints.admin.issueOffer(id), { expiresAt });
  return response.data.data;
}
export async function getAdminAdmissionOffers() {
  const response = await localDataClient.get<
    ApiResponse<Array<{ id: number; applicationId: number; status: string; expiresAt: string }>>
  >(endpoints.admin.offers);
  return response.data.data;
}
export async function withdrawDirectAdmissionOffer(id: number, reason: string) {
  const response = await localDataClient.post<ApiResponse<{ id: number; status: string }>>(
    endpoints.admin.withdrawOffer(id),
    { reason }
  );
  return response.data.data;
}
export interface AdminEnrollment {
  id: number;
  applicationId: number;
  status: string;
  enrollmentNumber?: string | null;
  studentUserId?: number | null;
  provisioningHistory?: Array<{ event: string; details: string; changedAt: string }>;
  activation?: EnrollmentActivationSummary;
}

export interface EnrollmentActivationSummary {
  tokenIssued: boolean;
  tokenExpiresAt: string | null;
  emailStatus: 'QUEUED' | 'SENT' | 'FAILED' | 'NOT_CONFIGURED';
  activatedAt: string | null;
}

export interface EnrollmentApprovalResult {
  enrollment: AdminEnrollment;
  studentNumber: string;
  rollNumber: string;
  universityEmail: string;
  admissionRecord: { id: number; status?: string };
  activation: EnrollmentActivationSummary;
}

export async function getAdminEnrollments(): Promise<AdminEnrollment[]> {
  const response = await localDataClient.get<
    ApiResponse<AdminEnrollment[]>
  >(endpoints.admin.enrollments);
  return response.data.data;
}
export async function approveDirectEnrollment(id: number): Promise<{ result: EnrollmentApprovalResult; message: string }> {
  const response = await localDataClient.post<ApiResponse<EnrollmentApprovalResult> & { message: string }>(
    endpoints.admin.approveEnrollment(id),
    {}
  );
  return { result: response.data.data, message: response.data.message };
}

export async function rejectDirectEnrollment(id: number, reason: string) {
  const response = await localDataClient.post<
    ApiResponse<{ id: number; status: string; rejectionReason?: string | null }>
  >(endpoints.admin.rejectEnrollment(id), { reason });
  return response.data.data;
}

export async function getAdminDashboard(): Promise<DashboardData> {
  const response = await localDataClient.get<ApiResponse<DashboardData>>(endpoints.admin.dashboard);
  return response.data.data;
}

export async function getAdminApplications(
  filters: ApplicationFilters = {}
): Promise<PagedResult<ApplicationRow>> {
  const response = await localDataClient.get<ApiResponse<PagedResult<ApplicationRow>> & { meta?: { page: number; pageSize: number; total: number } }>(
    endpoints.admin.applications,
    {
      params: filters,
    }
  );
  return {
    ...response.data.data,
    page: response.data.meta?.page ?? response.data.data.page,
    pageSize: response.data.meta?.pageSize ?? response.data.data.pageSize,
    total: response.data.meta?.total ?? response.data.data.total,
  };
}

export interface ManualApplicationPayload {
  id?: number;
  admissionSessionId: number;
  programAdmissionSessionId: number;
  profile: Record<string, string>;
  guardian: Record<string, string>;
  academics: Array<Record<string, string | number>>;
}

export async function saveManualApplication(
  input: ManualApplicationPayload
): Promise<ApplicationDetail> {
  const response = await localDataClient.post<ApiResponse<ApplicationDetail>>(
    endpoints.admin.manualApplications,
    input
  );
  return response.data.data;
}

export async function submitManualApplication(id: number): Promise<ApplicationDetail> {
  const response = await localDataClient.post<ApiResponse<ApplicationDetail>>(
    endpoints.admin.manualApplicationSubmit(id),
    {}
  );
  return response.data.data;
}

export interface ManualApplicantActivationInvitation {
  applicationId: number;
  email: string;
  expiresAt: string;
}

export async function createManualApplicantActivationInvitation(
  id: number,
  email?: string
): Promise<ManualApplicantActivationInvitation> {
  const response = await localDataClient.post<ApiResponse<ManualApplicantActivationInvitation>>(
    endpoints.admin.manualApplicantActivationInvitation(id),
    email ? { email } : {}
  );
  return response.data.data;
}

export async function submitManualBankPaymentEvidence(
  id: number,
  file: File,
  bankReference: string
): Promise<{ paymentId: number; paymentStatus: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('bankReference', bankReference);
  const response = await localDataClient.post<ApiResponse<{ paymentId: number; paymentStatus: string }>>(
    endpoints.admin.manualApplicationBankPaymentEvidence(id),
    formData
  );
  return response.data.data;
}

export async function uploadManualDocument(
  id: number,
  documentType: string,
  file: File,
  onProgress?: (progress: number) => void
): Promise<{ id: number; documentType: string; verificationStatus: string }> {
  const form = new FormData();
  form.append('file', file);
  form.append('documentType', documentType);
  const response = await localDataClient.post<
    ApiResponse<{ id: number; documentType: string; verificationStatus: string }>
  >(endpoints.admin.manualApplicationDocuments(id), form, {
    onUploadProgress: (event: { loaded: number; total?: number }) =>
      onProgress?.(event.total ? Math.round((event.loaded / event.total) * 100) : 0),
  });
  return response.data.data;
}

export async function getAdminApplication(id: number): Promise<ApplicationDetail> {
  const response = await localDataClient.get<ApiResponse<ApplicationDetail>>(
    endpoints.admin.application(id)
  );
  return response.data.data;
}

export async function getProgramOptions(): Promise<NamedRecord[]> {
  const response = await localDataClient.get<ApiResponse<NamedRecord[]>>(endpoints.admin.programs);
  return response.data.data;
}

export async function getAdmissionSessionOptions(): Promise<NamedRecord[]> {
  const response = await localDataClient.get<ApiResponse<NamedRecord[]>>(
    endpoints.admin.admissionSessions
  );
  return response.data.data;
}

export async function getAdminAdmissionConfiguration(): Promise<AdminAdmissionSession[]> {
  const response = await localDataClient.get<ApiResponse<AdminAdmissionSession[]>>(
    endpoints.admin.admissionSessions
  );
  return response.data.data;
}

export async function updateAdmissionSession(
  id: number,
  input: SessionConfigurationUpdate
): Promise<void> {
  await localDataClient.patch(endpoints.admin.admissionSession(id), input);
}

export async function createAdmissionSession(input: SessionConfigurationUpdate): Promise<void> {
  await localDataClient.post(endpoints.admin.admissionSessions, input);
}

export async function updateProgramOffering(
  sessionId: number,
  offeringId: number,
  input: ProgramOfferingConfigurationUpdate
): Promise<void> {
  await localDataClient.patch(endpoints.admin.admissionSessionProgram(sessionId, offeringId), input);
}

/** Absolute URL of an uploaded document, opened in a new tab by the admin console. */
export function getAdminDocumentUrl(documentId: number): string {
  const baseUrl = localDataClient.defaults.baseURL?.replace(/\/+$/, '') ?? '';
  return `${baseUrl}/${endpoints.admin.document(documentId)}`;
}

export interface PortalCredentials {
  email: string | null;
  studentNumber: string;
  temporaryPassword: string;
}

export interface ReviewCommandResult {
  portalCredentials?: PortalCredentials | null;
}

export async function runReviewCommand(
  command: ReviewCommand
): Promise<ReviewCommandResult | undefined> {
  switch (command.kind) {
    case 'application': {
      const response = await localDataClient.post<ApiResponse<ReviewCommandResult>>(
        endpoints.admin.applicationAction(command.id, command.action),
        command.reason ? { reason: command.reason } : {}
      );
      return response.data.data;
    }
    case 'document':
      await localDataClient.post(
        endpoints.admin.documentAction(command.id, command.action),
        command.reason ? { reason: command.reason } : {}
      );
      return;
    case 'payment':
      if (command.action === 'verify') {
        await localDataClient.post(endpoints.admin.paymentVerify(command.id), {});
      } else {
        await localDataClient.post(endpoints.admin.paymentReject(command.id), { reason: command.reason });
      }
  }
}
