import { apiDataClient as localDataClient } from './apiClient';
import { endpoints } from './endpoints';
import type { ApiResponse } from '@/types/api';
import type {
  AdmissionOption,
  ApplicationDocument,
  ApplicationPayment,
  ApplicationVoucher,
  ApplicationDraftPayload,
  StudentApplication,
} from '@/types/admission';
import { isAdmissionDemoMode as isDemoMode } from '@/lib/dataMode';
import { demoAdmission } from './providers/demo/demoState';
import type { AdmissionBankSettings } from '@/admin/admissions/services/adminAdmissionService';

export async function activateManualApplicant(input: { token: string; password: string; passwordConfirmation: string }): Promise<{ applicationId: number; email: string }> {
  if (isDemoMode) throw new Error('Manual applicant activation is not included in this static demo.');
  const response = await localDataClient.post<ApiResponse<{ applicationId: number; email: string }>>(endpoints.public.manualApplicantActivation, input);
  return response.data.data;
}

export async function getAdmissionOptions(): Promise<AdmissionOption[]> {
  if (isDemoMode) return demoAdmission.availableOptions();
  const response = await localDataClient.get<ApiResponse<AdmissionOption[]>>(endpoints.student.admissionOptions);
  return response.data.data;
}

export async function getPublicAdmissionOptions(): Promise<AdmissionOption[]> {
  if (isDemoMode) return demoAdmission.options();
  const response = await localDataClient.get<ApiResponse<AdmissionOption[]>>(endpoints.public.admissionOptions);
  return response.data.data;
}

export async function getAdmissionBankInstructions(): Promise<AdmissionBankSettings> {
  if (isDemoMode) return demoAdmission.bankInstructions();
  const response = await localDataClient.get<ApiResponse<AdmissionBankSettings>>(endpoints.student.bankInstructions);
  return response.data.data;
}

export async function getMyApplications(): Promise<StudentApplication[]> {
  if (isDemoMode) return demoAdmission.applications();
  const response = await localDataClient.get<ApiResponse<StudentApplication[]>>(endpoints.student.applications);
  return response.data.data;
}

export async function getApplication(applicationId: number): Promise<StudentApplication> {
  if (isDemoMode) return demoAdmission.application(applicationId);
  const response = await localDataClient.get<ApiResponse<StudentApplication>>(endpoints.student.application(applicationId));
  return response.data.data;
}

export async function getApplicationProgress(applicationId: number): Promise<Record<string, unknown>> {
  if (isDemoMode) return demoAdmission.progress(applicationId);
  const response = await localDataClient.get<ApiResponse<Record<string, unknown>>>(endpoints.student.applicationProgress(applicationId));
  return response.data.data;
}

export async function getApplicationPayments(applicationId: number): Promise<ApplicationPayment[]> {
  if (isDemoMode) return demoAdmission.payments(applicationId);
  const response = await localDataClient.get<ApiResponse<ApplicationPayment[]>>(endpoints.student.applicationPayments(applicationId));
  return response.data.data;
}

export async function getApplicationVouchers(applicationId: number): Promise<ApplicationVoucher[]> {
  if (isDemoMode) {
    const application = await demoAdmission.application(applicationId);
    return application.voucher ? [{
      id: application.id,
      ...application.voucher,
      issueDate: application.voucher.issueDate ?? application.submittedAt ?? '',
      dueDate: application.voucher.dueDate ?? '',
    }] : [];
  }
  const response = await localDataClient.get<ApiResponse<ApplicationVoucher[]>>(endpoints.student.applicationVouchers(applicationId));
  return response.data.data;
}

export async function saveApplicationDraft(payload: ApplicationDraftPayload): Promise<StudentApplication> {
  if (isDemoMode) return demoAdmission.save(payload);
  const response = await localDataClient.post<ApiResponse<StudentApplication>>(endpoints.student.applicationDraft, payload);
  return response.data.data;
}

export async function uploadApplicationDocument(applicationId: number, file: File, documentType = 'ADDITIONAL'): Promise<ApplicationDocument> {
  if (isDemoMode) return demoAdmission.upload(applicationId, file, documentType);
  const formData = new FormData();
  formData.append('file', file);
  formData.append('documentType', documentType);
  const response = await localDataClient.post<ApiResponse<ApplicationDocument>>(
    endpoints.student.applicationDocuments(applicationId),
    formData,
  );
  return response.data.data;
}

export function getStudentDocumentUrl(documentId: number): string {
  if (isDemoMode) return `#demo-document-${documentId}`;
  const baseUrl = localDataClient.defaults.baseURL?.replace(/\/+$/, '') ?? '';
  return `${baseUrl}/${endpoints.student.applicationDocument(documentId)}`;
}

export async function submitApplication(applicationId: number): Promise<StudentApplication> {
  if (isDemoMode) return demoAdmission.submit(applicationId);
  const response = await localDataClient.post<ApiResponse<StudentApplication>>(
    endpoints.student.applicationSubmit(applicationId),
  );
  return response.data.data;
}

export async function submitBankPaymentEvidence(applicationId: number, file: File, bankReference: string): Promise<{ paymentId: number; paymentStatus: string }> {
  if (isDemoMode) return demoAdmission.submitBankEvidence(applicationId, file, bankReference);
  const formData = new FormData();
  formData.append('file', file);
  formData.append('bankReference', bankReference);
  const response = await localDataClient.post<ApiResponse<{ paymentId: number; paymentStatus: string }>>(
    endpoints.student.applicationBankPaymentEvidence(applicationId), formData,
  );
  return response.data.data;
}

export async function simulateAdmissionCardPayment(applicationId: number): Promise<ApplicationPayment> {
  if (isDemoMode) {
    return demoAdmission.simulateCardPayment(applicationId, {
      cardNumber: '4242424242424242',
      expiry: '12/34',
      cvv: '123',
    });
  }
  if (!import.meta.env.DEV) {
    throw new Error('Simulated admission payments are only available in development.');
  }
  const response = await localDataClient.post<ApiResponse<ApplicationPayment>>(
    endpoints.student.applicationSimulatedCardPayment(applicationId),
    { option: 'DEMO_CARD_PENDING_REVIEW' },
  );
  return response.data.data;
}

export interface AdmissionOfferRecord { id: number; applicationId: number; status: 'ISSUED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'WITHDRAWN'; expiresAt: string; issuedAt: string; history?: Array<{ newStatus: string; changedAt: string; remarks?: string | null }>; }
export async function getMyAdmissionOffers(): Promise<AdmissionOfferRecord[]> {
  if (isDemoMode) return demoAdmission.offers();
  const response = await localDataClient.get<ApiResponse<AdmissionOfferRecord[]>>(endpoints.student.admissionOffers);
  return response.data.data;
}
export async function respondToAdmissionOffer(offerId: number, action: 'ACCEPT' | 'DECLINE'): Promise<AdmissionOfferRecord> {
  if (isDemoMode) return demoAdmission.respondToOffer(offerId, action);
  const response = await localDataClient.post<ApiResponse<AdmissionOfferRecord>>(endpoints.student.admissionOfferResponse(offerId), { action });
  return response.data.data;
}
export async function requestEnrollment(offerId: number): Promise<{ id: number; status: string; enrollmentNumber?: string | null }> {
  if (isDemoMode) return demoAdmission.requestEnrollment(offerId);
  const response = await localDataClient.post<ApiResponse<{ id: number; status: string; enrollmentNumber?: string | null }>>(endpoints.student.enrollmentRequest(offerId), {});
  return response.data.data;
}
export async function activateStudentAccount(password: string): Promise<{ enrollmentNumber: string; studentNumber: string }> {
  if (isDemoMode) return demoAdmission.activateStudentAccount(password);
  const response = await localDataClient.post<ApiResponse<{ enrollmentNumber: string; studentNumber: string }>>(endpoints.student.activateStudentAccount, { password });
  return response.data.data;
}
export async function getMyEnrollment(): Promise<{ id: number; status: string; enrollmentNumber?: string | null } | null> {
  if (isDemoMode) return demoAdmission.enrollment();
  const response = await localDataClient.get<ApiResponse<{ id: number; status: string; enrollmentNumber?: string | null } | null>>(endpoints.student.enrollment);
  return response.data.data;
}
