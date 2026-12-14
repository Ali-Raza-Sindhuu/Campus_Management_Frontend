import { get, post, patch, request } from '@/shared/api/httpClient';

export const listWindows=(params,signal)=>get('admin/registration/windows',params,signal);
export const saveWindow=(body,id)=>request(id?`admin/registration/windows/${id}`:'admin/registration/windows',{method:id?'PATCH':'POST',body}).then(r=>r.data);
export const listAdminEnrollments=(params,signal)=>get('admin/registration/enrollments',params,signal);
export const bulkRegister=(body)=>post('admin/registration/enrollments/bulk-register',body).then(r=>r.data);
export const adminDropEnrollment=(id,reason)=>post(`admin/registration/enrollments/${id}/drop`,{reason}).then(r=>r.data);
export const listAddDrop=(params,signal)=>get('admin/registration/add-drop-requests',params,signal);
export const reviewAddDrop=(id,decision,note)=>post(`admin/registration/add-drop-requests/${id}/${decision}`,{note}).then(r=>r.data);
export const adminAttendance=(params,signal)=>get('admin/registration/attendance',params,signal);
export const attendanceSessions=(sectionId,signal)=>get('admin/registration/attendance-sessions',{sectionId},signal);
export const createAttendanceSession=(body)=>post('admin/registration/attendance-sessions',body).then(r=>r.data);
export const attendanceMarks=(id,signal)=>get(`admin/registration/attendance-sessions/${id}/marks`,undefined,signal);
export const saveAttendanceMarks=(id,marks)=>request(`admin/registration/attendance-sessions/${id}/marks`,{method:'PUT',body:{marks}}).then(r=>r.data);
export const transitionAttendance=(id,status)=>post(`admin/registration/attendance-sessions/${id}/${status}`).then(r=>r.data);

export const studentOfferings=(termId,signal)=>get('student/registration/offerings',{termId},signal);
export const studentTerms=(signal)=>get('student/registration/terms',undefined,signal);
export const studentEnrollments=(termId,signal)=>get('student/registration/enrollments',{termId},signal);
export const registerSections=(body)=>post('student/registration/enrollments',body).then(r=>r.data);
export const studentTimetable=(termId,signal)=>get('student/timetable',{termId},signal);
export const studentAttendance=(termId,signal)=>get('student/attendance',{termId},signal);
export const attendanceDetail=(sectionId,signal)=>get(`student/attendance/${sectionId}`,undefined,signal);
export const studentAddDropRequests=(signal)=>get('student/add-drop-requests',undefined,signal);
export const submitLeave=(body)=>post('student/attendance/leave-requests',body).then(r=>r.data);
export const submitAddDrop=(body)=>post('student/add-drop-requests',body).then(r=>r.data);
