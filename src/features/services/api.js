import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, patch, post, request } from '@/shared/api/httpClient';

/** Hostel and transport — backend `/admin/{hostel,transport}/*`, `/student/{hostel,transport}` (docs/13 §12.2, §12.3). */
const read = (key, path, params, options) => ({ queryKey: ['services', ...key, params ?? null], queryFn: ({ signal }) => get(path, params, signal), placeholderData: (previous) => previous, ...options });
const put = (path, body) => request(path, { method: 'PUT', body });

export const useHostels = () => useQuery(read(['hostels'], 'admin/hostel/hostels'));
export const useHostel = (id) => useQuery(read(['hostel', String(id)], `admin/hostel/hostels/${id}`, undefined, { placeholderData: undefined }));
export const useResidents = (params) => useQuery(read(['residents'], 'admin/hostel/residents', params));
export const useFreeBeds = (params) => useQuery(read(['beds'], 'admin/hostel/free-beds', params, { enabled: Boolean(params.studentId), placeholderData: undefined, retry: false }));
export const useApplications = (params) => useQuery({ queryKey: ['services', 'applications', params], queryFn: async ({ signal }) => { const { data, meta } = await request('admin/hostel/applications', { params, signal }); return { ...data, meta }; }, placeholderData: (previous) => previous });
export const addBeds = (id) => post(`admin/hostel/hostels/${id}/beds`, {});
export const setBed = ({ id, status }) => patch(`admin/hostel/beds/${id}`, { status });
export const saveCharges = ({ id, charges }) => put(`admin/hostel/hostels/${id}/charges`, { charges });
export const giveBed = (body) => post('admin/hostel/allocations', body);
export const moveStay = ({ id, ...body }) => post(`admin/hostel/allocations/${id}/move`, body);
export const endStay = ({ id, ...body }) => post(`admin/hostel/allocations/${id}/leave`, body);
export const refuseApplication = ({ id, reason }) => post(`admin/hostel/applications/${id}/refuse`, { reason });
export const addIncident = (body) => post('admin/hostel/incidents', body);
export const closeIncident = ({ id, actionTaken }) => post(`admin/hostel/incidents/${id}/close`, { actionTaken });
export const billService = ({ service, ...body }) => post(`admin/${service}/bills`, body);

export const useTransport = (params) => useQuery(read(['transport'], 'admin/transport/overview', params));
export const useRiders = (params) => useQuery(read(['riders'], 'admin/transport/riders', params));
export const saveRoute = ({ id, ...body }) => (id ? put(`admin/transport/routes/${id}`, body) : post('admin/transport/routes', body));
export const saveVehicle = ({ id, ...body }) => (id ? put(`admin/transport/vehicles/${id}`, body) : post('admin/transport/vehicles', body));
export const addRider = (body) => post('admin/transport/riders', body);
export const decideRider = ({ id, ...body }) => post(`admin/transport/riders/${id}/decide`, body);

export const useMyHostel = () => useQuery(read(['my-hostel'], 'student/hostel'));
export const applyHostel = (body) => post('student/hostel/applications', body);
export const withdrawApplication = (id) => post(`student/hostel/applications/${id}/withdraw`, {});
export const useMyTransport = () => useQuery(read(['my-transport'], 'student/transport'));
export const askSeat = (body) => post('student/transport', body);
export const changeSeat = ({ id, ...body }) => post(`student/transport/${id}/change`, body);
export const cancelSeat = (id) => post(`student/transport/${id}/cancel`, {});

export function useServiceMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: ['services'] }) });
}
