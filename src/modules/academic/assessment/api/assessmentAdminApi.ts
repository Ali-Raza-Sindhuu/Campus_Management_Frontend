import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

export interface ResultApprovalRecord {
  resultId: number;
  studentName: string;
  sectionName: string;
  courseCode: string;
  courseTitle: string;
  termName: string;
  totalMarks: number | null;
  letterGrade: string | null;
  status: 'SUBMITTED' | 'APPROVED';
  submittedAt: string | null;
}

export interface AcademicStudentOption {
  id: number;
  name: string;
  studentNumber: string;
  rollNumber: string;
  email: string;
}

export interface StudentAcademicRecords {
  transcript: Record<string, unknown>;
  degreeAudit: Record<string, unknown>;
}

type Row = Record<string, unknown>;

function objectRows(data: unknown, resource: string): Row[] {
  if (!Array.isArray(data) || data.some((item) => typeof item !== 'object' || item === null || Array.isArray(item))) {
    throw new TypeError(`${resource} response must be an array of records.`);
  }
  return data as Row[];
}

function objectData(data: unknown, resource: string): Record<string, unknown> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new TypeError(`${resource} response must be an object.`);
  }
  return data as Record<string, unknown>;
}

function numberValue(value: unknown, field: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new TypeError(`${field} in academic response must be a number.`);
  return parsed;
}

function nullableNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export async function getResultApprovalQueue(): Promise<ResultApprovalRecord[]> {
  const response = await apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.resultApprovalQueue);
  return objectRows(response.data.data, 'Result approval queue').map((row) => {
    const status = String(row.status ?? '').toUpperCase();
    if (status !== 'SUBMITTED' && status !== 'APPROVED') {
      throw new TypeError('Result approval queue contains an unsupported result status.');
    }
    return {
      resultId: numberValue(row.resultId ?? row.result_id, 'Result ID'),
      studentName: String(row.studentName ?? row.student_name ?? 'Student'),
      sectionName: String(row.sectionName ?? row.section_name ?? row.section ?? 'Section'),
      courseCode: String(row.courseCode ?? row.course_code ?? ''),
      courseTitle: String(row.courseTitle ?? row.course_title ?? ''),
      termName: String(row.termName ?? row.term_name ?? ''),
      totalMarks: nullableNumber(row.totalMarks ?? row.total_marks),
      letterGrade: nullableString(row.letterGrade ?? row.letter_grade),
      status,
      submittedAt: nullableString(row.submittedAt ?? row.submitted_at),
    };
  });
}

export async function transitionAcademicResult(resultId: number, status: 'APPROVED' | 'PUBLISHED'): Promise<void> {
  await apiDataClient.post<ApiEnvelope<unknown>>(
    apiEndpoints.academic.assessment.resultTransition(resultId),
    { status },
  );
}

export async function searchAcademicStudents(search: string): Promise<AcademicStudentOption[]> {
  const response = await apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.studentSearch, {
    params: { q: search },
  });
  return objectRows(response.data.data, 'Student search').map((row) => {
    return {
      id: numberValue(row.id, 'Student ID'),
      name: String(row.name ?? (`${row.firstName ?? ''} ${row.lastName ?? ''}`.trim() || 'Student')),
      studentNumber: String(row.studentNumber ?? row.student_number ?? ''),
      rollNumber: String(row.rollNumber ?? row.roll_number ?? ''),
      email: String(row.email ?? ''),
    };
  });
}

export async function getStudentAcademicRecords(studentId: number): Promise<StudentAcademicRecords> {
  const [transcriptResponse, auditResponse] = await Promise.all([
    apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.studentTranscript(studentId)),
    apiDataClient.get<ApiEnvelope<unknown>>(apiEndpoints.academic.assessment.studentDegreeAudit(studentId)),
  ]);
  return {
    transcript: objectData(transcriptResponse.data.data, 'Transcript'),
    degreeAudit: objectData(auditResponse.data.data, 'Degree audit'),
  };
}
