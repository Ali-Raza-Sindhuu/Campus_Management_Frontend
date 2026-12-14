import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import * as api from './api';

export const useWindows=(params={})=>useQuery({queryKey:['admin','registration','windows',params],queryFn:({signal})=>api.listWindows(params,signal)});
export const useAdminEnrollments=(params={})=>useQuery({queryKey:['admin','registration','enrollments',params],queryFn:({signal})=>api.listAdminEnrollments(params,signal)});
export const useAddDrop=(params={})=>useQuery({queryKey:['admin','registration','add-drop',params],queryFn:({signal})=>api.listAddDrop(params,signal)});
export const useAdminAttendance=(params={})=>useQuery({queryKey:['admin','registration','attendance',params],queryFn:({signal})=>api.adminAttendance(params,signal),enabled:Boolean(params.termId)});
export const useAttendanceSessions=(sectionId)=>useQuery({queryKey:['admin','registration','sessions',sectionId],queryFn:({signal})=>api.attendanceSessions(sectionId,signal),enabled:Boolean(sectionId)});
export const useAttendanceMarks=(sessionId)=>useQuery({queryKey:['admin','registration','marks',sessionId],queryFn:({signal})=>api.attendanceMarks(sessionId,signal),enabled:Boolean(sessionId)});
export const useStudentOfferings=(termId)=>useQuery({queryKey:['student','registration','offerings',termId],queryFn:({signal})=>api.studentOfferings(termId,signal),enabled:Boolean(termId)});
export const useStudentTerms=()=>useQuery({queryKey:['student','registration','terms'],queryFn:({signal})=>api.studentTerms(signal)});
export const useStudentEnrollments=(termId)=>useQuery({queryKey:['student','registration','enrollments',termId],queryFn:({signal})=>api.studentEnrollments(termId,signal),enabled:Boolean(termId)});
export const useStudentTimetable=(termId)=>useQuery({queryKey:['student','timetable',termId],queryFn:({signal})=>api.studentTimetable(termId,signal),enabled:Boolean(termId)});
export const useStudentAttendance=(termId)=>useQuery({queryKey:['student','attendance',termId],queryFn:({signal})=>api.studentAttendance(termId,signal),enabled:Boolean(termId)});
export const useStudentAttendanceDetail=(sectionId)=>useQuery({queryKey:['student','attendance-detail',sectionId],queryFn:({signal})=>api.attendanceDetail(sectionId,signal),enabled:Boolean(sectionId)});
export const useStudentAddDropRequests=()=>useQuery({queryKey:['student','add-drop-requests'],queryFn:({signal})=>api.studentAddDropRequests(signal)});
const useInvalidate=(prefix)=>{const client=useQueryClient();return()=>client.invalidateQueries({queryKey:prefix});};
export function useRegistrationActions(){const invalidateAdmin=useInvalidate(['admin','registration']);const invalidateStudent=useInvalidate(['student']);return{
  window:useMutation({mutationFn:({id,body})=>api.saveWindow(body,id),onSuccess:invalidateAdmin}),
  bulk:useMutation({mutationFn:api.bulkRegister,onSuccess:invalidateAdmin}),
  dropEnrollment:useMutation({mutationFn:({id,reason})=>api.adminDropEnrollment(id,reason),onSuccess:invalidateAdmin}),
  review:useMutation({mutationFn:({id,decision,note})=>api.reviewAddDrop(id,decision,note),onSuccess:invalidateAdmin}),
  createSession:useMutation({mutationFn:api.createAttendanceSession,onSuccess:invalidateAdmin}),
  marks:useMutation({mutationFn:({id,marks})=>api.saveAttendanceMarks(id,marks),onSuccess:invalidateAdmin}),
  transition:useMutation({mutationFn:({id,status})=>api.transitionAttendance(id,status),onSuccess:invalidateAdmin}),
  register:useMutation({mutationFn:api.registerSections,onSuccess:invalidateStudent}),
  leave:useMutation({mutationFn:api.submitLeave,onSuccess:invalidateStudent}),
  addDrop:useMutation({mutationFn:api.submitAddDrop,onSuccess:invalidateStudent}),
};}
