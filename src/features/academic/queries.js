import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

export const academicKeys = {
  faculties: ['public', 'faculties'],
  faculty: (code) => ['public', 'faculties', code],
  departments: (params) => ['public', 'departments', params],
  department: (code) => ['public', 'department', code],
  degreeLevels: ['public', 'degree-levels'],
  programs: (params) => ['public', 'programs', params],
  program: (code) => ['public', 'program', code],
  calendar: (params) => ['public', 'calendar', params],
};

export const useFaculties = () => useQuery({ queryKey: academicKeys.faculties, queryFn: ({ signal }) => api.fetchFaculties(signal) });
export const useFaculty = (code) => useQuery({ queryKey: academicKeys.faculty(code), queryFn: ({ signal }) => api.fetchFaculty(code, signal) });
export const useDepartments = (params = {}) => useQuery({ queryKey: academicKeys.departments(params), queryFn: ({ signal }) => api.fetchDepartments(params, signal), placeholderData: keepPreviousData });
export const useDepartment = (code) => useQuery({ queryKey: academicKeys.department(code), queryFn: ({ signal }) => api.fetchDepartment(code, signal) });
export const useDegreeLevels = () => useQuery({ queryKey: academicKeys.degreeLevels, queryFn: ({ signal }) => api.fetchDegreeLevels(signal), staleTime: 60 * 60_000 });
export const usePrograms = (params = {}) => useQuery({ queryKey: academicKeys.programs(params), queryFn: ({ signal }) => api.fetchPrograms(params, signal), placeholderData: keepPreviousData });
export const useProgram = (code) => useQuery({ queryKey: academicKeys.program(code), queryFn: ({ signal }) => api.fetchProgram(code, signal) });
export const useCalendar = (params = {}) => useQuery({ queryKey: academicKeys.calendar(params), queryFn: ({ signal }) => api.fetchCalendar(params, signal), placeholderData: keepPreviousData });
export const useAcademicOverview = () => useQuery({ queryKey: ['admin', 'academic', 'overview'], queryFn: ({ signal }) => api.fetchAcademicOverview(signal), staleTime: 60_000 });

/* ── Admin — A-201 Faculties ─────────────────────────────────────────── */
export const adminKeys = {
  faculties: (params) => ['admin', 'faculties', params],
  faculty: (id) => ['admin', 'faculty', id],
  departments: (params) => ['admin', 'departments', params],
  department: (idOrCode) => ['admin', 'department', idOrCode],
  departmentActivity: (id) => ['admin', 'department', id, 'activity'],
  programs: (params) => ['admin', 'programs', params],
  program: (id) => ['admin', 'program', id],
  programActivity: (id) => ['admin', 'program', id, 'activity'],
  lookupFaculties: ['admin', 'lookups', 'faculties'],
  lookupDepartments: ['admin', 'lookups', 'departments'],
  lookupDegreeLevels: ['admin', 'lookups', 'degree-levels'],
  lookupRooms: (search) => ['admin', 'lookups', 'rooms', search],
  courses: (params) => ['admin', 'courses', params],
  course: (id) => ['admin', 'course', id],
  lookupCourses: (search) => ['admin', 'lookups', 'courses', search],
  curricula: (params) => ['admin', 'curricula', params],
  curriculum: (id) => ['admin', 'curriculum', id],
  lookupPrograms: ['admin','lookups','curriculum-programs'],
  gradingSchemes: ['admin','academic','grading-schemes'],
  policies: ['admin','academic','policies'],
  years: ['admin','academic','years'],
  terms: (params) => ['admin','academic','terms',params],
  calendarEvents: (params) => ['admin','academic','calendar-events',params],
  batches: (params) => ['admin','academic','batches',params],
  batch: (id) => ['admin','academic','batch',id],
  lookupCurricula: (programId) => ['admin','lookups','curricula',programId],
  lookupTerms: ['admin','lookups','terms'],
  offerings: (params) => ['admin','academic','course-offerings',params],
  classSections: (params) => ['admin','academic','class-sections',params],
  timetable: (params) => ['admin','academic','timetable',params],
  timetableValidation: (termId) => ['admin','academic','timetable-validation',termId],
  workload: (termId) => ['admin','academic','workload',termId],
};

export const useAdminCourses = (params) => useQuery({ queryKey: adminKeys.courses(params), queryFn: ({ signal }) => api.listAdminCourses(params, signal), placeholderData: keepPreviousData });
export const useAdminCourse = (id) => useQuery({ queryKey: adminKeys.course(id), queryFn: ({ signal }) => api.getAdminCourse(id, signal), enabled: !!id });
export const useCourseLookup = (search, signal) => api.lookupCourses(search, signal);
export const useProgramPloLookup = (search, signal) => api.lookupProgramPlos(search, signal);
export const usePrerequisiteMap = (params, enabled = true) => useQuery({ queryKey: ['admin', 'courses', 'prerequisite-map', params], queryFn: ({ signal }) => api.fetchPrerequisiteMap(params, signal), placeholderData: keepPreviousData, enabled });
export const useAdminDegreeLevels = () => useQuery({ queryKey: ['admin', 'degree-levels'], queryFn: ({ signal }) => api.listAdminDegreeLevels(signal) });
export function useDegreeLevelMutations() {
  const invalidate = useInvalidate(['admin', 'degree-levels'], ['admin', 'lookups', 'degree-levels'], ['admin', 'programs']);
  return {
    create: useMutation({ mutationFn: api.createDegreeLevel, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateDegreeLevel(id, body), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: api.deleteDegreeLevel, onSuccess: invalidate }),
  };
}

export function useCourseMutations() {
  const invalidate = useInvalidate(['admin', 'courses'], ['admin', 'course'], ['admin', 'departments'], ['admin', 'academic', 'overview']);
  return {
    create: useMutation({ mutationFn: api.createCourse, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateCourse(id, body), onSuccess: invalidate }),
    activate: useMutation({ mutationFn: api.activateCourse, onSuccess: invalidate }),
    deactivate: useMutation({ mutationFn: api.deactivateCourse, onSuccess: invalidate }),
    remove: useMutation({ mutationFn: api.deleteCourse, onSuccess: invalidate }),
  };
}
export const useAdminCurricula = (params) => useQuery({ queryKey: adminKeys.curricula(params), queryFn: ({ signal }) => api.listAdminCurricula(params, signal), placeholderData: keepPreviousData });
export const useAdminCurriculum = (id) => useQuery({ queryKey: adminKeys.curriculum(id), queryFn: ({ signal }) => api.getAdminCurriculum(id, signal), enabled: !!id });
export const useCurriculumVersions = (id) => useQuery({ queryKey: ['admin', 'curriculum', id, 'versions'], queryFn: ({ signal }) => api.getCurriculumVersions(id, signal), enabled: !!id });
export const useCurriculumCompare = (id, otherId) => useQuery({ queryKey: ['admin', 'curriculum', id, 'compare', otherId], queryFn: ({ signal }) => api.compareCurricula(id, otherId, signal), enabled: !!id && !!otherId });
export const useCurriculumPrograms = () => useQuery({ queryKey: adminKeys.lookupPrograms, queryFn: ({ signal }) => api.lookupProgramsForCurricula(signal), staleTime: 60_000 });
export function useCurriculumMutations() {
  const invalidate = useInvalidate(['admin','curricula'], ['admin','curriculum'], ['admin','programs'], ['admin','academic','overview']);
  return {
    create: useMutation({ mutationFn: api.createCurriculum, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateCurriculum(id, body), onSuccess: invalidate }),
    savePlan: useMutation({ mutationFn: ({ id, body }) => api.saveCurriculumPlan(id, body), onSuccess: invalidate }),
    clone: useMutation({ mutationFn: ({ id, body }) => api.cloneCurriculum(id, body), onSuccess: invalidate }),
    transition: useMutation({ mutationFn: ({ id, action, note }) => api.transitionCurriculum(id, action, note ? { note } : undefined), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: api.deleteCurriculum, onSuccess: invalidate }),
  };
}
export const useGradingSchemes = () => useQuery({ queryKey: adminKeys.gradingSchemes, queryFn: ({ signal }) => api.listGradingSchemes(signal) });
export const useAcademicPolicies = () => useQuery({ queryKey: adminKeys.policies, queryFn: ({ signal }) => api.listAcademicPolicies(signal) });
export function useAcademicPolicyMutations() {
  const invalidate = useInvalidate(adminKeys.gradingSchemes, adminKeys.policies);
  return {
    createScheme: useMutation({ mutationFn: api.createGradingScheme, onSuccess: invalidate }),
    updateScheme: useMutation({ mutationFn: ({ id, body }) => api.updateGradingScheme(id, body), onSuccess: invalidate }),
    savePolicies: useMutation({ mutationFn: api.saveAcademicPolicies, onSuccess: invalidate }),
  };
}
export const useAcademicYears = () => useQuery({ queryKey: adminKeys.years, queryFn: ({ signal }) => api.listAcademicYears(signal) });
export const useAdminTerm = (id) => useQuery({ queryKey: ['admin', 'academic', 'term', id], queryFn: ({ signal }) => api.getAdminTerm(id, signal), enabled: !!id });
export const useAdminTerms = (params) => useQuery({ queryKey: adminKeys.terms(params), queryFn: ({ signal }) => api.listAdminTerms(params, signal), placeholderData: keepPreviousData });
export function useTermMutations() {
  const invalidate = useInvalidate(adminKeys.years, ['admin','academic','terms'], ['admin','academic','term'], ['admin','academic','calendar-events'], adminKeys.lookupTerms);
  return {
    createYear: useMutation({ mutationFn: api.createAcademicYear, onSuccess: invalidate }),
    updateYear: useMutation({ mutationFn: ({ id, body }) => api.updateAcademicYear(id, body), onSuccess: invalidate }),
    transitionYear: useMutation({ mutationFn: ({ id, action }) => api.transitionAcademicYear(id, action), onSuccess: invalidate }),
    removeYear: useMutation({ mutationFn: api.deleteAcademicYear, onSuccess: invalidate }),
    removeTerm: useMutation({ mutationFn: api.deleteTerm, onSuccess: invalidate }),
    createTerm: useMutation({ mutationFn: api.createTerm, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateTerm(id, body), onSuccess: invalidate }),
    transition: useMutation({ mutationFn: ({ id, action }) => api.transitionTerm(id, action), onSuccess: invalidate }),
  };
}
export const useAdminCalendarEvents = (params) => useQuery({ queryKey: adminKeys.calendarEvents(params), queryFn: ({ signal }) => api.listCalendarEvents(params, signal), placeholderData: keepPreviousData });
export function useCalendarEventMutations() {
  const invalidate = useInvalidate(['admin','academic','calendar-events']);
  return {
    create: useMutation({ mutationFn: api.createCalendarEvent, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateCalendarEvent(id, body), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: api.deleteCalendarEvent, onSuccess: invalidate }),
    publish: useMutation({ mutationFn: api.publishCalendarEvent, onSuccess: invalidate }),
  };
}
export const useAdminBatches = (params) => useQuery({ queryKey: adminKeys.batches(params), queryFn: ({ signal }) => api.listAdminBatches(params, signal), placeholderData: keepPreviousData });
export const useAdminBatch = (id) => useQuery({ queryKey: adminKeys.batch(id), queryFn: ({ signal }) => api.getAdminBatch(id, signal), enabled: !!id });
export const useCurriculumLookup = (programId, intakeYear) => useQuery({ queryKey: [...adminKeys.lookupCurricula(programId), intakeYear ?? null], queryFn: ({ signal }) => api.lookupCurricula(programId, signal, intakeYear), enabled: !!programId });
export const useTermLookup = () => useQuery({ queryKey: adminKeys.lookupTerms, queryFn: ({ signal }) => api.lookupTerms(signal), staleTime: 60_000 });
export function useBatchMutations() {
  const invalidate = useInvalidate(['admin','academic','batches'], ['admin','academic','batch'], ['admin','academic','overview'], ['admin','programs']);
  return {
    create: useMutation({ mutationFn: api.createBatch, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateBatch(id, body), onSuccess: invalidate }),
    addSection: useMutation({ mutationFn: ({ id, body }) => api.createBatchSection(id, body), onSuccess: invalidate }),
    updateSection: useMutation({ mutationFn: ({ id, sectionId, body }) => api.updateBatchSection(id, sectionId, body), onSuccess: invalidate }),
    removeSection: useMutation({ mutationFn: ({ id, sectionId }) => api.deleteBatchSection(id, sectionId), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: api.deleteBatch, onSuccess: invalidate }),
  };
}
export const useAdminOfferings = (params) => useQuery({ queryKey: adminKeys.offerings(params), queryFn: ({ signal }) => api.listAdminOfferings(params, signal), placeholderData: keepPreviousData, enabled: Boolean(params['filter[termId]']) });
export function useOfferingMutations() {
  const invalidate = useInvalidate(['admin','academic','course-offerings'], ['admin','academic','overview']);
  return {
    preview: useMutation({ mutationFn: api.previewOfferings }),
    generate: useMutation({ mutationFn: api.generateOfferings, onSuccess: invalidate }),
    create: useMutation({ mutationFn: api.createOffering, onSuccess: invalidate }),
    transition: useMutation({ mutationFn: ({ id, action }) => api.transitionOffering(id, action), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: api.deleteOffering, onSuccess: invalidate }),
  };
}
export const useAdminClassSections = (params) => useQuery({ queryKey: adminKeys.classSections(params), queryFn: ({ signal }) => api.listClassSections(params, signal), placeholderData: keepPreviousData, enabled: Boolean(params['filter[termId]']) });
export const useTimetable = (params) => useQuery({ queryKey: adminKeys.timetable(params), queryFn: ({ signal }) => api.fetchTimetable(params, signal), enabled: Boolean(params.termId) });
export const useTimetableValidation = (termId) => useQuery({ queryKey: adminKeys.timetableValidation(termId), queryFn: ({ signal }) => api.validateTimetable(termId, signal), enabled: Boolean(termId) });
export const useWorkload = (termId) => useQuery({ queryKey: adminKeys.workload(termId), queryFn: ({ signal }) => api.fetchWorkload(termId, signal), enabled: Boolean(termId) });
export function useSchedulingMutations() {
  const invalidate = useInvalidate(['admin','academic','class-sections'], ['admin','academic','timetable'], ['admin','academic','timetable-validation'], ['admin','academic','workload'], ['admin','academic','course-offerings'], ['admin','academic','teaching-periods']);
  return {
    createPeriod: useMutation({ mutationFn: api.createTeachingPeriod, onSuccess: invalidate }),
    removePeriod: useMutation({ mutationFn: api.deleteTeachingPeriod, onSuccess: invalidate }),
    createSection: useMutation({ mutationFn: api.createClassSection, onSuccess: invalidate }),
    updateSection: useMutation({ mutationFn: ({ id, body }) => api.updateClassSection(id, body), onSuccess: invalidate }),
    cancelSection: useMutation({ mutationFn: api.cancelClassSection, onSuccess: invalidate }),
    deleteSection: useMutation({ mutationFn: api.deleteClassSection, onSuccess: invalidate }),
    createSlot: useMutation({ mutationFn: api.createTimetableSlot, onSuccess: invalidate }),
    removeSlot: useMutation({ mutationFn: api.deleteTimetableSlot, onSuccess: invalidate }),
    publishTimetable: useMutation({ mutationFn: api.publishTimetable, onSuccess: invalidate }),
  };
}

export const useAdminFaculties = (params) => useQuery({ queryKey: adminKeys.faculties(params), queryFn: ({ signal }) => api.listAdminFaculties(params, signal), placeholderData: keepPreviousData });
export const useAdminFaculty = (id) => useQuery({ queryKey: adminKeys.faculty(id), queryFn: ({ signal }) => api.getAdminFaculty(id, signal), enabled: !!id });

function useInvalidate(...keys) {
  const qc = useQueryClient();
  return () => keys.forEach((key) => qc.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] }));
}

export function useFacultyMutations() {
  const invalidate = useInvalidate(['admin', 'faculties'], ['admin', 'faculty'], ['admin', 'academic', 'overview'], ['admin', 'lookups', 'faculties']);
  const create = useMutation({ mutationFn: (body) => api.createFaculty(body), onSuccess: invalidate });
  const update = useMutation({ mutationFn: ({ id, body }) => api.updateFaculty(id, body), onSuccess: invalidate });
  const activate = useMutation({ mutationFn: (id) => api.activateFaculty(id), onSuccess: invalidate });
  const deactivate = useMutation({ mutationFn: (id) => api.deactivateFaculty(id), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id) => api.deleteFaculty(id), onSuccess: invalidate });
  return { create, update, activate, deactivate, remove };
}

/* ── Admin — A-202 Departments ───────────────────────────────────────── */
export const useAdminDepartments = (params) => useQuery({ queryKey: adminKeys.departments(params), queryFn: ({ signal }) => api.listAdminDepartments(params, signal), placeholderData: keepPreviousData });
export const useAdminDepartment = (idOrCode) => useQuery({ queryKey: adminKeys.department(idOrCode), queryFn: ({ signal }) => api.getAdminDepartment(idOrCode, signal), enabled: !!idOrCode });
export const useDepartmentActivity = (id) => useQuery({ queryKey: adminKeys.departmentActivity(id), queryFn: ({ signal }) => api.getDepartmentActivity(id, signal), enabled: !!id });

export function useDepartmentMutations() {
  const invalidate = useInvalidate(['admin', 'departments'], ['admin', 'department'], ['admin', 'faculties'], ['admin', 'academic', 'overview']);
  const create = useMutation({ mutationFn: (body) => api.createDepartment(body), onSuccess: invalidate });
  const update = useMutation({ mutationFn: ({ id, body }) => api.updateDepartment(id, body), onSuccess: invalidate });
  const activate = useMutation({ mutationFn: (id) => api.activateDepartment(id), onSuccess: invalidate });
  const deactivate = useMutation({ mutationFn: (id) => api.deactivateDepartment(id), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id) => api.deleteDepartment(id), onSuccess: invalidate });
  return { create, update, activate, deactivate, remove };
}

/* ── Admin — A-203 Programmes ──────────────────────────────────────── */
export const useAdminPrograms = (params) => useQuery({ queryKey: adminKeys.programs(params), queryFn: ({ signal }) => api.listAdminPrograms(params, signal), placeholderData: keepPreviousData });
export const useAdminProgram = (id) => useQuery({ queryKey: adminKeys.program(id), queryFn: ({ signal }) => api.getAdminProgram(id, signal), enabled: !!id });
export const useProgramActivity = (id) => useQuery({ queryKey: adminKeys.programActivity(id), queryFn: ({ signal }) => api.getProgramActivity(id, signal), enabled: !!id });

export function useProgramMutations() {
  const invalidate = useInvalidate(['admin', 'programs'], ['admin', 'program'], ['admin', 'departments'], ['admin', 'academic', 'overview']);
  const create = useMutation({ mutationFn: (body) => api.createProgram(body), onSuccess: invalidate });
  const update = useMutation({ mutationFn: ({ id, body }) => api.updateProgram(id, body), onSuccess: invalidate });
  const activate = useMutation({ mutationFn: (id) => api.activateProgram(id), onSuccess: invalidate });
  const suspend = useMutation({ mutationFn: (id) => api.suspendProgram(id), onSuccess: invalidate });
  const discontinue = useMutation({ mutationFn: (id) => api.discontinueProgram(id), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id) => api.deleteProgram(id), onSuccess: invalidate });
  return { create, update, activate, suspend, discontinue, remove };
}

/* ── Lookups ─────────────────────────────────────────────────────────── */
export const useLookupFaculties = () => useQuery({ queryKey: adminKeys.lookupFaculties, queryFn: ({ signal }) => api.lookupFaculties(signal), staleTime: 5 * 60_000 });
export const useLookupDepartments = () => useQuery({ queryKey: adminKeys.lookupDepartments, queryFn: ({ signal }) => api.lookupDepartments(signal), staleTime: 5 * 60_000 });
export const useLookupDegreeLevels = () => useQuery({ queryKey: adminKeys.lookupDegreeLevels, queryFn: ({ signal }) => api.lookupDegreeLevels(signal), staleTime: 60 * 60_000 });
export const useLookupRooms = (search) => useQuery({ queryKey: adminKeys.lookupRooms(search), queryFn: ({ signal }) => api.lookupRooms(search, signal), enabled: search?.length >= 1, staleTime: 60_000 });
export const useStructureTree = () => useQuery({ queryKey: ['admin', 'academic', 'structure'], queryFn: ({ signal }) => api.getStructureTree(signal) });
export const useTeachingPeriods = () => useQuery({ queryKey: ['admin', 'academic', 'teaching-periods'], queryFn: ({ signal }) => api.listTeachingPeriods(signal), staleTime: 300_000 });
