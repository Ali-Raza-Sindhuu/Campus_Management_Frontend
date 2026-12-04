import { endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

export interface PublishingQueueItem {
  id: number;
  programId: number;
  intakeSemesterId: number;
  seats: number;
  applicationOpenDate: string;
  applicationCloseDate: string;
  status: 'ACADEMIC_REVIEW' | 'MARKETING_REVIEW';
}

type Row = Record<string, unknown>;

function objectRows(data: unknown): Row[] {
  if (!Array.isArray(data) || data.some((item) => typeof item !== 'object' || item === null || Array.isArray(item))) {
    throw new TypeError('Program offerings response must be an array of records.');
  }
  return data as Row[];
}

function numberValue(value: unknown, field: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new TypeError(`${field} in program offering response must be a number.`);
  return parsed;
}

export async function listPublishingQueue(): Promise<PublishingQueueItem[]> {
  const response = await apiDataClient.get<ApiEnvelope<unknown>>(endpoints.admin.academicProgramOfferings);
  return objectRows(response.data.data)
    .map((row) => ({
      id: numberValue(row.id, 'Offering ID'),
      programId: numberValue(row.programId ?? row.program_id, 'Program ID'),
      intakeSemesterId: numberValue(row.intakeSemesterId ?? row.intake_semester_id, 'Intake term ID'),
      seats: numberValue(row.seats, 'Seats'),
      applicationOpenDate: String(row.applicationOpenDate ?? row.application_open_date ?? ''),
      applicationCloseDate: String(row.applicationCloseDate ?? row.application_close_date ?? ''),
      status: String(row.status ?? '').toUpperCase(),
    }))
    .filter((row): row is PublishingQueueItem => row.status === 'ACADEMIC_REVIEW' || row.status === 'MARKETING_REVIEW');
}

export async function transitionPublishingQueueItem(id: number, status: 'MARKETING_REVIEW' | 'PUBLISHED'): Promise<void> {
  await apiDataClient.post<ApiEnvelope<unknown>>(
    endpoints.admin.academicProgramOfferingTransition(id),
    { status },
  );
}
