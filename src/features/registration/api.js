import { get, getPage, request } from '@/shared/api/httpClient';

/** Registration v3.3 — backend docs/03, rules docs/13 §6.0. Writes return the envelope's `data`. */
const send = (path, method, body) => request(path, { method, body }).then((response) => response.data);
const post = (path, body) => send(path, 'POST', body);

// Windows (A-241)
export const listWindows = (params, signal) => get('admin/registration/windows', params, signal);
export const saveWindow = ({ id, body }) => send(id ? `admin/registration/windows/${id}` : 'admin/registration/windows', id ? 'PATCH' : 'POST', body);

// Enrolments (A-242)
export const registrationSummary = (termId, signal) => get('admin/registration/summary', { termId }, signal);
export const termSections = (params, signal) => get('admin/registration/sections', params, signal);
export const listEnrollments = (params, signal) => getPage('admin/registration/enrollments', params, signal);
export const checkRegistration = (body) => post('admin/registration/check', body);
export const registerStudent = (body) => post('admin/registration/enrollments', body);
export const bulkPreview = (body) => post('admin/registration/enrollments/bulk-preview', body);
export const bulkRegister = (body) => post('admin/registration/enrollments/bulk-register', body);
export const closeEnrollment = ({ id, action, reason }) => post(`admin/registration/enrollments/${id}/${action}`, { reason });

// Change requests (A-243)
export const listRequests = (params, signal) => get('admin/registration/add-drop-requests', params, signal);
export const reviewRequest = ({ id, decision, note }) => post(`admin/registration/add-drop-requests/${id}/${decision}`, { note });

// Attendance and eligibility (A-244)
export const attendanceBySection = (termId, signal) => get('admin/registration/attendance', { termId }, signal);
export const sectionAttendance = (sectionId, signal) => get(`admin/registration/attendance/sections/${sectionId}`, undefined, signal);
export const eligibility = (params, signal) => get('admin/registration/eligibility', params, signal);
export const condone = ({ enrollmentId, note }) => post(`admin/registration/eligibility/${enrollmentId}/condone`, { note });

// Student portal (S-03, S-04, S-05)
export const studentTerms = (signal) => get('student/registration/terms', undefined, signal);
export const studentOffer = (termId, signal) => get('student/registration/offerings', { termId }, signal);
export const studentCheck = (body) => post('student/registration/check', body);
export const studentRegister = (body) => post('student/registration/enrollments', body);
export const studentDropOwn = (id) => send(`student/registration/enrollments/${id}`, 'DELETE');
export const studentEnrollments = (termId, signal) => get('student/registration/enrollments', termId ? { termId } : undefined, signal);
export const studentTimetable = (termId, signal) => get('student/timetable', { termId }, signal);
export const studentAttendance = (termId, signal) => get('student/attendance', { termId }, signal);
export const attendanceDetail = (sectionId, signal) => get(`student/attendance/${sectionId}`, undefined, signal);
export const studentRequests = (signal) => get('student/add-drop-requests', undefined, signal);
export const submitRequest = (body) => post('student/add-drop-requests', body);
export const submitLeave = (body) => post('student/attendance/leave-requests', body);
