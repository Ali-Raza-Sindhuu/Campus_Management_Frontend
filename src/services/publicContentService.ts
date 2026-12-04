import { apiDataClient } from './apiClient';
import { endpoints } from './endpoints';
import type { ApiResponse } from '@/types/api';
import type { Programme } from '@/types/university';
export interface PublicDepartment { id: number; name: string; code: string; description: string | null }
export interface PublicFaculty { id: number; code: string; name: string; shortName: string | null; description: string | null; departmentsCount: number }
export interface PublicCalendarEvent { id: number; title: string; description: string | null; eventType: string; startsAt: string; endsAt: string | null }
export interface PublicList<T> { rows: T[]; page: number; pageSize: number; total: number }
export function publicProgrammeLevel(value: string | null | undefined): Programme['level'] {
  const normalized = (value ?? '').toLowerCase();
  if (normalized.includes('bachelor') || normalized.includes('associate') || normalized.startsWith('bs')) return 'undergraduate';
  if (normalized.includes('postgraduate') || normalized.includes('master') || normalized.includes('doctor') || normalized.includes('mphil')) return 'postgraduate';
  if (normalized.includes('graduate')) return 'graduate';
  return 'not-specified';
}
export interface ContentPost { id: number; type: 'news' | 'event' | 'faq'; title: string; slug: string; summary: string | null; body: string; category: string | null; eventDate: string | null; location: string | null; publishedAt: string | null }
export interface PublicScholarship { id: number; code: string; name: string; description: string | null; category: string | null; benefitType: 'PERCENT' | 'FIXED_AMOUNT' | 'FULL'; benefitValue: number | null; maxBenefitValue: number | null; currency: string; applicationStart: string | null; applicationEnd: string | null }
export interface PublicScholarshipList { items: PublicScholarship[]; page: number; pageSize: number; total: number }
export interface PublicOutlineCourse {
  allocationId: number;
  courseId: number;
  code: string;
  name: string;
  credits: number;
  creditNotation: string;
  theoryCreditHours: number;
  practicalCreditHours: number;
  contactHoursPerWeek: number | null;
  courseType: string;
  gradingMode: string;
  isSummerEligible: boolean;
  classification: string;
  isMandatory: boolean;
  category: string | null;
  department: string | null;
  electiveGroup: { id: number; code: string; name: string } | null;
  prerequisites: Array<{ courseId: number; code: string; name: string; minimumGrade: string | null; isMandatory: boolean }>;
  corequisites: Array<{ courseId: number; code: string; name: string; isMandatory: boolean }>;
}
export interface PublicOutlineSemester {
  semesterNumber: number;
  name: string;
  typicalSeason: string | null;
  minimumCredits: number | null;
  maximumCredits: number | null;
  recommendedCredits: number | null;
  plannedCredits: number;
  courses: PublicOutlineCourse[];
  electiveGroups: Array<{ id: number; code: string; name: string; minimumCourses: number | null; maximumCourses: number | null; requiredCredits: number | null; courseCodes: string[] }>;
}
export interface PublicCurriculumOutline {
  program: {
    id: number;
    code: string;
    name: string;
    shortName: string | null;
    academicLevel: string | null;
    description: string | null;
    duration: string | null;
    creditHours: number | null;
    totalSemesters: number | null;
    entryRequirement: string | null;
    faculty: { id: number; code: string; name: string; shortName: string | null } | null;
    department: { id: number; code: string; name: string; shortName: string | null } | null;
    degree: { id: number; name: string; abbreviation: string; typicalDuration: string | null } | null;
    degreeType: { id: number; code: string; name: string; awardLevel: string | null } | null;
  };
  structure: { code: string; name: string; entryQualification: string | null; assessmentSystem: string; minimumGraduationCgpa: number | null } | null;
  versions: Array<{ id: number; curriculumId: number; curriculumCode: string; curriculumName: string; versionNumber: number; name: string; status: string; effectiveFrom: string; effectiveUntil: string | null }>;
  selectedVersion: (Omit<PublicCurriculumOutline["versions"][number], "curriculumName"> & { semesters: PublicOutlineSemester[] }) | null;
  totals: { totalCredits: number; semesterCredits: Array<{ semesterNumber: number; credits: number }> } | null;
  pathways: { incoming: Array<Record<string, unknown>>; outgoing: Array<Record<string, unknown>> };
}
export async function getPublicFaculties(page = 1, pageSize = 12, q = '', sort = 'name'): Promise<PublicList<PublicFaculty>> {
  const response = await apiDataClient.get<ApiResponse<PublicFaculty[]> & { meta: Omit<PublicList<unknown>, 'rows'> }>(
    endpoints.public.faculties,
    { params: { page, pageSize, q, sort } },
  );
  return { rows: response.data.data, ...response.data.meta };
}
export async function getPublicContent(type: ContentPost['type'], page = 0, limit = 12): Promise<{ rows: ContentPost[]; total: number }> { const response = await apiDataClient.get<ApiResponse<ContentPost[]> & { meta?: { total?: number } }>(endpoints.public.content, { params: { type, limit, offset: page * limit } }); return { rows: response.data.data, total: response.data.meta?.total ?? response.data.data.length }; }
export async function getPublicDepartments(page = 1, pageSize = 12, q = '', sort = 'name'): Promise<PublicList<PublicDepartment>> {
  const response = await apiDataClient.get<ApiResponse<PublicDepartment[]> & { meta: Omit<PublicList<unknown>, 'rows'> }>(
    endpoints.public.departments,
    { params: { page, pageSize, q, sort } },
  );
  return { rows: response.data.data, ...response.data.meta };
}
export async function getPublicCalendarEvents(page = 1, pageSize = 20, q = '', sort = 'startsAt', eventType?: string): Promise<PublicList<PublicCalendarEvent>> {
  const response = await apiDataClient.get<ApiResponse<PublicCalendarEvent[]> & { meta: Omit<PublicList<unknown>, 'rows'> }>(
    endpoints.public.academicCalendar,
    { params: { page, pageSize, q, sort, ...(eventType ? { eventType } : {}) } },
  );
  return { rows: response.data.data, ...response.data.meta };
}
export async function getPublicPrograms(page = 1, pageSize = 12, q = '', sort = 'name'): Promise<PublicList<Programme>> {
  const response = await apiDataClient.get<ApiResponse<Array<Record<string, unknown>>> & { meta: Omit<PublicList<unknown>, 'rows'> }>(
    endpoints.public.programs,
    { params: { page, pageSize, search: q, sort } },
  );
  const rows = response.data.data.map((item) => {
    const department = item.department as Record<string, unknown> | null | undefined;
    const faculty = department?.academicUnit as Record<string, unknown> | null | undefined;
    const degree = item.degree as Record<string, unknown> | null | undefined;
    const degreeType = degree?.degreeType as Record<string, unknown> | null | undefined;
    const level = publicProgrammeLevel(String(degreeType?.awardLevel ?? item.degree_level_name ?? item.academic_level ?? item.academicLevel ?? ''));
    const durationValue = item.durationValue;
    const durationUnit = item.durationUnit;
    const duration = item.duration
      ? String(item.duration)
      : typeof durationValue === 'number' && durationUnit
        ? `${durationValue} ${String(durationUnit).toLowerCase()}`
        : 'Not specified';
    return {
      id: String(item.program_id ?? item.id),
      name: String(item.page_title ?? item.name ?? ''),
      level,
      faculty: String(item.faculty ?? faculty?.name ?? department?.name ?? 'Not specified'),
      duration,
      summary: String(item.summary ?? item.description ?? ''),
    };
  });
  return { rows, ...response.data.meta };
}
export async function getPublicCurriculumOutline(programId: number): Promise<PublicCurriculumOutline> { const response = await apiDataClient.get<ApiResponse<PublicCurriculumOutline>>(endpoints.public.publicCurriculumOutline(programId)); return response.data.data; }
export async function getPublicScholarships(page = 1, pageSize = 20, q = ''): Promise<PublicScholarshipList> {
  const response = await apiDataClient.get<ApiResponse<PublicScholarship[]> & { meta: { page: number; pageSize: number; total: number } }>(
    endpoints.public.scholarships,
    { params: { page, pageSize, ...(q ? { q } : {}) } },
  );
  return { items: response.data.data, ...response.data.meta };
}
