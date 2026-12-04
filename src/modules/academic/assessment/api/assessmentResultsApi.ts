import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

export interface AssessmentComponent {
  id: number;
  type: string;
  title: string;
  weightPercent: number;
  maxMarks: number;
}

export interface AssessmentRosterEntry {
  registrationId: number;
  studentUserId: number;
  studentName: string;
  studentNumber?: string;
  marks: Array<{ componentId: number; marks: number | null }>;
}

export interface SectionResult {
  registrationId: number;
  totalMarks?: number;
  letterGrade?: string;
  status?: string;
}

export interface AssessmentWorkspace {
  components: AssessmentComponent[];
  roster: AssessmentRosterEntry[];
  results: SectionResult[];
}

type Row = Record<string, unknown>;

function objectRows(data: unknown, resource: string): Row[] {
  if (!Array.isArray(data) || data.some((item) => typeof item !== 'object' || item === null || Array.isArray(item))) {
    throw new TypeError(`${resource} response must be an array of records.`);
  }
  return data as Row[];
}

function requiredNumber(value: unknown, field: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new TypeError(`${field} in assessment response must be a number.`);
  return parsed;
}

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export async function getSectionAssessmentWorkspace(sectionId: number): Promise<AssessmentWorkspace> {
  const [componentsResponse, rosterResponse, resultsResponse] = await Promise.all([
    apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.sectionComponents(sectionId)),
    apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.sectionRoster(sectionId)),
    apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.sectionResults(sectionId)),
  ]);
  const components = objectRows(componentsResponse.data.data, 'Assessment components').map((row) => ({
    id: requiredNumber(row.id, 'Component ID'),
    type: String(row.componentType ?? row.component_type ?? 'Assessment'),
    title: String(row.title ?? 'Untitled assessment'),
    weightPercent: requiredNumber(row.weightPercent ?? row.weight_percent, 'Component weight'),
    maxMarks: requiredNumber(row.maxMarks ?? row.max_marks, 'Component maximum marks'),
  }));
  const roster = objectRows(rosterResponse.data.data, 'Assessment roster').map((row) => {
    const registrationId = requiredNumber(row.registrationId ?? row.registration_id, 'Registration ID');
    const studentUserId = requiredNumber(row.studentUserId ?? row.student_user_id, 'Student ID');
    const marks = Array.isArray(row.marks) ? row.marks : [];
    return {
      registrationId,
      studentUserId,
      studentName: String(row.studentName ?? row.student_name ?? `Student #${studentUserId}`),
      ...(optionalString(row.studentNumber ?? row.student_number) ? { studentNumber: optionalString(row.studentNumber ?? row.student_number) } : {}),
      marks: objectRows(marks, 'Assessment marks').map((mark) => ({
        componentId: requiredNumber(mark.componentId ?? mark.component_id, 'Mark component ID'),
        marks: optionalNumber(mark.marks ?? mark.marks_obtained) ?? null,
      })),
    };
  });
  const results = objectRows(resultsResponse.data.data, 'Section results').map((row) => ({
    registrationId: requiredNumber(row.registrationId ?? row.registration_id, 'Result registration ID'),
    totalMarks: optionalNumber(row.totalMarks ?? row.total_marks),
    letterGrade: optionalString(row.letterGrade ?? row.letter_grade),
    status: optionalString(row.status),
  }));
  return { components, roster, results };
}

export async function saveAssessmentMark(componentId: number, registrationId: number, marks: number | null): Promise<void> {
  await apiDataClient.post<ApiEnvelope<unknown>>(
    apiEndpoints.academic.assessment.componentMarks(componentId),
    { registrationId, marks },
  );
}

export async function computeSectionResults(sectionId: number): Promise<SectionResult[]> {
  const response = await apiDataClient.post<ApiEnvelope<unknown>>(
    apiEndpoints.academic.assessment.computeSectionResults(sectionId),
  );
  return objectRows(response.data.data, 'Computed results').map((row) => ({
    registrationId: requiredNumber(row.registrationId ?? row.registration_id, 'Result registration ID'),
    totalMarks: optionalNumber(row.totalMarks ?? row.total_marks),
    letterGrade: optionalString(row.letterGrade ?? row.letter_grade),
    status: optionalString(row.status),
  }));
}
