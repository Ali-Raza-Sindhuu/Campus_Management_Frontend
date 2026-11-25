/** Types for the academic structure API (field names mirror the backend models). */
export type AwardLevel =
  | 'SHORT_COURSE'
  | 'CERTIFICATE'
  | 'DIPLOMA'
  | 'ASSOCIATE_DEGREE'
  | 'BACHELOR'
  | 'POST_GRADUATE_DIPLOMA'
  | 'MASTER'
  | 'MPHIL'
  | 'DOCTORATE';
export type ProgrammeStatus = 'PLANNED' | 'ACTIVE' | 'SUSPENDED' | 'PHASED_OUT' | 'CLOSED';
export type Season = 'FALL' | 'SPRING' | 'SUMMER' | 'WINTER';
export type StructureRuleStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type EnforcementMode = 'ADVISORY' | 'STRICT';
export interface AcademicApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  warnings?: string[];
  errors?: unknown[];
}
export interface AcademicUnit {
  id: number;
  code: string;
  name: string;
  shortName: string | null;
  unitType: 'FACULTY' | 'SCHOOL' | 'INSTITUTE' | 'COLLEGE' | 'CENTER' | 'OTHER';
  parentId: number | null;
  description: string | null;
  headName: string | null;
  establishedOn: string | null;
  isActive: boolean;
  createdAt?: string | Date;
  children?: AcademicUnit[];
  departments?: AcademicDepartment[];
}
export interface AcademicDepartment {
  id: number;
  name: string;
  code: string;
  shortName: string | null;
  description: string | null;
  academicUnitId: number | null;
  headName: string | null;
  establishedOn: string | null;
  headEmployeeId: number | null;
  isActive: boolean;
  createdAt?: string | Date;
  academicUnit?: Pick<AcademicUnit, 'id' | 'code' | 'name'> | null;
}
export interface DegreeType {
  id: number;
  code: string;
  name: string;
  description: string | null;
  level: string | null;
  awardLevel: AwardLevel | null;
  isDegreeGranting: boolean;
  isActive: boolean;
}
export interface Degree {
  id: number;
  name: string;
  abbreviation: string;
  description: string | null;
  typicalDuration: string | null;
  degreeTypeId: number | null;
  isActive: boolean;
  degreeType?: DegreeType;
}
export interface Programme {
  id: number;
  departmentId: number;
  degreeId: number;
  name: string;
  code: string;
  shortName: string | null;
  hecCode: string | null;
  academicLevel: string | null;
  studyMode: 'Regular' | 'Morning' | 'Evening' | 'Weekend' | 'Distance Learning' | 'Online' | null;
  minimumPercentage: number | null;
  allowedShifts: Array<'Morning' | 'Evening' | 'Weekend'> | null;
  description: string | null;
  duration: string | null;
  totalSemesters: number | null;
  minimumSemesters: number | null;
  maximumSemesters: number | null;
  creditHours: number | null;
  durationValue: number | null;
  durationUnit: 'YEARS' | 'SEMESTERS' | 'MONTHS' | 'WEEKS' | 'HOURS' | null;
  totalContactHours: number | null;
  approvedIntakeCapacity: number | null;
  isCreditBearing: boolean;
  entryRequirement: string | null;
  accreditationBody: string | null;
  programmeStatus: ProgrammeStatus;
  deliveryMode: 'ON_CAMPUS' | 'ONLINE' | 'HYBRID';
  intakeTerms: Array<'FALL' | 'SPRING' | 'SUMMER'> | null;
  isActive: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  department?: AcademicDepartment;
  degree?: Degree;
}
export interface ProgrammeStructureRule {
  id: number;
  degreeTypeId: number;
  code: string;
  name: string;
  description: string | null;
  effectiveFrom: string;
  effectiveUntil: string | null;
  status: StructureRuleStatus;
  enforcementMode: EnforcementMode;
  entryQualification: string | null;
  assessmentSystem: 'SEMESTER' | 'ANNUAL' | 'MODULAR';
  isCreditBearing: boolean;
  minimumRegularSemesters: number | null;
  maximumRegularSemesters: number | null;
  minimumCreditHours: number | null;
  maximumCreditHours: number | null;
  minimumGeneralEducationCreditHours: number | null;
  generalEducationCompletionSemester: number | null;
  minimumMajorCreditHours: number | null;
  maximumMajorCreditHours: number | null;
  minimumInterdisciplinaryCreditHours: number | null;
  minimumCourseworkCreditHours: number | null;
  maximumCourseworkCreditHours: number | null;
  minimumThesisCreditHours: number | null;
  maximumThesisCreditHours: number | null;
  minimumCapstoneCreditHours: number | null;
  minimumInternshipCreditHours: number | null;
  minimumRegularSemesterLoad: number | null;
  maximumRegularSemesterLoad: number | null;
  regularLoadExceptionSemester: number | null;
  maximumSummerLoad: number | null;
  summerRegularCoursesAllowed: boolean;
  minimumGraduationCgpa: number | null;
  sourceNote: string | null;
  degreeType?: DegreeType;
}
export interface AcademicYear {
  id: number;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  isActive: boolean;
}
export interface AcademicSemester {
  id: number;
  academicYearId: number;
  code: string;
  name: string;
  sequenceNumber: number;
  termType: 'REGULAR' | 'SUMMER';
  season: Season;
  startDate: string;
  endDate: string;
  registrationStart: string | null;
  registrationEnd: string | null;
  teachingStart: string | null;
  teachingEnd: string | null;
  examinationStart: string | null;
  examinationEnd: string | null;
  status: string;
}
export interface AcademicCourse {
  id: number;
  version: number;
  categoryId: number | null;
  departmentId: number | null;
  code: string;
  name: string;
  description: string | null;
  creditHours: number;
  theoryCreditHours: number;
  practicalCreditHours: number;
  contactHoursPerWeek: number | null;
  courseType: string;
  courseNumberLevel: number | null;
  gradingMode: string;
  isCreditBearing: boolean;
  isSummerEligible: boolean;
  status: string;
  isActive?: boolean;
}
export interface CurriculumVersion {
  id: number;
  curriculumId: number;
  versionNumber: number;
  name: string;
  status: string;
  effectiveFrom: string;
  effectiveUntil: string | null;
}
export interface ProgrammeCohort {
  id: number;
  programId: number;
  curriculumVersionId: number | null;
  code: string;
  name: string;
  admissionSessionId: number | null;
  entrySemesterId: number | null;
  entrySemesterNumber: number;
  expectedCompletionSemesterId: number | null;
  startDate: string | null;
  endDate: string | null;
  intakeCapacity: number | null;
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  program?: Pick<Programme, 'id' | 'code' | 'name'>;
}
export interface ProgrammePathway {
  id: number;
  fromProgramId: number | null;
  fromQualification: string | null;
  toProgramId: number | null;
  pathwayType: 'ARTICULATION' | 'EXIT_AWARD' | 'LATERAL_ENTRY';
  entrySemesterNumber: number | null;
  exitAfterSemesterNumber: number | null;
  minimumCgpa: number | null;
  minimumCreditHoursCompleted: number | null;
  maximumTransferCreditHours: number | null;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  isActive: boolean;
  notes: string | null;
}
export interface CourseOffering {
  id: number;
  courseId: number;
  semesterId: number;
  offeringPurpose: string;
  status: 'PLANNED' | 'OPEN' | 'CLOSED' | 'CANCELLED';
  maximumSections: number;
  summerExceptionReason: string | null;
  course?: { id: number; code: string; name: string; creditHours?: number };
  semester?: {
    id: number;
    code: string;
    name: string;
    termType?: string;
    season?: string;
    status?: string;
  };
  sections?: Array<{ id: number; sectionCode: string; capacity: number; status: string }>;
}
export interface ProgrammeRequirement {
  id: number;
  programId: number;
  curriculumVersionId: number | null;
  code: string;
  name: string;
  description: string | null;
  category: string;
  requirementType: string;
  requiredValue: number | null;
  unit: string | null;
  isMandatory: boolean;
  displayOrder: number;
  configuration: Record<string, unknown>;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  isActive: boolean;
  status: string;
}
export interface AcademicOverview {
  counts: Record<string, number>;
  academicUnits: Array<Record<string, unknown>>;
  unassignedDepartments: Array<Record<string, unknown>>;
  degreeTypes: Array<{
    id: number;
    code: string;
    name: string;
    awardLevel: AwardLevel | null;
    isDegreeGranting: boolean;
    publishedRuleCodes: string[];
  }>;
  attention: Array<{ code: string; message: string; count: number; ids: number[] }>;
  terms: Array<{
    id: number;
    code: string;
    name: string;
    status: string;
    semesters: Array<{
      id: number;
      code: string;
      name: string;
      season: Season;
      termType: string;
      status: string;
    }>;
  }>;
}
