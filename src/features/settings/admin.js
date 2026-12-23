import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, request } from '@/shared/api/httpClient';

/** Settings admin — backend `/admin/settings/*` (docs/13 §14.1, ST1–ST5). */
const root = 'admin/settings';
const useRead = (name) => useQuery({ queryKey: ['settings', name], queryFn: ({ signal }) => get(`${root}/${name}`, undefined, signal), refetchOnWindowFocus: false });
export const useInstitutionSettings = () => useRead('institution');
export const useNumbers = () => useRead('numbers');
export const useDocumentTexts = () => useRead('documents');
export const useAcademicRules = () => useRead('academic-rules');

/** `path` under the settings root; the public pages and printed documents read the same values, so they reload too. */
export function useSaveSettings(path) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (body) => request(`${root}/${path}`, { method: 'PUT', body }), onSuccess: () => { client.invalidateQueries({ queryKey: ['settings'] }); client.invalidateQueries({ queryKey: ['public'] }); } });
}

const LIMITS = {
  minGraduationCgpa: 'CGPA to graduate', gradeChangeDays: 'Days for a grade change', maxPapersPerDay: 'Papers in one day', probationMaxCredits: 'Credits on probation', minCreditsWarning: 'Usual minimum credits', withdrawWeeks: 'Weeks to withdraw',
  lateRegistrationFee: 'Late registration fee', probationCgpa: 'Probation below CGPA', dismissAfterProbations: 'Probations before dismissal', deansListSgpa: 'Dean’s list SGPA', deansListMinCredits: 'Dean’s list credits', maxFrozenTerms: 'Terms a student may freeze', maxExtraSemesters: 'Extra semesters',
  idCardReissueFee: 'Duplicate ID card fee', attendanceMinPercent: 'Attendance needed', attendanceCondonePercent: 'Attendance that can be excused', repeatGrades: 'Grades that may be repeated', maxRepeatsPerCourse: 'Repeats of one course',
};
const LOAD = { min: 'Usual minimum credits', normalMax: 'Normal maximum credits', overloadMax: 'Overload maximum credits', overloadMinCgpa: 'CGPA for an overload' };
const show = (value) => (Array.isArray(value) ? value.join(', ') : String(value ?? 'not set'));
/** "Weeks to withdraw: 10 → 12" for each limit that changed. */
export function changesOf(before = {}, after = {}) {
  const list = [];
  for (const [key, value] of Object.entries(after)) {
    if (key === 'creditLoad') { for (const part of Object.keys(LOAD)) if (before.creditLoad?.[part] !== value?.[part]) list.push({ label: LOAD[part], from: show(before.creditLoad?.[part]), to: show(value?.[part]) }); } else if (LIMITS[key] && key !== 'minCreditsWarning' && show(before[key]) !== show(value)) list.push({ label: LIMITS[key], from: show(before[key]), to: show(value) });
  }
  return list;
}
