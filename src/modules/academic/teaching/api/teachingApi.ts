import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

interface ApiPageMeta {
  total?: number;
  limit?: number;
  offset?: number;
  page?: number;
  pageSize?: number;
}

export interface TeachingPage<T> {
  items: T[];
  total: number;
}

type TeachingListData<T> = T[] | { items: T[]; meta?: ApiPageMeta };

export interface AcademicRoom {
  id: number;
  code?: string;
  no?: string;
  name?: string;
  block?: string;
  floor?: number;
  type?: string;
  roomType?: string;
  capacity?: number;
  status?: string;
}

export interface AcademicTimetableSlot {
  id: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  courseCode?: string;
  courseName?: string;
  offeringSectionCode?: string;
  roomCode?: string;
  roomBlock?: string;
  instructorName?: string;
  status?: string;
}

export interface TeachingTerm {
  id: number;
  name: string;
  academicYear?: { name?: string };
  startDate?: string;
  status?: string;
}

export interface TeachingProgram {
  id: number;
  name: string;
  code?: string;
  isActive?: boolean;
}

export interface TeachingCurriculum {
  id: number;
  name: string;
  code?: string;
  isActive?: boolean;
}

export interface OfferingGenerationInput {
  termId: number;
  curriculumId: number;
  semesterNumber: number;
  dryRun: boolean;
}

export interface OfferingGenerationItem {
  courseId: number;
  courseCode: string;
  courseTitle: string;
  status: string;
  offeringId?: number;
  reason?: string;
  message?: string;
}

export interface OfferingGenerationResult {
  curriculumVersionId: number;
  versionNumber?: number;
  dryRun?: boolean;
  created: OfferingGenerationItem[];
  skipped: OfferingGenerationItem[];
  failed: OfferingGenerationItem[];
}

export interface AcademicSection {
  id: number;
  sectionCode: string;
  sectionName?: string;
  status: 'OPEN' | 'CLOSED' | 'CANCELLED' | string;
  termId: number;
  courseCode?: string;
  courseTitle?: string;
  mode?: string;
  capacity?: number;
  enrolledCount?: number;
  instructor?: { id: number; fullName?: string } | null;
}

export interface AcademicOffering {
  id: number;
  status: string;
  course: { id: number; code: string; title: string; creditHours?: number };
  department: { id: number; name: string } | null;
  sectionCount: number;
  totalCapacity: number;
  totalEnrolled: number;
}

interface OfferingListItemPayload {
  id: number | string;
  status?: string;
  course?: Partial<AcademicOffering['course']> | null;
  courseId?: number | string | null;
  course_id?: number | string | null;
  courseCode?: string | null;
  course_code?: string | null;
  courseTitle?: string | null;
  course_title?: string | null;
  department?: Partial<NonNullable<AcademicOffering['department']>> | null;
  departmentId?: number | string | null;
  department_id?: number | string | null;
  departmentName?: string | null;
  department_name?: string | null;
  sectionCount?: number | string | null;
  section_count?: number | string | null;
  totalCapacity?: number | string | null;
  total_capacity?: number | string | null;
  totalEnrolled?: number | string | null;
  total_enrolled?: number | string | null;
}

export type InstructorRole = 'LEAD' | 'CO_INSTRUCTOR' | 'LAB_INSTRUCTOR' | 'TEACHING_ASSISTANT';

export interface EmployeeOption {
  id: number;
  employeeNumber?: string;
  fullName: string;
  designation?: string;
  category?: string;
  status?: string;
}

export interface InstructorAssignmentInput {
  employeeId: number;
  role: InstructorRole;
  creditShare: number;
  startDate: string;
  contactHoursPerWeek?: number;
  overrideReason?: string;
}

export interface InstructorAssignment {
  id: number;
  employeeId: number;
  role: InstructorRole;
  creditShare: number;
  startDate: string;
}

export interface WeeklyGridSlot {
  id: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  status: string;
  course: { code: string; name: string };
  section: { id: number; code: string | null };
  cohort?: { id: number; code: string | null; name: string | null; sectionId: number | null; sectionCode: string | null } | null;
  instructor: { id: number; employeeNumber: string; name: string };
  room: { id: number; code: string; block: string | null };
  conflict: boolean;
}

export interface WeeklyGridCell {
  startTime: string;
  endTime: string;
  slots: WeeklyGridSlot[];
}

export interface WeeklyGridDay {
  day: string;
  cells: WeeklyGridCell[];
}

export interface WeeklyGrid {
  semesterId: number;
  days: string[];
  timeSlots: Array<{ startTime: string; endTime: string }>;
  matrix: WeeklyGridDay[];
  total: number;
}

export interface WeeklyGridFilters {
  termId: number;
  roomId?: number;
  instructorId?: number;
  batchId?: number;
  sectionId?: number;
  includeDraft: boolean;
}

function list<T>(data: TeachingListData<T>, meta?: ApiPageMeta): TeachingPage<T> {
  const items = Array.isArray(data) ? data : data.items;
  if (!Array.isArray(items)) {
    throw new TypeError('Teaching list response must contain an array or an items array.');
  }
  const nestedMeta = Array.isArray(data) ? undefined : data.meta;
  return { items, total: meta?.total ?? nestedMeta?.total ?? items.length };
}

export async function listTeachingTerms(): Promise<TeachingPage<TeachingTerm>> {
  const response = await apiDataClient.get<ApiEnvelope<TeachingListData<TeachingTerm>> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.calendar.terms,
    { params: { page: 1, pageSize: 100 } },
  );
  return list(response.data.data, response.data.meta);
}

export async function listTeachingPrograms(): Promise<TeachingPage<TeachingProgram>> {
  const response = await apiDataClient.get<ApiEnvelope<TeachingListData<TeachingProgram>> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.teaching.programs,
    { params: { page: 1, pageSize: 100 } },
  );
  return list(response.data.data, response.data.meta);
}

export async function listProgramCurricula(programId: number): Promise<TeachingPage<TeachingCurriculum>> {
  const response = await apiDataClient.get<ApiEnvelope<TeachingListData<TeachingCurriculum>>>(
    apiEndpoints.academic.teaching.programCurricula(programId),
  );
  return list(response.data.data);
}

export async function generateOfferings(input: OfferingGenerationInput): Promise<OfferingGenerationResult> {
  const response = await apiDataClient.post<ApiEnvelope<OfferingGenerationResult>>(
    apiEndpoints.academic.teaching.generateFromCurriculum,
    input,
  );
  return response.data.data;
}

export async function listCourseOfferings(search = '', page = 1, pageSize = 100): Promise<TeachingPage<AcademicOffering>> {
  const response = await apiDataClient.get<ApiEnvelope<TeachingListData<OfferingListItemPayload>> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.teaching.offerings,
    { params: { page, pageSize, search: search || undefined } },
  );
  const result = list(response.data.data, response.data.meta);
  return {
    ...result,
    items: result.items.map((item) => {
      const courseId = Number(item.course?.id ?? item.courseId ?? item.course_id);
      const fallbackCourse = Number.isFinite(courseId) && courseId > 0 ? `Course #${courseId}` : 'Course details unavailable';
      const courseCode = item.course?.code ?? item.courseCode ?? item.course_code ?? fallbackCourse;
      const courseTitle = item.course?.title ?? item.courseTitle ?? item.course_title ?? fallbackCourse;
      const departmentId = Number(item.department?.id ?? item.departmentId ?? item.department_id);
      const departmentName = item.department?.name ?? item.departmentName ?? item.department_name;
      const hasDepartment = departmentName != null && departmentName !== '';

      return {
        id: Number(item.id),
        status: item.status ?? 'unknown',
        course: {
          id: Number.isFinite(courseId) ? courseId : 0,
          code: courseCode,
          title: courseTitle,
          ...(item.course?.creditHours !== undefined ? { creditHours: item.course.creditHours } : {}),
        },
        department: hasDepartment
          ? { id: Number.isFinite(departmentId) ? departmentId : 0, name: departmentName }
          : null,
        sectionCount: Number(item.sectionCount ?? item.section_count ?? 0),
        totalCapacity: Number(item.totalCapacity ?? item.total_capacity ?? 0),
        totalEnrolled: Number(item.totalEnrolled ?? item.total_enrolled ?? 0),
      };
    }),
  };
}

export async function listAcademicSections(search = '', page = 1, pageSize = 100): Promise<TeachingPage<AcademicSection>> {
  const response = await apiDataClient.get<ApiEnvelope<TeachingListData<AcademicSection>> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.teaching.academicSections,
    { params: { page, pageSize, search: search || undefined } },
  );
  return list(response.data.data, response.data.meta);
}

export async function transitionSection(id: number, action: 'close' | 'cancel'): Promise<AcademicSection> {
  const response = await apiDataClient.post<ApiEnvelope<AcademicSection>>(
    apiEndpoints.academic.teaching.academicSectionStatusAction(id, action),
  );
  return response.data.data;
}

export async function searchFaculty(search: string): Promise<TeachingPage<EmployeeOption>> {
  const response = await apiDataClient.get<ApiEnvelope<TeachingListData<EmployeeOption>> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.teaching.employees,
    { params: { search, category: 'FACULTY', status: 'ACTIVE', limit: 25, offset: 0 } },
  );
  return list(response.data.data, response.data.meta);
}

export async function assignSectionInstructor(sectionId: number, input: InstructorAssignmentInput): Promise<InstructorAssignment> {
  const response = await apiDataClient.post<ApiEnvelope<InstructorAssignment>>(
    apiEndpoints.academic.teaching.sectionInstructors(sectionId),
    input,
  );
  return response.data.data;
}

export async function getWeeklyGrid(filters: WeeklyGridFilters): Promise<WeeklyGrid> {
  const { termId, ...otherFilters } = filters;
  const response = await apiDataClient.get<ApiEnvelope<WeeklyGrid>>(
    apiEndpoints.academic.teaching.weeklyGrid,
    { params: { semesterId: termId, ...otherFilters } },
  );
  return response.data.data;
}

export async function listAcademicRooms(): Promise<TeachingPage<AcademicRoom>> {
  const response = await apiDataClient.get<ApiEnvelope<AcademicRoom[]> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.teaching.rooms,
    { params: { page: 1, pageSize: 100 } },
  );
  return list(response.data.data, response.data.meta);
}

export async function listAcademicTimetableSlots(): Promise<TeachingPage<AcademicTimetableSlot>> {
  const response = await apiDataClient.get<ApiEnvelope<AcademicTimetableSlot[]> & { meta?: ApiPageMeta }>(
    apiEndpoints.academic.teaching.timetable,
    { params: { page: 1, pageSize: 100 } },
  );
  return list(response.data.data, response.data.meta);
}
