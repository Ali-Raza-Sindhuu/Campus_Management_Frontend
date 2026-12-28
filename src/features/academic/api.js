import { get, getPage, post, patch, del, request } from '@/shared/api/httpClient';

export const fetchFaculties = (signal) => get('public/faculties', undefined, signal);
export const fetchFaculty = (code, signal) => get(`public/faculties/${encodeURIComponent(code)}`, undefined, signal);
export const fetchDepartments = (params, signal) => get('public/departments', params, signal);
export const fetchDepartment = (code, signal) => get(`public/departments/${encodeURIComponent(code)}`, undefined, signal);
export const fetchDegreeLevels = (signal) => get('public/degree-levels', undefined, signal);
/** params: { faculty, department, level, mode, search, admissionOpen, featured } */
export const fetchPrograms = (params, signal) => get('public/programs', params, signal);
export const fetchProgram = (code, signal) => get(`public/programs/${encodeURIComponent(code)}`, undefined, signal);
export const fetchCalendar = (params, signal) => get('public/calendar', params, signal);

/** Admin — A-200 Academics overview (GET /admin/academic/overview). */
export const fetchAcademicOverview = (signal) => get('admin/academic/overview', undefined, signal);

/* ── Admin — A-201 Faculties ─────────────────────────────────────────── */
export const listAdminFaculties = (params, signal) => getPage('admin/academic/faculties', params, signal);
export const getAdminFaculty = (id, signal) => get(`admin/academic/faculties/${id}`, undefined, signal);
export const createFaculty = (body) => post('admin/academic/faculties', body);
export const updateFaculty = (id, body) => patch(`admin/academic/faculties/${id}`, body);
export const uploadFacultyHeroImage = async (file, facultyId) => {
  const formData = new FormData();
  formData.append('heroImage', file);
  const path = facultyId
    ? `admin/academic/faculties/${facultyId}/hero-image`
    : 'admin/academic/faculties/hero-image';
  return (await request(path, { method: 'POST', body: formData })).data;
};
export const activateFaculty = (id) => post(`admin/academic/faculties/${id}/activate`);
export const deactivateFaculty = (id) => post(`admin/academic/faculties/${id}/deactivate`);
export const deleteFaculty = (id) => del(`admin/academic/faculties/${id}`);

/* ── Admin — A-202 Departments ───────────────────────────────────────── */
export const listAdminDepartments = (params, signal) => getPage('admin/academic/departments', params, signal);
export const getAdminDepartment = (idOrCode, signal) => get(`admin/academic/departments/${encodeURIComponent(idOrCode)}`, undefined, signal);
export const createDepartment = (body) => post('admin/academic/departments', body);
export const updateDepartment = (id, body) => patch(`admin/academic/departments/${id}`, body);
export const activateDepartment = (id) => post(`admin/academic/departments/${id}/activate`);
export const deactivateDepartment = (id) => post(`admin/academic/departments/${id}/deactivate`);
export const deleteDepartment = (id) => del(`admin/academic/departments/${id}`);
export const getDepartmentActivity = (id, signal) => get(`admin/academic/departments/${id}/activity`, undefined, signal);

/* ── Admin — A-203 Programmes ───────────────────────────────────────── */
export const listAdminPrograms = (params, signal) => getPage('admin/academic/programs', params, signal);
export const getAdminProgram = (id, signal) => get(`admin/academic/programs/${id}`, undefined, signal);
export const createProgram = (body) => post('admin/academic/programs', body);
export const updateProgram = (id, body) => patch(`admin/academic/programs/${id}`, body);
export const activateProgram = (id) => post(`admin/academic/programs/${id}/activate`);
export const suspendProgram = (id) => post(`admin/academic/programs/${id}/suspend`);
export const discontinueProgram = (id) => post(`admin/academic/programs/${id}/discontinue`);
export const deleteProgram = (id) => del(`admin/academic/programs/${id}`);

/* ── Admin — A-206 Course catalogue ─────────────────────────────────── */
export const listAdminCourses = (params, signal) => getPage('admin/academic/courses', params, signal);
export const getAdminCourse = (id, signal) => get(`admin/academic/courses/${id}`, undefined, signal);
export const createCourse = (body) => post('admin/academic/courses', body);
export const updateCourse = (id, body) => patch(`admin/academic/courses/${id}`, body);
export const activateCourse = (id) => post(`admin/academic/courses/${id}/activate`);
export const deactivateCourse = (id) => post(`admin/academic/courses/${id}/deactivate`);
export const deleteCourse = (id) => del(`admin/academic/courses/${id}`);
export const lookupCourses = (search, signal) => get('admin/lookups/courses', { search }, signal);
export const fetchPrerequisiteMap = (params, signal) => get('admin/academic/courses/prerequisite-map', params, signal);

/* ── Admin — A-210 Degree levels ───────────────────────────────────── */
export const listAdminDegreeLevels = (signal) => get('admin/academic/degree-levels', undefined, signal);
export const createDegreeLevel = async (body) => (await post('admin/academic/degree-levels', body)).data;
export const updateDegreeLevel = async (id, body) => (await patch(`admin/academic/degree-levels/${id}`, body)).data;
export const deleteDegreeLevel = (id) => del(`admin/academic/degree-levels/${id}`);
export const lookupProgramPlos = (search, signal) => get('admin/lookups/program-plos', { search }, signal);

/* ── Admin — A-207/A-208 Curricula ─────────────────────────────────── */
export const listAdminCurricula = (params, signal) => getPage('admin/academic/curricula', params, signal);
export const getAdminCurriculum = (id, signal) => get(`admin/academic/curricula/${id}`, undefined, signal);
export const createCurriculum = (body) => post('admin/academic/curricula', body);
export const updateCurriculum = (id, body) => patch(`admin/academic/curricula/${id}`, body);
export const saveCurriculumPlan = (id, body) => request(`admin/academic/curricula/${id}/courses`, { method: 'PUT', body });
export const cloneCurriculum = (id, body) => post(`admin/academic/curricula/${id}/clone`, body);
export const transitionCurriculum = (id, action, body) => post(`admin/academic/curricula/${id}/${action}`, body);
export const getCurriculumVersions = (id, signal) => get(`admin/academic/curricula/${id}/versions`, undefined, signal);
export const compareCurricula = (id, otherId, signal) => get(`admin/academic/curricula/${id}/compare/${otherId}`, undefined, signal);
export const deleteCurriculum = (id) => del(`admin/academic/curricula/${id}`);
export const lookupProgramsForCurricula = (signal) => get('admin/lookups/programs', undefined, signal);

/* ── Admin — A-209 grading & policies ───────────────────────────────── */
export const listGradingSchemes = (signal) => get('admin/academic/grading-schemes', undefined, signal);
export const createGradingScheme = (body) => post('admin/academic/grading-schemes', body);
export const updateGradingScheme = (id, body) => patch(`admin/academic/grading-schemes/${id}`, body);
export const listAcademicPolicies = (signal) => get('admin/academic/policies', undefined, signal);
export const saveAcademicPolicies = (body) => request('admin/academic/policies', { method: 'PUT', body });

/* ── Admin — A-221/A-222 terms and calendar ─────────────────────────── */
export const listAcademicYears = (signal) => get('admin/academic/years', undefined, signal);
export const createAcademicYear = (body) => post('admin/academic/years', body);
export const updateAcademicYear = (id, body) => patch(`admin/academic/years/${id}`, body);
export const transitionAcademicYear = (id, action) => post(`admin/academic/years/${id}/${action}`);
export const deleteAcademicYear = (id) => del(`admin/academic/years/${id}`);
export const getAdminTerm = (id, signal) => get(`admin/academic/terms/${id}`, undefined, signal);
export const deleteTerm = (id) => del(`admin/academic/terms/${id}`);
export const listAdminTerms = (params, signal) => getPage('admin/academic/terms', params, signal);
export const createTerm = (body) => post('admin/academic/terms', body);
export const updateTerm = (id, body) => patch(`admin/academic/terms/${id}`, body);
export const transitionTerm = (id, action) => post(`admin/academic/terms/${id}/${action}`);
export const listCalendarEvents = (params, signal) => getPage('admin/academic/calendar-events', params, signal);
export const createCalendarEvent = (body) => post('admin/academic/calendar-events', body);
export const updateCalendarEvent = (id, body) => patch(`admin/academic/calendar-events/${id}`, body);
export const deleteCalendarEvent = (id) => del(`admin/academic/calendar-events/${id}`);
export const publishCalendarEvent = (id) => post(`admin/academic/calendar-events/${id}/publish`);

/* ── Admin — A-223 batches ──────────────────────────────────────────── */
export const listAdminBatches = (params, signal) => getPage('admin/academic/batches', params, signal);
export const getAdminBatch = (id, signal) => get(`admin/academic/batches/${id}`, undefined, signal);
export const createBatch = (body) => post('admin/academic/batches', body);
export const updateBatch = (id, body) => patch(`admin/academic/batches/${id}`, body);
export const createBatchSection = (id, body) => post(`admin/academic/batches/${id}/sections`, body);
export const updateBatchSection = (id, sectionId, body) => patch(`admin/academic/batches/${id}/sections/${sectionId}`, body);
export const deleteBatchSection = (id, sectionId) => del(`admin/academic/batches/${id}/sections/${sectionId}`);
export const deleteBatch = (id) => del(`admin/academic/batches/${id}`);
export const lookupCurricula = (programId, signal, intakeYear) => get('admin/lookups/curricula', { programId, intakeYear }, signal);
export const lookupTerms = (signal) => get('admin/lookups/terms', undefined, signal);

/* ── Admin — A-224 course offerings ────────────────────────────────── */
export const listAdminOfferings = (params, signal) => getPage('admin/academic/course-offerings', { ...params, termId: params['filter[termId]'] }, signal);
export const previewOfferings = (body) => post('admin/academic/course-offerings/generate/preview', body);
export const generateOfferings = (body) => post('admin/academic/course-offerings/generate', body);
export const createOffering = (body) => post('admin/academic/course-offerings', body);
export const transitionOffering = (id, action) => post(`admin/academic/course-offerings/${id}/${action}`);
export const deleteOffering = (id) => del(`admin/academic/course-offerings/${id}`);
export const cancelClassSection = (id) => post(`admin/academic/class-sections/${id}/cancel`);
export const deleteClassSection = (id) => del(`admin/academic/class-sections/${id}`);
export const listTeachingPeriods = (signal) => get('admin/academic/teaching-periods', undefined, signal);
export const createTeachingPeriod = (body) => post('admin/academic/teaching-periods', body);
export const deleteTeachingPeriod = (id) => del(`admin/academic/teaching-periods/${id}`);

/* ── Admin — A-225/A-226/A-227 scheduling ──────────────────────────── */
export const listClassSections = (params, signal) => getPage('admin/academic/class-sections', params, signal);
export const createClassSection = (body) => post('admin/academic/class-sections', body);
export const updateClassSection = (id, body) => patch(`admin/academic/class-sections/${id}`, body);
export const fetchTimetable = (params, signal) => get('admin/academic/timetable', params, signal);
export const createTimetableSlot = (body) => post('admin/academic/timetable-slots', body);
export const deleteTimetableSlot = (id) => del(`admin/academic/timetable-slots/${id}`);
export const validateTimetable = (termId, signal) => get('admin/academic/timetable/validate', { termId }, signal);
export const fetchWorkload = (termId, signal) => get('admin/academic/workload', { termId }, signal);
export const publishTimetable = (termId) => post('admin/academic/timetable/publish', { termId });
export const getProgramActivity = (id, signal) => get(`admin/academic/programs/${id}/activity`, undefined, signal);

/* ── Lookups ─────────────────────────────────────────────────────────── */
export const lookupFaculties = (signal) => get('admin/lookups/faculties', undefined, signal);
export const lookupDepartments = (signal) => get('admin/lookups/departments', undefined, signal);
export const lookupDegreeLevels = (signal) => get('admin/lookups/degree-levels', undefined, signal);
export const lookupRooms = (search, signal) => get('admin/lookups/rooms', { search }, signal);
export const getStructureTree = (signal) => get('admin/academic/structure', undefined, signal);
