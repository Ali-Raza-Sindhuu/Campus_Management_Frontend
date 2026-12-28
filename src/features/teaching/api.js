import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL, del, get, post, request } from '@/shared/api/httpClient';

/** Teacher portal data — docs/03 §5.2, docs/14 T-01…T-15. Every key starts with ['teacher']. */
const put = (path, body) => request(path, { method: 'PUT', body });
const useTeacher = (key, path, params, options) => useQuery({ queryKey: ['teacher', ...key, params ?? null], queryFn: ({ signal }) => get(`teacher/${path}`, params, signal), ...options });

export const teacherPhotoUrl = (id, version) => (version ? new URL(`${API_BASE_URL}/teacher/students/${id}/photo?v=${version}`, window.location.origin).href : null);

export const useTeacherDashboard = () => useTeacher(['dashboard'], 'dashboard');
export const useTeacherTerms = () => useTeacher(['terms'], 'terms', undefined, { staleTime: 300_000 });
export const useMySections = (termId) => useTeacher(['sections'], 'my-sections', termId ? { termId } : undefined);
export const useMySection = (id) => useTeacher(['section', id], `my-sections/${id}`);
export const useMySectionResults = (id) => useTeacher(['section', id, 'results'], `my-sections/${id}/results`);
export const useSectionClasses = (id) => useTeacher(['section', id, 'classes'], `my-sections/${id}/attendance`);
export const useSectionPosts = (id) => useTeacher(['section', id, 'posts'], `my-sections/${id}/posts`);
export const useTeacherTimetable = (termId) => useTeacher(['timetable'], 'timetable', termId ? { termId } : undefined);
export const useUnmarked = (sectionId) => useTeacher(['unmarked'], 'attendance/unmarked', sectionId ? { sectionId } : undefined);
export const useClassSheet = (id) => useTeacher(['class', id], `attendance/${id}`, undefined, { refetchOnWindowFocus: false });
export const useStudentLeave = () => useTeacher(['student-leave'], 'student-leave');
export const useAdvisees = () => useTeacher(['advisees'], 'advisees');
export const useAdvisee = (id) => useTeacher(['advisees', id], `advisees/${id}`);
export const useAdvisingRequests = () => useTeacher(['advising-requests'], 'advising-requests');
export const useSupervisions = () => useTeacher(['supervisions'], 'supervisions');
export const useFreeRooms = (params) => useTeacher(['rooms'], 'rooms/free', params, { enabled: Boolean(params), retry: false });
export const useMyBookings = () => useTeacher(['bookings'], 'room-bookings');
export const useMyAppraisal = () => useTeacher(['appraisal'], 'appraisal');
export const saveSelfAssessment = (body) => put('teacher/appraisal', body);
export const usePayslips = () => useTeacher(['payslips'], 'payslips');
export const usePayslip = (id) => useTeacher(['payslips', id], `payslips/${id}`);
export const useMyAttendance = (month) => useTeacher(['my-attendance'], 'my-attendance', { month });
export const useTeacherProfile = () => useTeacher(['profile'], 'profile');
export const useLeaveBalances = () => useTeacher(['leave-balances'], 'leave-balances');
export const useMyLeave = () => useTeacher(['leave-requests'], 'leave-requests');

/** Writes refresh everything the teacher sees: a submitted class changes the dashboard, the section and the lists. */
export function useTeacherMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ['teacher'] }) });
}
export const openClass = ({ sectionId, ...body }) => post(`teacher/my-sections/${sectionId}/attendance`, body);
export const saveClass = ({ id, ...body }) => put(`teacher/attendance/${id}`, body);
export const reopenClass = (id) => post(`teacher/attendance/${id}/reopen`);
export const discardClass = (id) => del(`teacher/attendance/${id}`);
export const reviewStudentLeave = ({ id, ...body }) => post(`teacher/student-leave/${id}/review`, body);
export const saveMyScheme = ({ sectionId, components }) => put(`teacher/my-sections/${sectionId}/assessment-scheme`, { components });
export const lockMyScheme = (sectionId) => post(`teacher/my-sections/${sectionId}/assessment-scheme/lock`);
export const saveMyMarks = ({ id, marks }) => put(`teacher/components/${id}/marks`, { marks });
export const publishMyMarks = (id) => post(`teacher/components/${id}/publish`);
export const submitMyResult = (sectionId) => post(`teacher/my-sections/${sectionId}/results/submit`);
export const sharePost = ({ sectionId, ...body }) => post(`teacher/my-sections/${sectionId}/posts`, body);
export const removePost = (id) => del(`teacher/posts/${id}`);
export const recommendRequest = ({ id, ...body }) => post(`teacher/advising-requests/${id}/recommend`, body);
export const bookRoom = (body) => post('teacher/room-bookings', body);
export const cancelBooking = (id) => del(`teacher/room-bookings/${id}`);
export const requestLeave = (body) => post('teacher/leave-requests', body);
