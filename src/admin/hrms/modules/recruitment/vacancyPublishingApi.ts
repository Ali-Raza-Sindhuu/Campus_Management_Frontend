import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
export type ApprovedRequisition = { id: number; requisitionNumber: string; requestedPositions: number; designation: string; department: string | null; faculty: string | null; closingDate: string | null };
export type Vacancy = { id: number; requisitionId: number; slug: string; publicTitle: string; description: string; responsibilities: string; qualifications: string; experience: string; skills: string; salaryInformation?: string | null; applicationInstructions: string; requiredDocuments: string; openingDate: string; closingDate: string; status: string; attachments: Array<{ id: number; attachmentType: string; originalName: string; url: string }> };
type Envelope<T> = { success: boolean; message: string; data: T };
export async function listApprovedRequisitions() { return (await apiDataClient.get<Envelope<ApprovedRequisition[]>>(apiEndpoints.hr.vacancies.approvedRequisitions)).data.data; }
export async function listVacancies() { return (await apiDataClient.get<Envelope<Vacancy[]>>(apiEndpoints.hr.vacancies.adminList, { params: { limit: 100 } })).data.data; }
export async function createVacancy(requisitionId: number, body: Record<string, unknown>) { return (await apiDataClient.post<Envelope<Vacancy>>(apiEndpoints.hr.vacancies.fromRequisition(requisitionId), body)).data.data; }
export async function updateVacancy(id: number, body: Record<string, unknown>) { return (await apiDataClient.patch<Envelope<Vacancy>>(apiEndpoints.hr.vacancies.adminVacancy(id), body)).data.data; }
export async function uploadVacancyAttachment(id: number, file: File, attachmentType: 'BANNER' | 'PUBLIC_DOCUMENT', onProgress: (percent: number) => void) {
  const body = new FormData(); body.append('file', file); body.append('attachmentType', attachmentType);
  return (await apiDataClient.post<Envelope<unknown>>(apiEndpoints.hr.vacancies.attachments(id), body, { onUploadProgress: (event) => onProgress(event.total ? Math.round((event.loaded / event.total) * 100) : 0) })).data.data;
}
export async function deleteVacancyAttachment(id: number, attachmentId: number) { await apiDataClient.delete<Envelope<null>>(apiEndpoints.hr.vacancies.attachment(id, attachmentId)); }
export async function vacancyAction(id: number, action: 'publish' | 'unpublish' | 'expire') { return (await apiDataClient.post<Envelope<Vacancy>>(apiEndpoints.hr.vacancies.action(id, action), {})).data.data; }
