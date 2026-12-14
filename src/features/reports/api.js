import { get } from '@/shared/api/httpClient';

export const fetchAdminDashboard = (signal) => get('admin/dashboard', undefined, signal);
