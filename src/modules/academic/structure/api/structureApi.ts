import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope, Paginated } from '@/shared/api/types';

export interface DegreeLevel {
  id: number;
  code: string;
  name: string;
  rank: number;
  defaultDurationSemesters: number | null;
  maxDurationSemesters: number | null;
  minCreditHours: number | null;
  maxCreditHours: number | null;
  minGraduationCgpa: number | null;
  description: string | null;
  status: 'active' | 'inactive' | 'archived';
  programCount?: number;
}

export type DegreeLevelInput = Omit<DegreeLevel, 'id' | 'programCount'>;

export interface DegreeLevelRule {
  id: number;
  degreeLevelId: number;
  minCgpa: number | null;
  defaultDurationSemesters: number | null;
  defaultMaxDurationSemesters: number | null;
  defaultTotalCreditHours: number | null;
}

export interface AcademicProgramOption {
  id: number;
  code: string;
  name: string;
}

export interface AcademicCourseOption {
  id: number;
  label: string;
  creditHours: number;
  department: string | null;
  level: string | number | null;
}

export interface CourseLearningOutcome {
  id: number;
  courseId: number;
  code: string;
  description: string;
  position: number;
}

export interface ProgramLearningOutcome {
  id: number;
  programId: number;
  code: string;
  title: string;
  description: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  version: number;
}

export interface CloPloMappingInput {
  cloId: number;
  ploId: number;
  level: number;
}

export interface CloPloMapping extends CloPloMappingInput {
  id: number;
  cloCode: string;
  cloTitle: string;
  programId: number;
  ploCode: string;
  ploTitle: string;
}

export interface ProgramCoverage {
  programId: number;
  plos: Array<ProgramLearningOutcome & { mappings: unknown[]; mappingCount: number }>;
  unmappedPlos: Array<{ id: number; code: string; title: string }>;
  courses: Array<{
    courseId: number;
    courseCode: string;
    courseName: string;
    cloCount: number;
    mappedCloCount: number;
    unmappedCloCount: number;
    hasUnmappedClos: boolean;
  }>;
  unmappedCourses: Array<{
    courseId: number;
    courseCode: string;
    courseName: string;
    cloCount: number;
    mappedCloCount: number;
    unmappedCloCount: number;
    hasUnmappedClos: boolean;
  }>;
}

export type PrerequisiteType = 'prerequisite' | 'corequisite' | 'antirequisite';

export interface PrerequisiteRelationship {
  id: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  requiredCourseId: number;
  requiredCourseCode: string;
  requiredCourseTitle: string;
  type: PrerequisiteType;
  minGrade: string | null;
  isActive: boolean;
  inconsistentCurricula: Array<{ code: string; message: string; curriculumId: number; curriculumName: string }>;
}

export interface PrerequisiteInput {
  courseId: number;
  requiredCourseId: number;
  type: PrerequisiteType;
  minGrade?: string | null;
  isActive?: boolean;
}

async function getData<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const response = await apiDataClient.get<ApiEnvelope<T>>(path, { params });
  return response.data.data;
}

export async function listDegreeLevels(params: {
  page: number;
  pageSize: number;
  q?: string;
  status?: DegreeLevel['status'];
}): Promise<Paginated<DegreeLevel>> {
  const response = await apiDataClient.get<ApiEnvelope<DegreeLevel[]> & { meta: Paginated<unknown> }>(
    apiEndpoints.academic.structure.degreeLevels,
    { params },
  );
  return {
    items: response.data.data,
    total: response.data.meta.total,
    page: response.data.meta.page,
    pageSize: response.data.meta.pageSize,
  };
}

export async function createDegreeLevel(input: DegreeLevelInput): Promise<DegreeLevel> {
  const response = await apiDataClient.post<ApiEnvelope<DegreeLevel>>(apiEndpoints.academic.structure.degreeLevels, input);
  return response.data.data;
}

export async function updateDegreeLevel(id: number, input: Partial<DegreeLevelInput>): Promise<DegreeLevel> {
  const response = await apiDataClient.put<ApiEnvelope<DegreeLevel>>(apiEndpoints.academic.structure.degreeLevel(id), input);
  return response.data.data;
}

export async function archiveDegreeLevel(id: number): Promise<DegreeLevel> {
  const response = await apiDataClient.patch<ApiEnvelope<DegreeLevel>>(apiEndpoints.academic.structure.degreeLevelArchive(id), {});
  return response.data.data;
}

export function getDegreeLevelRule(id: number): Promise<DegreeLevelRule> {
  return getData(apiEndpoints.academic.structure.degreeLevelActiveRule(id));
}

export function getAcademicProgramOptions(): Promise<AcademicProgramOption[]> {
  return getData(apiEndpoints.academic.structure.programs);
}

export function getAcademicCourseOptions(): Promise<AcademicCourseOption[]> {
  return getData(apiEndpoints.academic.structure.courseLookup);
}

export function listCourseOutcomes(courseId: number): Promise<CourseLearningOutcome[]> {
  return getData(apiEndpoints.academic.structure.courseOutcomes(courseId));
}

export async function createCourseOutcome(
  courseId: number,
  input: Pick<CourseLearningOutcome, 'code' | 'description'> & { position?: number },
): Promise<CourseLearningOutcome> {
  const response = await apiDataClient.post<ApiEnvelope<CourseLearningOutcome>>(
    apiEndpoints.academic.structure.courseOutcomes(courseId),
    input,
  );
  return response.data.data;
}

export async function updateCourseOutcome(
  courseId: number,
  outcomeId: number,
  input: Partial<Pick<CourseLearningOutcome, 'code' | 'description' | 'position'>>,
): Promise<CourseLearningOutcome> {
  const response = await apiDataClient.put<ApiEnvelope<CourseLearningOutcome>>(
    apiEndpoints.academic.structure.courseOutcome(courseId, outcomeId),
    input,
  );
  return response.data.data;
}

export async function deleteCourseOutcome(courseId: number, outcomeId: number): Promise<void> {
  await apiDataClient.delete(apiEndpoints.academic.structure.courseOutcome(courseId, outcomeId));
}

export function listProgramLearningOutcomes(
  programId: number,
  status: ProgramLearningOutcome['status'] = 'ACTIVE',
): Promise<ProgramLearningOutcome[]> {
  return getData(apiEndpoints.academic.structure.programPlos(programId), { status });
}

export async function createProgramLearningOutcome(
  programId: number,
  input: Pick<ProgramLearningOutcome, 'code' | 'title' | 'description'>,
): Promise<ProgramLearningOutcome> {
  const response = await apiDataClient.post<ApiEnvelope<ProgramLearningOutcome>>(
    apiEndpoints.academic.structure.programPlos(programId),
    input,
  );
  return response.data.data;
}

export async function updateProgramLearningOutcome(
  programId: number,
  ploId: number,
  input: Partial<Pick<ProgramLearningOutcome, 'code' | 'title' | 'description'>> & { expectedVersion: number },
): Promise<ProgramLearningOutcome> {
  const response = await apiDataClient.put<ApiEnvelope<ProgramLearningOutcome>>(
    apiEndpoints.academic.structure.programPlo(programId, ploId),
    input,
  );
  return response.data.data;
}

export async function archiveProgramLearningOutcome(
  programId: number,
  ploId: number,
  input: { expectedVersion: number; force?: boolean },
): Promise<void> {
  await apiDataClient.post(apiEndpoints.academic.structure.programPloArchive(programId, ploId), input);
}

export function listCourseMappings(courseId: number): Promise<CloPloMapping[]> {
  return getData(apiEndpoints.academic.structure.courseMappings(courseId));
}

export async function replaceCourseMappings(
  courseId: number,
  mappings: CloPloMappingInput[],
): Promise<{ courseId: number; mappingCount: number }> {
  const response = await apiDataClient.put<ApiEnvelope<{ courseId: number; mappingCount: number }>>(
    apiEndpoints.academic.structure.courseMappings(courseId),
    { mappings },
  );
  return response.data.data;
}

export function getProgramCoverage(programId: number): Promise<ProgramCoverage> {
  return getData(apiEndpoints.academic.structure.programCoverage(programId));
}

export async function listPrerequisiteRelationships(params: {
  page: number;
  pageSize: number;
  courseId?: number;
  type?: PrerequisiteType;
}): Promise<Paginated<PrerequisiteRelationship>> {
  const response = await apiDataClient.get<ApiEnvelope<PrerequisiteRelationship[]> & { meta: Paginated<unknown> }>(
    apiEndpoints.academic.structure.prerequisites,
    { params },
  );
  return {
    items: response.data.data,
    total: response.data.meta.total,
    page: response.data.meta.page,
    pageSize: response.data.meta.pageSize,
  };
}

export async function createPrerequisiteRelationship(input: PrerequisiteInput): Promise<PrerequisiteRelationship> {
  const response = await apiDataClient.post<ApiEnvelope<PrerequisiteRelationship>>(
    apiEndpoints.academic.structure.prerequisites,
    input,
  );
  return response.data.data;
}

export async function updatePrerequisiteRelationship(
  id: number,
  input: Partial<PrerequisiteInput>,
): Promise<PrerequisiteRelationship> {
  const response = await apiDataClient.put<ApiEnvelope<PrerequisiteRelationship>>(
    apiEndpoints.academic.structure.prerequisite(id),
    input,
  );
  return response.data.data;
}

export async function deletePrerequisiteRelationship(id: number): Promise<void> {
  await apiDataClient.delete(apiEndpoints.academic.structure.prerequisite(id));
}

export function getCoursePrerequisites(courseId: number): Promise<PrerequisiteRelationship[]> {
  return getData(apiEndpoints.academic.structure.coursePrerequisites(courseId));
}

export function getCourseDependents(courseId: number): Promise<PrerequisiteRelationship[]> {
  return getData(apiEndpoints.academic.structure.courseDependents(courseId));
}

export function getCoursePrerequisiteChain(courseId: number): Promise<unknown> {
  return getData(apiEndpoints.academic.structure.prerequisiteChain(courseId), { depth: 20 });
}
