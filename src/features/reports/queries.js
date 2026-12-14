import { useQuery } from '@tanstack/react-query';
import { fetchAdminDashboard } from './api';

export const useAdminDashboard = () => useQuery({ queryKey: ['admin', 'dashboard'], queryFn: ({ signal }) => fetchAdminDashboard(signal), staleTime: 60_000, refetchInterval: 5 * 60_000 });
