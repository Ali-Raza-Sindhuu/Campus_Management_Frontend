import { apiDataClient } from '@/services/apiClient';
export type ApprovedRequisition = { id: number; requisitionNumber: string; requestedPositions: number; designation: string; department: string | null; faculty: string | null; closingDate: string | null };
export type Vacancy = { id: number; requisitionId: number; slug: string; publicTitle: string; description: string; responsibilities: string; qualifications: string; experience: string; skills: string; salaryInformation?: string | null; applicationInstructions: string; requiredDocuments: string; openingDate: string; closingDate: string; status: string; attachments: Array<{ id: number; attachmentType: string; originalName: string; url: string }> };
type Envelope<T> = { success: boolean; message: string; data: T };
const base = '/admin/hr/recruitment/vacancies';
export async function listApprovedRequisitions() { return (await apiDataClient.get<Envelope<ApprovedRequisition[]>>(`${base}/approved-requisitions`)).data.data; }
export async function listVacancies() { return (await apiDataClient.get<Envelope<Vacancy[]>>(base, { params: { limit: 100 } })).data.data; }
export async function createVacancy(requisitionId: number, body: Record<string, unknown>) { return (await apiDataClient.post<Envelope<Vacancy>>(`${base}/from-requisition/${requisitionId}`, body)).data.data; }
export async function updateVacancy(id: number, body: Record<string, unknown>) { return (await apiDataClient.patch<Envelope<Vacancy>>(`${base}/${id}`, body)).data.data; }
export async function uploadVacancyAttachment(id: number, file: File, attachmentType: 'BANNER' | 'PUBLIC_DOCUMENT', onProgress: (percent: number) => void) {
  const body = new FormData(); body.append('file', file); body.append('attachmentType', attachmentType);
  return (await apiDataClient.post<Envelope<unknown>>(`${base}/${id}/attachments`, body, { onUploadProgress: (event) => onProgress(event.total ? Math.round((event.loaded / event.total) * 100) : 0) })).data.data;
}
export async function deleteVacancyAttachment(id: number, attachmentId: number) { await apiDataClient.delete<Envelope<null>>(`${base}/${id}/attachments/${attachmentId}`); }
export async function vacancyAction(id: number, action: 'publish' | 'unpublish' | 'expire') { return (await apiDataClient.post<Envelope<Vacancy>>(`${base}/${id}/${action}`, {})).data.data; }
