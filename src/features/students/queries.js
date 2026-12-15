import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';
const key = ['admin', 'students'];
const useRefresh = () => {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: key });
};
export const useStudents = (params = {}) =>
  useQuery({ queryKey: [...key, 'list', params], queryFn: ({ signal }) => api.listStudents(params, signal) });
export const useStudent = (id) =>
  useQuery({ queryKey: [...key, 'detail', id], queryFn: ({ signal }) => api.getStudent(id, signal), enabled: Boolean(id) });
export const useClearanceDetail = (id) =>
  useQuery({
    queryKey: [...key, 'clearance-detail', id],
    queryFn: ({ signal }) => api.getClearance(id, signal),
    enabled: Boolean(id),
  });
export const useStudentsWorkspace = (mode) =>
  useQuery({
    queryKey: [...key, mode],
    queryFn: ({ signal }) =>
      ({
        requests: () => api.listStatusRequests({}, signal),
        transfers: api.listTransfers,
        holds: api.listHolds,
        discipline: api.listDiscipline,
        cards: api.listCards,
        clearance: api.listClearance,
      })[mode]?.(signal) ?? Promise.resolve([]),
  });
export function useStudentActions() {
  const refresh = useRefresh();
  return {
    hold: useMutation({ mutationFn: ({ id, body }) => api.placeHold(id, body), onSuccess: refresh }),
    release: useMutation({ mutationFn: api.releaseHold, onSuccess: refresh }),
    review: useMutation({ mutationFn: ({ id, body }) => api.reviewStatusRequest(id, body), onSuccess: refresh }),
    reviewTransfer: useMutation({ mutationFn: ({ id, body }) => api.reviewTransfer(id, body), onSuccess: refresh }),
    discipline: useMutation({ mutationFn: api.createDiscipline, onSuccess: refresh }),
    issueCard: useMutation({ mutationFn: api.issueCard, onSuccess: refresh }),
    clearance: useMutation({ mutationFn: ({ id, body }) => api.updateClearanceItem(id, body), onSuccess: refresh }),
  };
}
export const useStudentDashboard = () =>
  useQuery({ queryKey: ['student', 'dashboard'], queryFn: ({ signal }) => api.fetchStudentDashboard(signal) });
export const useStudentProfile = () =>
  useQuery({ queryKey: ['student', 'profile'], queryFn: ({ signal }) => api.fetchStudentProfile(signal) });
export const useStudentPrograms = () =>
  useQuery({ queryKey: ['student', 'programs'], queryFn: ({ signal }) => api.fetchStudentPrograms(signal), staleTime: 300_000 });
export function useStudentSelfActions() {
  const client = useQueryClient();
  const invalidate = () => client.invalidateQueries({ queryKey: ['student'] });
  return {
    statusRequest: useMutation({ mutationFn: api.submitStudentStatusRequest, onSuccess: invalidate }),
    transfer: useMutation({ mutationFn: api.submitStudentTransfer, onSuccess: invalidate }),
    clearance: useMutation({ mutationFn: api.startStudentClearance, onSuccess: invalidate }),
  };
}
