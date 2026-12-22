import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

/** Registration queries — docs/13 §6.0. Admin keys start with ['admin','registration'], student keys with ['student']. */
const admin = (...parts) => ['admin', 'registration', ...parts];

export const useWindows = (params = {}) => useQuery({ queryKey: admin('windows', params), queryFn: ({ signal }) => api.listWindows(params, signal) });
export const useRegistrationSummary = (termId) => useQuery({ queryKey: admin('summary', termId), queryFn: ({ signal }) => api.registrationSummary(termId, signal), enabled: Boolean(termId) });
export const useTermSections = (params) => useQuery({ queryKey: admin('sections', params), queryFn: ({ signal }) => api.termSections(params, signal), enabled: Boolean(params.termId) });
export const useEnrollments = (params) => useQuery({ queryKey: admin('enrollments', params), queryFn: ({ signal }) => api.listEnrollments(params, signal), placeholderData: keepPreviousData, enabled: Boolean(params.termId) });
export const useChangeRequests = (params = {}) => useQuery({ queryKey: admin('requests', params), queryFn: ({ signal }) => api.listRequests(params, signal) });
export const useAttendanceBySection = (termId) => useQuery({ queryKey: admin('attendance', termId), queryFn: ({ signal }) => api.attendanceBySection(termId, signal), enabled: Boolean(termId) });
export const useSectionAttendance = (sectionId) => useQuery({ queryKey: admin('attendance-section', sectionId), queryFn: ({ signal }) => api.sectionAttendance(sectionId, signal), enabled: Boolean(sectionId) });
export const useEligibility = (params) => useQuery({ queryKey: admin('eligibility', params), queryFn: ({ signal }) => api.eligibility(params, signal), enabled: Boolean(params.termId) });

/** Any admin registration write; refreshes registration and the students it touches. */
export function useRegistrationMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => { client.invalidateQueries({ queryKey: ['admin', 'registration'] }); client.invalidateQueries({ queryKey: ['admin', 'students'] }); } });
}

export const useStudentTerms = () => useQuery({ queryKey: ['student', 'registration', 'terms'], queryFn: ({ signal }) => api.studentTerms(signal) });
export const useStudentOffer = (termId) => useQuery({ queryKey: ['student', 'registration', 'offer', termId], queryFn: ({ signal }) => api.studentOffer(termId, signal), enabled: Boolean(termId) });
export const useStudentEnrollments = (termId) => useQuery({ queryKey: ['student', 'registration', 'enrollments', termId], queryFn: ({ signal }) => api.studentEnrollments(termId, signal), enabled: Boolean(termId) });
export const useStudentTimetable = (termId) => useQuery({ queryKey: ['student', 'timetable', termId], queryFn: ({ signal }) => api.studentTimetable(termId, signal), enabled: Boolean(termId) });
export const useStudentAttendance = (termId) => useQuery({ queryKey: ['student', 'attendance', termId], queryFn: ({ signal }) => api.studentAttendance(termId, signal), enabled: Boolean(termId) });
export const useStudentAttendanceDetail = (sectionId) => useQuery({ queryKey: ['student', 'attendance-detail', sectionId], queryFn: ({ signal }) => api.attendanceDetail(sectionId, signal), enabled: Boolean(sectionId) });
export const useStudentRequests = () => useQuery({ queryKey: ['student', 'add-drop-requests'], queryFn: ({ signal }) => api.studentRequests(signal) });

export function useStudentRegistrationMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ['student'] }) });
}
