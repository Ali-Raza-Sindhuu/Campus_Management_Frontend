import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

/** Exams queries — docs/13 §9.0. Admin keys start with ['admin','exams'], student keys with ['student','exams']. */
const admin = (...parts) => ['admin', 'exams', ...parts];
const student = (...parts) => ['student', 'exams', ...parts];

export const useExamTerms = () => useQuery({ queryKey: admin('terms'), queryFn: ({ signal }) => api.examTerms(signal), staleTime: 300_000 });
export const useExamSections = (termId) => useQuery({ queryKey: admin('sections', termId), queryFn: ({ signal }) => api.examSections(termId, signal), enabled: Boolean(termId) });
export const useExamRooms = () => useQuery({ queryKey: admin('rooms'), queryFn: ({ signal }) => api.examRooms(signal), staleTime: 300_000 });
export const useExamBatches = () => useQuery({ queryKey: admin('batches'), queryFn: ({ signal }) => api.examBatches(signal), staleTime: 300_000 });
export const useExamStudents = (search) => useQuery({ queryKey: admin('students', search), queryFn: ({ signal }) => api.examStudents(search, signal), enabled: (search ?? '').trim().length >= 2 });
export const useExamSlips = (params) => useQuery({ queryKey: admin('slips', params), queryFn: ({ signal }) => api.examSlips(params, signal), enabled: Boolean(params.termId) });
export const useComponentMarks = (id) => useQuery({ queryKey: admin('marks', id), queryFn: ({ signal }) => api.componentMarks(id, signal), enabled: Boolean(id) });
export const useExamUsers = (search) => useQuery({ queryKey: admin('users', search), queryFn: ({ signal }) => api.examUsers(search, signal), enabled: (search ?? '').trim().length >= 2 });
export const useExamSessions = (params) => useQuery({ queryKey: admin('sessions', params), queryFn: ({ signal }) => api.examSessions(params, signal), enabled: Boolean(params.termId) });
export const useExamEligibility = (params) => useQuery({ queryKey: admin('eligibility', params), queryFn: ({ signal }) => api.examEligibility(params, signal), enabled: Boolean(params.termId) });
export const useExamAllocations = (id) => useQuery({ queryKey: admin('allocations', id), queryFn: ({ signal }) => api.examAllocations(id, signal), enabled: Boolean(id) });
export const useExamSeats = (id) => useQuery({ queryKey: admin('seats', id), queryFn: ({ signal }) => api.examSeats(id, signal), enabled: Boolean(id) });
export const useExamInvigilators = (id) => useQuery({ queryKey: admin('invigilators', id), queryFn: ({ signal }) => api.examInvigilators(id, signal), enabled: Boolean(id) });
export const useSectionResults = (termId) => useQuery({ queryKey: admin('results', termId), queryFn: ({ signal }) => api.sectionResults(termId, signal), enabled: Boolean(termId) });
export const useSectionResultDetail = (sectionId) => useQuery({ queryKey: admin('result', sectionId), queryFn: ({ signal }) => api.sectionResultDetail(sectionId, signal), enabled: Boolean(sectionId) });
export const useGradeChanges = (params = {}) => useQuery({ queryKey: admin('grade-changes', params), queryFn: ({ signal }) => api.gradeChanges(params, signal) });
export const useResultsLookup = (search) => useQuery({ queryKey: admin('results-lookup', search), queryFn: ({ signal }) => api.resultsLookup(search, signal), enabled: (search ?? '').trim().length >= 2 });
export const useTranscripts = (search) => useQuery({ queryKey: admin('transcripts', search), queryFn: ({ signal }) => api.transcripts(search, signal) });
export const useTranscriptPreview = (studentId) => useQuery({ queryKey: admin('transcript-preview', studentId), queryFn: ({ signal }) => api.transcriptPreview(studentId, signal), enabled: Boolean(studentId), retry: false });
export const useTranscript = (id) => useQuery({ queryKey: admin('transcript', id), queryFn: ({ signal }) => api.transcript(id, signal), enabled: Boolean(id) });
export const useDegreeAudits = () => useQuery({ queryKey: admin('audits'), queryFn: ({ signal }) => api.degreeAudits(signal) });
export const useConvocations = () => useQuery({ queryKey: admin('convocations'), queryFn: ({ signal }) => api.convocations(signal) });
export const useEligibleGraduates = () => useQuery({ queryKey: admin('graduates'), queryFn: ({ signal }) => api.eligibleGraduates(signal) });
export const useConferrals = (convocationId) => useQuery({ queryKey: admin('conferrals', convocationId), queryFn: ({ signal }) => api.conferrals(convocationId, signal) });

/** Any exams write: refreshes every admin exams query (and student views) on success. */
export function useExamMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => { client.invalidateQueries({ queryKey: ['admin', 'exams'] }); client.invalidateQueries({ queryKey: ['student', 'exams'] }); } });
}

export const useStudentSlip = (termId) => useQuery({ queryKey: student('slip', termId), queryFn: ({ signal }) => api.studentSlip(termId, signal), retry: false });
export const useStudentAssessments = (sectionId) => useQuery({ queryKey: student('assessments', sectionId), queryFn: ({ signal }) => api.studentAssessments(sectionId, signal), enabled: Boolean(sectionId) });
export const useStudentResults = () => useQuery({ queryKey: student('results'), queryFn: ({ signal }) => api.studentResults(signal), retry: false });
/** Own GPA per term beside the class average (TR13); a results hold answers 423. */
export const useStudentGpaTrend = () => useQuery({ queryKey: student('trend'), queryFn: ({ signal }) => api.studentGpaTrend(signal), retry: false });
export const useStudentTranscript = () => useQuery({ queryKey: student('transcript'), queryFn: ({ signal }) => api.studentTranscript(signal), retry: false });
