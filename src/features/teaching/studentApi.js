import { useQueries, useQuery } from '@tanstack/react-query';
import { attendanceDetail } from '@/features/registration/api';
import { get } from '@/shared/api/httpClient';

/** Student side of the teaching module: notices and materials (TR10), own leave requests (TR5) and class-by-class attendance. */
export const useCoursePosts = (sectionId) => useQuery({ queryKey: ['student', 'posts', sectionId ?? 'all'], queryFn: ({ signal }) => get('student/course-posts', sectionId ? { sectionId } : undefined, signal) });
export const useOwnLeave = () => useQuery({ queryKey: ['student', 'attendance', 'leave'], queryFn: ({ signal }) => get('student/attendance-leave', undefined, signal) });
/** Map of section id → marks oldest first, for the dots of several courses at once. */
export function useAttendanceMarks(sectionIds) {
  const queries = useQueries({ queries: sectionIds.map((id) => ({ queryKey: ['student', 'attendance-detail', id], queryFn: ({ signal }) => attendanceDetail(id, signal) })) });
  return new Map(sectionIds.map((id, index) => [id, (queries[index].data ?? []).filter((row) => row.attendanceStatus).map((row) => ({ date: row.sessionDate, status: row.attendanceStatus })).reverse()]));
}

/** What the percentage means in classes: how many more may be missed, or how many must be attended in a row to get back to the minimum. */
export function attendanceRoom(row, min = 75) {
  const counted = Number(row.sessionsHeld) - Number(row.leaveCount ?? 0); const attended = Number(row.present) + Number(row.late); const share = min / 100;
  if (counted <= 0) return null;
  if (attended / counted >= share) return { canMiss: Math.max(0, Math.floor(attended / share - counted + 1e-9)), mustAttend: 0 };
  return { canMiss: 0, mustAttend: Math.ceil((share * counted - attended) / (1 - share) - 1e-9) };
}
export function roomText(row, min) {
  const room = attendanceRoom(row, min);
  if (!room) return 'No class recorded yet';
  if (room.mustAttend) return `Attend the next ${room.mustAttend} ${room.mustAttend === 1 ? 'class' : 'classes'} to get back to ${min}%`;
  return room.canMiss ? `You can miss ${room.canMiss} more ${room.canMiss === 1 ? 'class' : 'classes'} and stay above ${min}%` : 'Missing the next class takes you below the limit';
}
