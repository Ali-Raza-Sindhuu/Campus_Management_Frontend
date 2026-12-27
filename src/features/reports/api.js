import { get, post } from '@/shared/api/httpClient';

export const fetchAdminDashboard = (signal) => get('admin/dashboard', undefined, signal);

/** A-921 Reports — docs/13 RP1–RP4. */
export const listReports = (signal) => get('admin/reports', undefined, signal);
export const runReport = (key, params, signal) => get(`admin/reports/${key}`, params, signal);
export const exportReport = ({ key, ...params }) => post(`admin/reports/${key}/export`, params).then((response) => response.data);
