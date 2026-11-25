import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import type { AcademicApiEnvelope, AcademicCourse, AcademicDepartment, AcademicOverview, AcademicUnit, Degree, DegreeType, Programme } from '@/types/academicStructure';
import type { Dept, Faculty } from '@/apps/campus-erp/store/orgSlice';
import type { ProgramMaster } from '@/apps/campus-erp/store/programModel';
import { STUDY_MODES } from '@/apps/campus-erp/store/programModel';

export interface InstitutionProfileInput {
  name: string;
  shortName: string | null;
  code: string;
  institutionType: 'UNIVERSITY' | 'COLLEGE' | 'INSTITUTE';
  email: string;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  status: 'ACTIVE' | 'INACTIVE';
}

export async function getAcademicStructureOverview(): Promise<AcademicOverview> {
  const response = await apiDataClient.get<AcademicApiEnvelope<AcademicOverview>>(endpoints.admin.academicOverview);
  return response.data.data;
}

export async function getInstitutionProfile(): Promise<InstitutionProfileInput | null> {
  const response = await apiDataClient.get<AcademicApiEnvelope<InstitutionProfileInput | null>>(endpoints.admin.institutionProfile);
  return response.data.data;
}

export async function saveInstitutionProfile(profile: InstitutionProfileInput): Promise<InstitutionProfileInput> {
  const response = await apiDataClient.put<AcademicApiEnvelope<InstitutionProfileInput>>(endpoints.admin.institutionProfile, profile);
  return response.data.data;
}

export type AcademicUnitInput = Pick<AcademicUnit,
  'code' | 'name' | 'shortName' | 'unitType' | 'parentId' | 'description' | 'headName' | 'establishedOn' | 'isActive'
>;
export type AcademicDepartmentInput = Pick<AcademicDepartment,
  'code' | 'name' | 'shortName' | 'description' | 'academicUnitId' | 'headName' | 'establishedOn' | 'isActive'
> & Partial<Pick<AcademicDepartment, 'headEmployeeId'>>;

const createdAtValue = (value?: string | Date): number => {
  const timestamp = value ? new Date(value).getTime() : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
};

function toFaculty(unit: AcademicUnit): Faculty {
  return {
    id: String(unit.id),
    code: unit.code,
    name: unit.name,
    shortName: unit.shortName ?? unit.code,
    deanId: unit.headName ?? '',
    description: unit.description ?? '',
    establishedDate: unit.establishedOn ?? '',
    status: unit.isActive ? 'Active' : 'Inactive',
    createdAt: createdAtValue(unit.createdAt),
  };
}

function toDepartment(department: AcademicDepartment): Dept {
  return {
    apiId: department.id,
    code: department.code,
    name: department.name,
    shortName: department.shortName ?? department.code,
    facultyId: department.academicUnitId == null ? '' : String(department.academicUnitId),
    hodId: department.headEmployeeId == null ? '' : String(department.headEmployeeId),
    hod: department.headName ?? '',
    description: department.description ?? '',
    establishedDate: department.establishedOn ?? '',
    status: department.isActive ? 'Active' : 'Inactive',
    createdAt: createdAtValue(department.createdAt),
  };
}

export async function getAcademicOrganization(): Promise<{ faculties: Faculty[]; departments: Dept[] }> {
  const [unitResponse, departmentResponse] = await Promise.all([
    apiDataClient.get<AcademicApiEnvelope<AcademicUnit[]>>(endpoints.admin.academicUnits),
    apiDataClient.get<AcademicApiEnvelope<AcademicDepartment[]>>(endpoints.admin.academicDepartments),
  ]);
  return {
    faculties: unitResponse.data.data.filter((unit) => unit.unitType === 'FACULTY').map(toFaculty),
    departments: departmentResponse.data.data.map(toDepartment),
  };
}

export async function createAcademicUnit(input: AcademicUnitInput): Promise<AcademicUnit> {
  const response = await apiDataClient.post<AcademicApiEnvelope<AcademicUnit>>(endpoints.admin.academicUnits, input);
  return response.data.data;
}

export async function updateAcademicUnit(id: number, input: Partial<AcademicUnitInput>): Promise<AcademicUnit> {
  const response = await apiDataClient.patch<AcademicApiEnvelope<AcademicUnit>>(endpoints.admin.academicUnit(id), input);
  return response.data.data;
}

export async function deleteAcademicUnit(id: number): Promise<void> {
  await apiDataClient.delete(endpoints.admin.academicUnit(id));
}

export async function createAcademicDepartment(input: AcademicDepartmentInput): Promise<AcademicDepartment> {
  const response = await apiDataClient.post<AcademicApiEnvelope<AcademicDepartment>>(endpoints.admin.academicDepartments, input);
  return response.data.data;
}

export async function updateAcademicDepartment(id: number, input: Partial<AcademicDepartmentInput>): Promise<AcademicDepartment> {
  const response = await apiDataClient.patch<AcademicApiEnvelope<AcademicDepartment>>(endpoints.admin.academicDepartment(id), input);
  return response.data.data;
}

export async function deleteAcademicDepartment(id: number): Promise<void> {
  await apiDataClient.delete(endpoints.admin.academicDepartment(id));
}

export async function getAcademicDegrees(): Promise<Degree[]> {
  const response = await apiDataClient.get<AcademicApiEnvelope<Degree[]>>(endpoints.admin.academicDegrees);
  return response.data.data;
}

export interface AcademicProgramInput {
  departmentId: number;
  facultyId?: number;
  degreeId: number;
  name: string;
  code: string;
  shortName: string;
  hecCode: string;
  academicLevel: string;
  studyMode: ProgramMaster['studyMode'];
  minimumPercentage: number;
  allowedShifts: string[];
  description: string | null;
  creditHours: number;
  totalSemesters: number;
  durationValue: number;
  durationUnit: 'YEARS';
  approvedIntakeCapacity: number;
  entryRequirement: string;
  isCreditBearing: boolean;
  programmeStatus: 'ACTIVE' | 'PHASED_OUT';
  isActive: boolean;
}

function toProgramMaster(program: Programme): ProgramMaster {
  const totalSemesters = program.totalSemesters ?? 0;
  const semesterYears = Math.ceil(totalSemesters / 2);
  const durationYears = program.durationUnit === 'YEARS'
    ? program.durationValue ?? semesterYears
    : program.durationUnit === 'SEMESTERS'
      ? Math.ceil((program.durationValue ?? totalSemesters) / 2)
      : semesterYears;
  const awardLevel = program.degree?.degreeType?.awardLevel;
  const academicLevel = program.academicLevel ?? (
    awardLevel === 'DOCTORATE' ? 'PhD'
      : awardLevel === 'MASTER' || awardLevel === 'MPHIL' ? 'MS/MPhil'
        : awardLevel === 'BACHELOR' ? 'BS 4-Year' : ''
  );
  const studyMode = program.studyMode && STUDY_MODES.includes(program.studyMode as ProgramMaster['studyMode'])
    ? program.studyMode as ProgramMaster['studyMode']
    : 'Regular';
  return {
    id: String(program.id),
    code: program.code,
    name: program.name,
    shortName: program.shortName ?? program.code,
    facultyId: program.department?.academicUnitId == null ? '' : String(program.department.academicUnitId),
    departmentId: program.department?.code ?? '',
    degreeId: String(program.degreeId),
    hecCode: program.hecCode ?? '',
    academicLevel,
    totalCreditHours: program.creditHours ?? 0,
    durationYears,
    totalSemesters,
    studyMode,
    eligibility: program.entryRequirement ?? '',
    minimumPercentage: program.minimumPercentage ?? 0,
    allowedShifts: program.allowedShifts ?? [],
    maximumIntake: program.approvedIntakeCapacity ?? 0,
    description: program.description ?? '',
    status: program.isActive ? 'Active' : 'Inactive',
    createdAt: createdAtValue(program.createdAt),
    updatedAt: createdAtValue(program.updatedAt),
  };
}

export async function getAcademicPrograms(): Promise<ProgramMaster[]> {
  const response = await apiDataClient.get<AcademicApiEnvelope<Programme[]>>(endpoints.admin.academicPrograms);
  return response.data.data.map(toProgramMaster);
}

export async function createAcademicProgram(input: AcademicProgramInput): Promise<ProgramMaster> {
  const response = await apiDataClient.post<AcademicApiEnvelope<Programme>>(endpoints.admin.academicPrograms, input);
  return toProgramMaster(response.data.data);
}

export async function updateAcademicProgram(id: number, input: Partial<AcademicProgramInput>): Promise<ProgramMaster> {
  const response = await apiDataClient.patch<AcademicApiEnvelope<Programme>>(endpoints.admin.academicProgram(id), input);
  return toProgramMaster(response.data.data);
}

export async function getAcademicDegreeTypes(): Promise<DegreeType[]> {
  const response = await apiDataClient.get<AcademicApiEnvelope<DegreeType[]>>(endpoints.admin.degreeTypes);
  return response.data.data;
}

export async function createAcademicDegree(input: Pick<Degree, 'name' | 'abbreviation' | 'description' | 'degreeTypeId' | 'isActive'>): Promise<Degree> {
  const response = await apiDataClient.post<AcademicApiEnvelope<Degree>>(endpoints.admin.academicDegrees, input);
  return response.data.data;
}

export async function updateAcademicDegree(id: number, input: Partial<Pick<Degree, 'name' | 'abbreviation' | 'description' | 'degreeTypeId' | 'isActive'>>): Promise<Degree> {
  const response = await apiDataClient.patch<AcademicApiEnvelope<Degree>>(endpoints.admin.academicDegree(id), input);
  return response.data.data;
}

export interface AcademicCourseCategory {
  id: number;
  version: number;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
}
export type AcademicCourseCategoryInput = Pick<AcademicCourseCategory, 'code' | 'name'> &
  Partial<Pick<AcademicCourseCategory, 'description' | 'isActive'>>;
export type AcademicCourseCategoryUpdate = Partial<AcademicCourseCategoryInput> & { version: number };

export interface AcademicCourseDetail extends AcademicCourse {
  category?: Pick<AcademicCourseCategory, 'id' | 'name'> | null;
  prerequisites?: Array<{ id: number; prerequisiteCourseId: number; prerequisiteCourse?: Pick<AcademicCourse, 'id' | 'code' | 'name'> }>;
  corequisites?: Array<{ id: number; corequisiteCourseId: number; corequisiteCourse?: Pick<AcademicCourse, 'id' | 'code' | 'name'> }>;
  equivalencies?: Array<{ id: number; equivalentCourseId: number; equivalencyType: 'EXACT' | 'REPLACEMENT'; description: string | null; equivalentCourse?: Pick<AcademicCourse, 'id' | 'code' | 'name'> }>;
}

export interface AcademicCoursePage {
  items: AcademicCourseDetail[];
  total: number;
}

export interface AcademicCourseQuery {
  q?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  limit?: number;
  offset?: number;
}

export type AcademicCourseInput = Pick<AcademicCourse,
  'code' | 'name' | 'creditHours' | 'theoryCreditHours' | 'practicalCreditHours'
> & Partial<Pick<AcademicCourse,
  'categoryId' | 'departmentId' | 'description' | 'courseType' | 'courseNumberLevel' |
  'gradingMode' | 'isCreditBearing' | 'isSummerEligible' | 'isActive' | 'status'
>>;

export async function getAcademicCourseCategories(): Promise<AcademicCourseCategory[]> {
  const response = await apiDataClient.get<AcademicApiEnvelope<AcademicCourseCategory[]>>(endpoints.admin.courseCategories);
  return response.data.data;
}

export async function createAcademicCourseCategory(input: AcademicCourseCategoryInput): Promise<AcademicCourseCategory> {
  const response = await apiDataClient.post<AcademicApiEnvelope<AcademicCourseCategory>>(endpoints.admin.courseCategories, input);
  return response.data.data;
}

export async function updateAcademicCourseCategory(id: number, input: AcademicCourseCategoryUpdate): Promise<AcademicCourseCategory> {
  const response = await apiDataClient.patch<AcademicApiEnvelope<AcademicCourseCategory>>(endpoints.admin.courseCategory(id), input);
  return response.data.data;
}

export async function getAcademicCourses(query: AcademicCourseQuery = {}): Promise<AcademicCoursePage> {
  const limit = query.limit ?? 25;
  const offset = query.offset ?? 0;
  const response = await apiDataClient.get<AcademicApiEnvelope<AcademicCourse[]> & { meta: { total: number } }>(
    endpoints.admin.courses,
    { params: { ...query, limit, offset } },
  );
  const items = await Promise.all(response.data.data.map(async ({ id }) => {
    const detail = await apiDataClient.get<AcademicApiEnvelope<AcademicCourseDetail>>(endpoints.admin.course(id));
    return detail.data.data;
  }));
  return { items, total: response.data.meta.total };
}

export async function getAcademicCourseOptions(): Promise<AcademicCourse[]> {
  const limit = 200;
  const result: AcademicCourse[] = [];
  let total = 0;
  for (let offset = 0; offset === 0 || offset < total; offset += limit) {
    const response = await apiDataClient.get<AcademicApiEnvelope<AcademicCourse[]> & { meta: { total: number } }>(
      endpoints.admin.courses,
      { params: { limit, offset } },
    );
    result.push(...response.data.data);
    total = response.data.meta.total;
  }
  return result;
}

export async function createAcademicCourse(input: AcademicCourseInput): Promise<AcademicCourse> {
  const response = await apiDataClient.post<AcademicApiEnvelope<AcademicCourse>>(endpoints.admin.courses, input);
  return response.data.data;
}

export async function updateAcademicCourse(id: number, input: Partial<AcademicCourseInput> & { version: number }): Promise<AcademicCourse> {
  const response = await apiDataClient.patch<AcademicApiEnvelope<AcademicCourse>>(endpoints.admin.course(id), input);
  return response.data.data;
}

export async function setAcademicCourseActive(id: number, isActive: boolean, version: number): Promise<AcademicCourse> {
  return updateAcademicCourse(id, { isActive, status: isActive ? 'ACTIVE' : 'INACTIVE', version });
}

export async function addAcademicCoursePrerequisite(courseId: number, prerequisiteCourseId: number): Promise<void> {
  await apiDataClient.post(endpoints.admin.coursePrerequisites(courseId), { prerequisiteCourseId, isMandatory: true });
}

export async function removeAcademicCoursePrerequisite(id: number): Promise<void> {
  await apiDataClient.delete(endpoints.admin.coursePrerequisite(id));
}

export async function addAcademicCourseCorequisite(courseId: number, corequisiteCourseId: number): Promise<void> {
  await apiDataClient.post(endpoints.admin.courseCorequisites(courseId), { corequisiteCourseId, isMandatory: true });
}

export async function removeAcademicCourseCorequisite(id: number): Promise<void> {
  await apiDataClient.delete(endpoints.admin.courseCorequisite(id));
}

export async function addAcademicCourseEquivalency(
  courseId: number,
  equivalentCourseId: number,
  equivalencyType: 'EXACT' | 'REPLACEMENT',
): Promise<void> {
  await apiDataClient.post(endpoints.admin.courseEquivalencies(courseId), { equivalentCourseId, equivalencyType });
}

export async function removeAcademicCourseEquivalency(id: number): Promise<void> {
  await apiDataClient.delete(endpoints.admin.courseEquivalency(id));
}
