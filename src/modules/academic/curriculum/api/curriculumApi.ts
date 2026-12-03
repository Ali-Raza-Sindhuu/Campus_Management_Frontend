import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

export interface CurriculumSummary {
  id: number;
  programId: number;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface CurriculumVersionSummary {
  id: number;
  curriculumId: number;
  versionNumber: number;
  name: string;
  status: string;
  effectiveFrom: string;
  effectiveUntil: string | null;
  version: number;
}

export interface CurriculumCourseAllocation {
  id: number;
  courseId: number;
  classification: CurriculumClassification;
  isMandatory: boolean;
  creditsOverride: number | null;
  displayOrder: number;
  electiveGroupId: number | null;
  course?: { id: number; code: string; name: string; creditHours: number };
}

export const curriculumClassifications = [
  'CORE',
  'MAJOR',
  'GENERAL_EDUCATION',
  'ELECTIVE',
  'UNIVERSITY_CORE',
  'SUPPORTING',
  'INTERDISCIPLINARY',
  'DOMAIN_CORE',
  'DOMAIN_ELECTIVE',
  'CAPSTONE',
  'INTERNSHIP',
  'THESIS',
  'REMEDIAL',
  'NON_CREDIT',
] as const;

export type CurriculumClassification = typeof curriculumClassifications[number];

export interface CurriculumElectiveGroup {
  id: number;
  code: string;
  name: string;
  description: string | null;
  minimumCourses: number;
  maximumCourses: number;
  requiredCredits: number;
  courses?: CurriculumCourseAllocation[];
}

export interface CurriculumSemester {
  id: number;
  semesterNumber: number;
  name: string;
  minimumCredits: number;
  maximumCredits: number;
  recommendedCredits: number | null;
  typicalSeason: string | null;
  courses: CurriculumCourseAllocation[];
  electiveGroups: CurriculumElectiveGroup[];
}

export interface CurriculumVersion extends CurriculumVersionSummary {
  description: string | null;
  changeSummary: string | null;
  semesters: CurriculumSemester[];
}

export interface CurriculumValidationIssue {
  code: string;
  message: string;
  semesterNumber?: number;
  courseId?: number;
}

export interface CurriculumValidation {
  valid: boolean;
  errors: CurriculumValidationIssue[];
  warnings: CurriculumValidationIssue[];
  totalCredits: number;
  semesterCredits: Array<{ semesterNumber: number; credits: number }>;
  hec?: {
    ruleCode: string | null;
    enforcementMode: string | null;
    compliant: boolean;
    checks: unknown[];
    totals: unknown;
  };
}

async function getData<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const response = await apiDataClient.get<ApiEnvelope<T>>(path, { params });
  return response.data.data;
}

export function listCurriculaForProgram(programId: number): Promise<CurriculumSummary[]> {
  return getData(apiEndpoints.academic.curriculum.curricula(programId));
}

export async function createCurriculum(
  programId: number,
  input: Pick<CurriculumSummary, 'code' | 'name'> & { description?: string | null; isActive?: boolean },
): Promise<CurriculumSummary> {
  const response = await apiDataClient.post<ApiEnvelope<CurriculumSummary>>(
    apiEndpoints.academic.curriculum.curricula(programId),
    input,
  );
  return response.data.data;
}

export async function createCurriculumVersion(
  curriculumId: number,
  input: {
    versionNumber: number;
    name: string;
    effectiveFrom: string;
    effectiveUntil?: string | null;
    description?: string | null;
    changeSummary?: string | null;
  },
): Promise<CurriculumVersion> {
  const response = await apiDataClient.post<ApiEnvelope<CurriculumVersion>>(
    apiEndpoints.academic.curriculum.curriculumVersions(curriculumId),
    input,
  );
  return response.data.data;
}

export function listCurriculumVersions(curriculumId: number): Promise<CurriculumVersionSummary[]> {
  return getData(apiEndpoints.academic.curriculum.curriculumVersions(curriculumId));
}

export function getCurriculumVersion(versionId: number): Promise<CurriculumVersion> {
  return getData(apiEndpoints.academic.curriculum.curriculumVersion(versionId));
}

export async function updateCurriculumCourseAllocation(
  allocationId: number,
  input: { classification: CurriculumClassification },
): Promise<CurriculumCourseAllocation> {
  const response = await apiDataClient.patch<ApiEnvelope<CurriculumCourseAllocation>>(
    apiEndpoints.academic.curriculum.courseAllocation(allocationId),
    input,
  );
  return response.data.data;
}

export async function updateCurriculumElectiveGroup(
  groupId: number,
  input: { requiredCredits: number },
): Promise<CurriculumElectiveGroup> {
  const response = await apiDataClient.patch<ApiEnvelope<CurriculumElectiveGroup>>(
    apiEndpoints.academic.curriculum.electiveGroup(groupId),
    input,
  );
  return response.data.data;
}

export async function updateCurriculumVersion(
  versionId: number,
  input: Partial<Pick<CurriculumVersion, 'name' | 'description' | 'effectiveFrom' | 'effectiveUntil'>> & {
    expectedVersion: number;
  },
): Promise<CurriculumVersion> {
  const response = await apiDataClient.patch<ApiEnvelope<CurriculumVersion>>(
    apiEndpoints.academic.curriculum.curriculumVersion(versionId),
    input,
  );
  return response.data.data;
}

export async function cloneCurriculumVersion(
  versionId: number,
  input: { versionNumber: number; name?: string; changeSummary?: string | null },
): Promise<CurriculumVersion> {
  const response = await apiDataClient.post<ApiEnvelope<CurriculumVersion>>(
    apiEndpoints.academic.curriculum.cloneVersion(versionId),
    input,
  );
  return response.data.data;
}

export function validateCurriculumVersion(versionId: number): Promise<CurriculumValidation> {
  return apiDataClient
    .post<ApiEnvelope<CurriculumValidation>>(apiEndpoints.academic.curriculum.validateVersion(versionId), {})
    .then((response) => response.data.data);
}
