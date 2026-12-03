import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

export type ConvocationEventStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'COMPLETED' | 'CANCELLED';
export type ConvocationRegistrationStatus = 'INVITED' | 'CONFIRMED' | 'DECLINED' | 'ATTENDED' | 'ABSENT';
export type ConvocationAttendanceStatus = 'ATTENDED' | 'ABSENT';
export type ConvocationResponseStatus = 'CONFIRMED' | 'DECLINED';
export type ConvocationTransition = 'OPEN' | 'CLOSED' | 'COMPLETED' | 'CANCELLED';

export interface ConvocationEvent {
  id: number;
  title: string;
  academicYearId: number;
  date: string;
  venue: string;
  registrationDeadline: string | null;
  status: ConvocationEventStatus;
  version: number;
}

export interface ConvocationEventInput {
  title: string;
  academicYearId: number;
  date: string;
  venue: string;
  registrationDeadline?: string | null;
}

export interface ConvocationRegistration {
  registrationId: number;
  eventId: number;
  studentId: number;
  graduationApplicationId: number;
  status: ConvocationRegistrationStatus;
  guestCount: number;
  attendanceMarkedAt: string | null;
  attendanceMarkedBy: number | null;
  award: string | null;
  studentName: string;
  studentEmail: string;
}

export interface StudentConvocationInvitation {
  registrationId: number;
  eventId: number;
  status: ConvocationRegistrationStatus;
  guestCount: number;
  award: string | null;
  title: string;
  academicYearId: number;
  date: string;
  venue: string;
  registrationDeadline: string | null;
  eventStatus: ConvocationEventStatus;
}

function envelopeData<T>(path: string): Promise<T> {
  return apiDataClient.get<ApiEnvelope<T>>(path).then((response) => response.data.data);
}

function toConvocationEvent(row: Record<string, unknown>): ConvocationEvent {
  return {
    id: Number(row.id),
    title: String(row.title ?? ''),
    academicYearId: Number(row.academicYearId ?? row.academic_year_id),
    date: String(row.date ?? '').slice(0, 10),
    venue: String(row.venue ?? ''),
    registrationDeadline: row.registrationDeadline == null && row.registration_deadline == null
      ? null
      : String(row.registrationDeadline ?? row.registration_deadline).slice(0, 10),
    status: String(row.status ?? 'DRAFT') as ConvocationEventStatus,
    version: Number(row.version ?? 0),
  };
}

export async function listConvocationEvents(): Promise<ConvocationEvent[]> {
  const rows = await envelopeData<Array<Record<string, unknown>>>(apiEndpoints.examination.convocations.adminEvents);
  return rows.map(toConvocationEvent);
}

export async function createConvocationEvent(input: ConvocationEventInput): Promise<ConvocationEvent> {
  const response = await apiDataClient.post<ApiEnvelope<Record<string, unknown>>>(
    apiEndpoints.examination.convocations.adminEvents,
    input,
  );
  return toConvocationEvent(response.data.data);
}

export async function updateConvocationEvent(
  eventId: number,
  input: Partial<ConvocationEventInput> & { expectedVersion: number },
): Promise<ConvocationEvent> {
  const response = await apiDataClient.patch<ApiEnvelope<Record<string, unknown>>>(
    apiEndpoints.examination.convocations.adminEvent(eventId),
    input,
  );
  return toConvocationEvent(response.data.data);
}

export async function deleteConvocationEvent(eventId: number): Promise<void> {
  await apiDataClient.delete(apiEndpoints.examination.convocations.adminEvent(eventId));
}

export async function transitionConvocationEvent(
  eventId: number,
  status: ConvocationTransition,
  expectedVersion: number,
): Promise<ConvocationEvent> {
  const response = await apiDataClient.post<ApiEnvelope<Record<string, unknown>>>(
    apiEndpoints.examination.convocations.transition(eventId),
    { status, expectedVersion },
  );
  return toConvocationEvent(response.data.data);
}

export async function generateConvocationInvitations(eventId: number): Promise<{ created: number; skipped: number }> {
  const response = await apiDataClient.post<ApiEnvelope<{ created: number; skipped: number }>>(
    apiEndpoints.examination.convocations.generateInvitations(eventId),
  );
  return response.data.data;
}

export async function listConvocationRegistrations(eventId: number): Promise<ConvocationRegistration[]> {
  return envelopeData(apiEndpoints.examination.convocations.registrations(eventId));
}

export async function markConvocationAttendance(
  eventId: number,
  registrationId: number,
  status: ConvocationAttendanceStatus,
): Promise<ConvocationRegistration> {
  const response = await apiDataClient.post<ApiEnvelope<ConvocationRegistration>>(
    apiEndpoints.examination.convocations.attendance(eventId, registrationId),
    { status },
  );
  return response.data.data;
}

export async function markConvocationAttendanceBulk(
  eventId: number,
  marks: Array<{ registrationId: number; status: ConvocationAttendanceStatus }>,
): Promise<ConvocationRegistration[]> {
  const response = await apiDataClient.post<ApiEnvelope<ConvocationRegistration[]>>(
    apiEndpoints.examination.convocations.bulkAttendance(eventId),
    { marks },
  );
  return response.data.data;
}

export async function assignConvocationAward(
  eventId: number,
  registrationId: number,
  award: string | null,
): Promise<ConvocationRegistration> {
  const response = await apiDataClient.patch<ApiEnvelope<ConvocationRegistration>>(
    apiEndpoints.examination.convocations.award(eventId, registrationId),
    { award },
  );
  return response.data.data;
}

export async function downloadConvocationAttendeesCsv(eventId: number): Promise<Blob> {
  const response = await apiDataClient.get<Blob>(
    apiEndpoints.examination.convocations.attendeesCsv(eventId),
    { responseType: 'blob' },
  );
  return response.data;
}

export async function listStudentConvocationInvitations(): Promise<StudentConvocationInvitation[]> {
  return envelopeData(apiEndpoints.examination.convocations.studentInvitations);
}

export async function getStudentConvocationInvitation(eventId: number): Promise<StudentConvocationInvitation> {
  return envelopeData(apiEndpoints.examination.convocations.studentInvitation(eventId));
}

export async function respondToConvocationInvitation(
  eventId: number,
  status: ConvocationResponseStatus,
  guestCount?: number,
): Promise<unknown> {
  const response = await apiDataClient.post<ApiEnvelope<unknown>>(
    apiEndpoints.examination.convocations.respond(eventId),
    { status, ...(guestCount === undefined ? {} : { guestCount }) },
  );
  return response.data.data;
}

export async function approveGraduation(studentId: number): Promise<Record<string, unknown>> {
  const response = await apiDataClient.post<ApiEnvelope<Record<string, unknown>>>(
    apiEndpoints.examination.results.graduationApproval(studentId),
  );
  return response.data.data;
}
