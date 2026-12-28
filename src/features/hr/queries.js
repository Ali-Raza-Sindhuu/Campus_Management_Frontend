import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

// Public careers.
export const useVacancies = (params = {}) => useQuery({ queryKey: ['public', 'vacancies', params], queryFn: ({ signal }) => api.fetchVacancies(params, signal), placeholderData: keepPreviousData });
export const useJobOffer = (token) => useQuery({ queryKey: ['public', 'job-offer', token], queryFn: () => api.fetchJobOffer(token), retry: false });
export function useJobOfferAnswer(token) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (body) => api.answerJobOffer(token, body), onSuccess: (offer) => client.setQueryData(['public', 'job-offer', token], offer) });
}
export const useVacancy = (slug) => useQuery({ queryKey: ['public', 'vacancy', slug], queryFn: ({ signal }) => api.fetchVacancy(slug, signal) });
export const useApplyForVacancy = () => useMutation({ mutationFn: api.applyForVacancy });

// Admin HR. Every HR mutation refreshes the whole ['admin','hr'] tree: records are linked (leave ↔ attendance ↔ payroll ↔ profile).
const HR = ['admin', 'hr'];
const q = (name, fn, options = {}) => useQuery({ queryKey: [...HR, ...name], queryFn: ({ signal }) => fn(signal), ...options });

export const useHrDashboard = () => q(['dashboard'], api.fetchDashboard);
export const useHrLookups = (enabled = true) => q(['lookups'], api.fetchLookups, { staleTime: 60_000, enabled });
export const useEmployees = (params = {}) => q(['employees', params], (signal) => api.listEmployees(params, signal), { placeholderData: keepPreviousData });
export const useEmployee = (id) => q(['employee', String(id)], (signal) => api.getEmployee(id, signal), { enabled: Boolean(id) });
export const useOnboarding = () => q(['onboarding'], api.fetchOnboarding);
export const useOnboardingDetail = (employeeId) => q(['onboarding', String(employeeId)], (signal) => api.fetchOnboardingDetail(employeeId, signal), { enabled: Boolean(employeeId) });
export const useContracts = (params = {}) => q(['contracts', params], (signal) => api.listContracts(params, signal));
export const useLeaveRequests = (params = {}) => q(['leave', params], (signal) => api.listLeaveRequests(params, signal), { placeholderData: keepPreviousData });
export const useLeaveReview = (id) => q(['leave-review', String(id)], (signal) => api.getLeaveReview(id, signal), { enabled: Boolean(id) });
export const useLeaveBalances = (year) => q(['leave-balances', year], (signal) => api.fetchLeaveBalances(year, signal), { placeholderData: keepPreviousData });
export const useAttendance = (params) => q(['attendance', params], (signal) => api.fetchAttendance(params, signal), { placeholderData: keepPreviousData });
export const useHrVacancies = () => q(['vacancies'], api.listHrVacancies);
export const usePipeline = (id) => q(['pipeline', String(id)], (signal) => api.fetchPipeline(id, signal), { enabled: Boolean(id) });
export const usePayrollSetup = () => q(['payroll-setup'], api.fetchPayrollSetup);
export const usePayrollRuns = () => q(['payroll-runs'], api.listPayrollRuns);
export const usePayrollRun = (id) => q(['payroll-run', String(id)], (signal) => api.getPayrollRun(id, signal), { enabled: Boolean(id) });
export const useGrowth = () => q(['growth'], api.fetchGrowth);
export const useSeparations = () => q(['separations'], api.listSeparations);
export const useSeparation = (id) => q(['separation', String(id)], (signal) => api.getSeparation(id, signal), { enabled: Boolean(id) });

/** One mutation hook for every HR write; `fn` is an api.js function. */
export function useHrMutation(fn) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => client.invalidateQueries({ queryKey: HR }) });
}
