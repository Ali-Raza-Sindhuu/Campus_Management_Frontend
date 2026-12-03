import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';

export type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: { total?: number; limit?: number; offset?: number } };
export type TimetableSlot = {
  id: number; semesterId: number; sectionInstructorId: number; cohortSectionId: number | null; roomId: number;
  dayOfWeek: string; startTime: string; endTime: string; classType: string; status: string; version: number;
  instructorName?: string; courseCode?: string; sectionCode?: string; roomCode?: string;
};

export async function listTimetableSlots(params: { semesterId?: number; offset?: number; limit?: number } = {}) {
  const response = await apiDataClient.get<ApiEnvelope<TimetableSlot[]>>(endpoints.admin.academicTimetable, { params });
  return response.data;
}

export type TimetableDraft = Omit<TimetableSlot, 'id' | 'semesterId' | 'status' | 'version' | 'instructorName' | 'courseCode' | 'sectionCode' | 'roomCode'>;
export async function validateTimetable(slots: TimetableDraft[]) {
  const response = await apiDataClient.post<ApiEnvelope<{ valid: boolean; conflicts: Array<{ index: number; message: string }> }>>(apiEndpoints.academic.teaching.validateTimetable, { slots });
  return response.data.data;
}
export async function createTimetableSlot(slot: TimetableDraft) {
  const response = await apiDataClient.post<ApiEnvelope<TimetableSlot>>(endpoints.admin.academicTimetable, slot);
  return response.data.data;
}
export async function updateTimetableSlot(id: number, slot: Partial<TimetableDraft> & { expectedVersion: number }) {
  const response = await apiDataClient.patch<ApiEnvelope<TimetableSlot>>(apiEndpoints.academic.teaching.timetableSlot(id), slot);
  return response.data.data;
}
export async function cancelTimetableSlot(id: number) {
  await apiDataClient.delete(apiEndpoints.academic.teaching.timetableSlot(id));
}
