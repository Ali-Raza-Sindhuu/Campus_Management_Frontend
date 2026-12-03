import { endpoints } from '@/shared/api/endpoints';
import { apiDataClient, buildRequestUrl } from '@/shared/api/httpClient';
import type { ApiResponse } from "@/types/api";
import type {
  AdmissionOption,
  ApplicationDocument,
  ApplicationPayment,
  ApplicationVoucher,
  ApplicationDraftPayload,
  StudentApplication,
} from "@/types/admission";
import type { AdmissionBankSettings } from "@/admin/admissions/services/adminAdmissionService";

export async function activateManualApplicant(input: { token: string; password: string; passwordConfirmation: string }): Promise<{ applicationId: number; email: string }> {
  const response = await apiDataClient.post<ApiResponse<{ applicationId: number; email: string }>>(endpoints.public.manualApplicantActivation, input);
  return response.data.data;
}

export async function getAdmissionOptions(): Promise<AdmissionOption[]> {
  const response = await apiDataClient.get<ApiResponse<AdmissionOption[]>>(endpoints.student.admissionOptions);
  return response.data.data;
}

export async function getPublicAdmissionOptions(): Promise<AdmissionOption[]> {
  const response = await apiDataClient.get<ApiResponse<AdmissionOption[]>>(endpoints.public.admissionOptions);
  return response.data.data;
}

export async function getAdmissionBankInstructions(): Promise<AdmissionBankSettings> {
  const response = await apiDataClient.get<ApiResponse<AdmissionBankSettings>>(endpoints.student.bankInstructions);
  return response.data.data;
}

export async function getMyApplications(): Promise<StudentApplication[]> {
  const response = await apiDataClient.get<ApiResponse<StudentApplication[]>>(endpoints.student.applications);
  return response.data.data;
}

export async function getApplication(applicationId: number): Promise<StudentApplication> {
  const response = await apiDataClient.get<ApiResponse<StudentApplication>>(endpoints.student.application(applicationId));
  return response.data.data;
}

export async function getApplicationProgress(applicationId: number): Promise<Record<string, unknown>> {
  const response = await apiDataClient.get<ApiResponse<Record<string, unknown>>>(endpoints.student.applicationProgress(applicationId));
  return response.data.data;
}

export async function getApplicationPayments(applicationId: number): Promise<ApplicationPayment[]> {
  const response = await apiDataClient.get<ApiResponse<ApplicationPayment[]>>(endpoints.student.applicationPayments(applicationId));
  return response.data.data;
}

export async function getApplicationVouchers(applicationId: number): Promise<ApplicationVoucher[]> {
  const response = await apiDataClient.get<ApiResponse<ApplicationVoucher[]>>(endpoints.student.applicationVouchers(applicationId));
  return response.data.data;
}

export async function saveApplicationDraft(payload: ApplicationDraftPayload): Promise<StudentApplication> {
  const response = await apiDataClient.post<ApiResponse<StudentApplication>>(endpoints.student.applicationDraft, payload);
  return response.data.data;
}

export async function uploadApplicationDocument(applicationId: number, file: File, documentType = "ADDITIONAL"): Promise<ApplicationDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("documentType", documentType);
  const response = await apiDataClient.post<ApiResponse<ApplicationDocument>>(endpoints.student.applicationDocuments(applicationId), formData);
  return response.data.data;
}

export function getStudentDocumentUrl(documentId: number): string {
  return buildRequestUrl(endpoints.student.applicationDocument(documentId));
}

export async function submitApplication(applicationId: number): Promise<StudentApplication> {
  const response = await apiDataClient.post<ApiResponse<StudentApplication>>(endpoints.student.applicationSubmit(applicationId));
  return response.data.data;
}

export async function submitBankPaymentEvidence(applicationId: number, file: File, bankReference: string): Promise<{ paymentId: number; paymentStatus: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("bankReference", bankReference);
  const response = await apiDataClient.post<ApiResponse<{ paymentId: number; paymentStatus: string }>>(endpoints.student.applicationBankPaymentEvidence(applicationId), formData);
  return response.data.data;
}

export async function simulateAdmissionCardPayment(applicationId: number): Promise<ApplicationPayment> {
  if (!import.meta.env.DEV) throw new Error("Simulated admission payments are only available in development.");
  const response = await apiDataClient.post<ApiResponse<ApplicationPayment>>(
    endpoints.student.applicationSimulatedCardPayment(applicationId),
    { option: "DEMO_CARD_PENDING_REVIEW" },
  );
  return response.data.data;
}

export interface AdmissionOfferRecord {
  id: number;
  applicationId: number;
  status: "ISSUED" | "ACCEPTED" | "DECLINED" | "EXPIRED" | "WITHDRAWN";
  expiresAt: string;
  issuedAt: string;
  history?: Array<{ newStatus: string; changedAt: string; remarks?: string | null }>;
}

export async function getMyAdmissionOffers(): Promise<AdmissionOfferRecord[]> {
  const response = await apiDataClient.get<ApiResponse<AdmissionOfferRecord[]>>(endpoints.student.admissionOffers);
  return response.data.data;
}

export async function respondToAdmissionOffer(offerId: number, action: "ACCEPT" | "DECLINE"): Promise<AdmissionOfferRecord> {
  const response = await apiDataClient.post<ApiResponse<AdmissionOfferRecord>>(endpoints.student.admissionOfferResponse(offerId), { action });
  return response.data.data;
}

export async function requestEnrollment(offerId: number): Promise<{ id: number; status: string; enrollmentNumber?: string | null }> {
  const response = await apiDataClient.post<ApiResponse<{ id: number; status: string; enrollmentNumber?: string | null }>>(endpoints.student.enrollmentRequest(offerId), {});
  return response.data.data;
}

export async function activateStudentAccount(input: { token: string; password: string; passwordConfirmation: string }): Promise<{ enrollmentNumber: string; studentNumber: string; rollNumber: string }> {
  const response = await apiDataClient.post<ApiResponse<{ enrollmentNumber: string; studentNumber: string; rollNumber: string }>>(endpoints.student.activateStudentAccount, input);
  return response.data.data;
}

export async function getMyEnrollment(): Promise<{ id: number; status: string; enrollmentNumber?: string | null } | null> {
  const response = await apiDataClient.get<ApiResponse<{ id: number; status: string; enrollmentNumber?: string | null } | null>>(endpoints.student.enrollment);
  return response.data.data;
}
