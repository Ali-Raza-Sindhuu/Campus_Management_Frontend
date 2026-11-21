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
import { isAdmissionDemoMode as isDemoMode } from '@/lib/dataMode';
import { demoAdmin } from '@/services/providers/demo/demoState';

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

export interface PaymentConfiguration {
  currency: string;
  admissionProcessingFee: number;
  voucherValidityDays: number;
  paymentInstructions: string;
  refundPolicy: string;
  futureGatewayNote: string;
}

export interface AdmissionBankSettings {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string | null;
  instructions: string;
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
  if (isDemoMode) return demoAdmin.bankSettings();
  const response = await localDataClient.get<ApiResponse<AdmissionBankSettings>>(
    endpoints.admin.bankInstructions
  );
  return response.data.data;
}

export async function updateAdmissionBankSettings(
  input: AdmissionBankSettings
): Promise<AdmissionBankSettings> {
  if (isDemoMode) return demoAdmin.updateBankSettings(input);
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
  if (isDemoMode) return demoAdmin.recordDirectDecision(id, decision, remarks);
  const response = await localDataClient.post<
    ApiResponse<{ decision: { id: number; decision: string }; readiness: unknown }>
  >(endpoints.admin.directDecision(id), { decision, remarks });
  return response.data.data;
}
export async function issueDirectAdmissionOffer(id: number, expiresAt: string) {
  if (isDemoMode) return demoAdmin.issueDirectOffer(id, expiresAt);
  const response = await localDataClient.post<
    ApiResponse<{ id: number; status: string; expiresAt: string }>
  >(endpoints.admin.issueOffer(id), { expiresAt });
  return response.data.data;
}
export async function getAdminAdmissionOffers() {
  if (isDemoMode) return demoAdmin.directOffers();
  const response = await localDataClient.get<
    ApiResponse<Array<{ id: number; applicationId: number; status: string; expiresAt: string }>>
  >(endpoints.admin.offers);
  return response.data.data;
}
export async function withdrawDirectAdmissionOffer(id: number, reason: string) {
  if (isDemoMode) return demoAdmin.withdrawDirectOffer(id, reason);
  const response = await localDataClient.post<ApiResponse<{ id: number; status: string }>>(
    endpoints.admin.withdrawOffer(id),
    { reason }
  );
  return response.data.data;
}
export async function getAdminEnrollments() {
  if (isDemoMode) return demoAdmin.directEnrollments();
  const response = await localDataClient.get<
    ApiResponse<
      Array<{ id: number; applicationId: number; status: string; enrollmentNumber?: string }>
    >
  >(endpoints.admin.enrollments);
  return response.data.data;
}
export async function approveDirectEnrollment(id: number) {
  if (isDemoMode) return demoAdmin.approveDirectEnrollment(id);
  const response = await localDataClient.post<ApiResponse<{ id: number; status: string }>>(
    endpoints.admin.approveEnrollment(id),
    {}
  );
  return response.data.data;
}

export async function rejectDirectEnrollment(id: number, reason: string) {
  if (isDemoMode) return demoAdmin.rejectDirectEnrollment(id, reason);
  const response = await localDataClient.post<
    ApiResponse<{ id: number; status: string; rejectionReason?: string | null }>
  >(endpoints.admin.rejectEnrollment(id), { reason });
  return response.data.data;
}

export async function getAdminDashboard(): Promise<DashboardData> {
  if (isDemoMode) return demoAdmin.dashboard();
  const response = await localDataClient.get<ApiResponse<DashboardData>>(endpoints.admin.dashboard);
  return response.data.data;
}

export async function getAdminApplications(
  filters: ApplicationFilters = {}
): Promise<PagedResult<ApplicationRow>> {
  if (isDemoMode) return demoAdmin.list(filters);
  const response = await localDataClient.get<ApiResponse<PagedResult<ApplicationRow>>>(
    endpoints.admin.applications,
    {
      params: filters,
    }
  );
  return response.data.data;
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
  if (isDemoMode) return demoAdmin.saveManualApplication(input);
  const response = await localDataClient.post<ApiResponse<ApplicationDetail>>(
    endpoints.admin.manualApplications,
    input
  );
  return response.data.data;
}

export async function submitManualApplication(id: number): Promise<ApplicationDetail> {
  if (isDemoMode) return demoAdmin.submitManualApplication(id);
  const response = await localDataClient.post<ApiResponse<ApplicationDetail>>(
    endpoints.admin.manualApplicationSubmit(id),
    {}
  );
  return response.data.data;
}

export interface ManualApplicantActivationInvitation {
  applicationId: number;
  email: string;
  activationToken: string;
  expiresAt: string;
}

export async function createManualApplicantActivationInvitation(
  id: number,
  email?: string
): Promise<ManualApplicantActivationInvitation> {
  if (isDemoMode) throw new Error('Manual applicant activation is not included in the static demo workflow.');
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
  if (isDemoMode) return demoAdmin.submitBankEvidence(id, file, bankReference);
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
  if (isDemoMode) return demoAdmin.uploadManualDocument(id, documentType, file);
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
  if (isDemoMode) return demoAdmin.detail(id);
  const response = await localDataClient.get<ApiResponse<ApplicationDetail>>(
    endpoints.admin.application(id)
  );
  return response.data.data;
}

export async function getProgramOptions(): Promise<NamedRecord[]> {
  if (isDemoMode) return demoAdmin.programs();
  const response = await localDataClient.get<ApiResponse<NamedRecord[]>>(endpoints.admin.programs);
  return response.data.data;
}

export async function getAdmissionSessionOptions(): Promise<NamedRecord[]> {
  if (isDemoMode) return demoAdmin.sessions();
  const response = await localDataClient.get<ApiResponse<NamedRecord[]>>(
    endpoints.admin.admissionSessions
  );
  return response.data.data;
}

export async function getAdminAdmissionConfiguration(): Promise<AdminAdmissionSession[]> {
  if (isDemoMode) return demoAdmin.configuration();
  const response = await localDataClient.get<ApiResponse<AdminAdmissionSession[]>>(
    endpoints.admin.admissionSessions
  );
  return response.data.data;
}

export async function updateAdmissionSession(
  id: number,
  input: SessionConfigurationUpdate
): Promise<void> {
  if (isDemoMode) {
    demoAdmin.updateSession(id, input);
    return;
  }
  await localDataClient.patch(endpoints.admin.admissionSession(id), input);
}

export async function createAdmissionSession(input: SessionConfigurationUpdate): Promise<void> {
  if (isDemoMode) {
    demoAdmin.createSession(input);
    return;
  }
  await localDataClient.post(endpoints.admin.admissionSessions, input);
}

export async function updateProgramOffering(
  sessionId: number,
  offeringId: number,
  input: ProgramOfferingConfigurationUpdate
): Promise<void> {
  if (isDemoMode) {
    demoAdmin.updateOffering(sessionId, offeringId, input);
    return;
  }
  await localDataClient.patch(endpoints.admin.admissionSessionProgram(sessionId, offeringId), input);
}

export async function getPaymentConfiguration(): Promise<PaymentConfiguration> {
  if (isDemoMode) return demoAdmin.paymentConfiguration();
  throw new Error('The configured backend does not provide payment configuration settings.');
}

export async function updatePaymentConfiguration(input: PaymentConfiguration): Promise<void> {
  if (isDemoMode) {
    demoAdmin.updatePaymentConfiguration(input);
    return;
  }
  throw new Error('The configured backend does not provide payment configuration settings.');
}

/** Absolute URL of an uploaded document, opened in a new tab by the admin console. */
export function getAdminDocumentUrl(documentId: number): string {
  if (isDemoMode) return `#demo-document-${documentId}`;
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
  if (isDemoMode) {
    demoAdmin.review(command);
    return;
  }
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
