import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

/** Students queries — every admin key lives under ['admin', 'students'] so one invalidation refreshes them all. */
const key = ['admin', 'students'];

export const useStudents = (params = {}) => useQuery({ queryKey: [...key, 'list', params], queryFn: ({ signal }) => api.listStudents(params, signal), placeholderData: (previous) => previous });
export const useStudentSummary = () => useQuery({ queryKey: [...key, 'summary'], queryFn: ({ signal }) => api.studentSummary(signal) });
export const useStudentLookups = () => useQuery({ queryKey: [...key, 'lookups'], queryFn: ({ signal }) => api.studentLookups(signal), staleTime: 300_000 });
export const useStudent = (id) => useQuery({ queryKey: [...key, 'detail', String(id)], queryFn: ({ signal }) => api.getStudent(id, signal), enabled: Boolean(id) });
export const useProjects = (params) => useQuery({ queryKey: [...key, 'projects', params], queryFn: ({ signal }) => api.listProjects(params, signal), placeholderData: keepPreviousData });
export const useProjectSupervisors = (enabled) => useQuery({ queryKey: [...key, 'project-supervisors'], queryFn: ({ signal }) => api.listProjectSupervisors(signal), enabled });
export const useOwnProject = () => useQuery({ queryKey: ['student', 'project'], queryFn: ({ signal }) => api.fetchOwnProject(signal) });
export const useHolds = (active) => useQuery({ queryKey: [...key, 'holds', active], queryFn: ({ signal }) => api.listHolds(active ? { active: 1 } : undefined, signal) });
export const useStatusRequests = (status) => useQuery({ queryKey: [...key, 'status-requests', status], queryFn: ({ signal }) => api.listStatusRequests(status ? { status } : undefined, signal) });
export const useTransfers = (status, enabled = true) => useQuery({ enabled, queryKey: [...key, 'transfers', status], queryFn: ({ signal }) => api.listTransfers(status ? { status } : undefined, signal) });
export const useActivationPreview = (params) => useQuery({ queryKey: [...key, 'activation', params], queryFn: ({ signal }) => api.previewActivation(params, signal), enabled: Boolean(params?.termId) });
export const useDiscipline = () => useQuery({ queryKey: [...key, 'discipline'], queryFn: ({ signal }) => api.listDiscipline(signal) });
export const useCards = () => useQuery({ queryKey: [...key, 'cards'], queryFn: ({ signal }) => api.listCards(signal) });
export const useCardPrint = (id) => useQuery({ queryKey: [...key, 'card-print', String(id)], queryFn: ({ signal }) => api.cardPrintData(id, signal), enabled: Boolean(id) });
export const useClearanceList = () => useQuery({ queryKey: [...key, 'clearance'], queryFn: ({ signal }) => api.listClearance(signal) });
export const useClearanceDetail = (id) => useQuery({ queryKey: [...key, 'clearance', 'detail', id], queryFn: ({ signal }) => api.getClearance(id, signal), enabled: Boolean(id) });
export const useStudentSearch = (search) => useQuery({ queryKey: [...key, 'search', search], queryFn: ({ signal }) => api.lookupStudents(search, signal), enabled: search.trim().length >= 2 });

/** A mutation that refreshes every Students query (and Finance, since fines and holds cross over). */
export function useStudentMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => { client.invalidateQueries({ queryKey: key }); client.invalidateQueries({ queryKey: ['admin', 'finance'] }); } });
}

// Student portal
export const useStudentDashboard = () => useQuery({ queryKey: ['student', 'dashboard'], queryFn: ({ signal }) => api.fetchStudentDashboard(signal) });
export const useStudentProfile = () => useQuery({ queryKey: ['student', 'profile'], queryFn: ({ signal }) => api.fetchStudentProfile(signal) });
export const useMyRequests = () => useQuery({ queryKey: ['student', 'requests'], queryFn: ({ signal }) => api.fetchMyRequests(signal) });
export const useMyClearance = () => useQuery({ queryKey: ['student', 'clearance'], queryFn: ({ signal }) => api.fetchMyClearance(signal) });
export function useStudentSelfMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ['student'] }) });
}
