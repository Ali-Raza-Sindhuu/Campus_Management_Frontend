import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { exportReport, fetchAdminDashboard, listReports, runReport } from './api';

export const useAdminDashboard = () => useQuery({ queryKey: ['admin', 'dashboard'], queryFn: ({ signal }) => fetchAdminDashboard(signal), staleTime: 60_000, refetchInterval: 5 * 60_000 });
export const useReports = () => useQuery({ queryKey: ['admin', 'reports'], queryFn: ({ signal }) => listReports(signal), staleTime: 5 * 60_000 });
export const useReport = (key, params) => useQuery({ queryKey: ['admin', 'reports', key, params], queryFn: ({ signal }) => runReport(key, params, signal), placeholderData: keepPreviousData });
export const useReportExport = () => useMutation({ mutationFn: exportReport });
