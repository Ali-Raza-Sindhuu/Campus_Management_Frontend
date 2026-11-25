import { apiDataClient } from './apiClient';
import { endpoints } from './endpoints';
import type { ApiResponse } from '@/types/api';
import type { Programme, Scholarship } from '@/types/university';
export interface PublicDepartment { id: number; name: string; code: string; description: string | null }
export interface PublicFaculty { id: number; code: string; name: string; shortName: string | null; description: string | null; departmentsCount: number }
export interface PublicCalendarEvent { id: number; title: string; description: string | null; eventType: string; startsOn: string; endsOn: string | null }
export interface ContentPost { id: number; type: 'news' | 'event' | 'faq'; title: string; slug: string; summary: string | null; body: string; category: string | null; eventDate: string | null; location: string | null; publishedAt: string | null }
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
  };
  structure: { code: string; name: string; entryQualification: string | null; assessmentSystem: string; minimumGraduationCgpa: number | null } | null;
  versions: Array<{ id: number; curriculumId: number; curriculumCode: string; curriculumName: string; versionNumber: number; name: string; status: string; effectiveFrom: string; effectiveUntil: string | null }>;
  selectedVersion: (Omit<PublicCurriculumOutline["versions"][number], "curriculumName"> & { semesters: PublicOutlineSemester[] }) | null;
  totals: { totalCredits: number; semesterCredits: Array<{ semesterNumber: number; credits: number }> } | null;
  pathways: { incoming: Array<Record<string, unknown>>; outgoing: Array<Record<string, unknown>> };
}
export async function getPublicFaculties(): Promise<PublicFaculty[]> { const response = await apiDataClient.get<ApiResponse<PublicFaculty[]>>(endpoints.public.faculties); return response.data.data; }
export async function getPublicContent(type: ContentPost['type'], page = 0, limit = 12): Promise<{ rows: ContentPost[]; total: number }> { const response = await apiDataClient.get<ApiResponse<ContentPost[]> & { meta?: { total?: number } }>(endpoints.public.content, { params: { type, limit, offset: page * limit } }); return { rows: response.data.data, total: response.data.meta?.total ?? response.data.data.length }; }
export async function getPublicDepartments(): Promise<PublicDepartment[]> { const response = await apiDataClient.get<ApiResponse<PublicDepartment[]>>(endpoints.public.departments); return response.data.data; }
export async function getPublicCalendarEvents(): Promise<PublicCalendarEvent[]> { const response = await apiDataClient.get<ApiResponse<PublicCalendarEvent[]>>(endpoints.public.academicCalendar); return response.data.data; }
export async function getPublicPrograms(): Promise<Programme[]> { const response = await apiDataClient.get<ApiResponse<Array<Record<string, unknown>>>>(endpoints.public.programs); return response.data.data.map((item) => ({ id: String(item.id), name: String(item.name ?? item.title ?? ''), level: (String(item.level ?? 'undergraduate').toLowerCase() as Programme['level']), faculty: String(item.faculty ?? item.departmentName ?? ''), duration: String(item.duration ?? ''), summary: String(item.summary ?? item.description ?? '') })); }
export async function getPublicCurriculumOutline(programId: number): Promise<PublicCurriculumOutline> { const response = await apiDataClient.get<ApiResponse<PublicCurriculumOutline>>(endpoints.public.publicCurriculumOutline(programId)); return response.data.data; }
export async function getPublicScholarships(): Promise<Scholarship[]> { throw new Error('Public scholarship data is not connected to a backend endpoint yet.'); }
