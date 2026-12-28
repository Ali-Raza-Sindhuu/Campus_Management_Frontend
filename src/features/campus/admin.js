import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL, del, get, post, request } from '@/shared/api/httpClient';

/** Campus & Facilities — backend `/admin/campus/*` (docs/13 §3.0, CA1–CA11). */
const root = 'admin/campus';
const put = (path, body) => request(path, { method: 'PUT', body });
const read = (key, path, params, options) => ({ queryKey: ['campus', key, params ?? null], queryFn: ({ signal }) => get(`${root}/${path}`, params, signal), ...options });
/** `{ rows, summary, meta }` of a paged list. */
const paged = (key, path, params) => ({ queryKey: ['campus', key, params], queryFn: async ({ signal }) => { const { data, meta } = await request(`${root}/${path}`, { params, signal }); return { ...data, meta }; }, placeholderData: (previous) => previous });

export const useCampusLookups = () => useQuery(read('lookups', 'lookups', undefined, { staleTime: 300_000 }));
export const useCampusBuildings = () => useQuery(read('buildings', 'buildings'));
export const useCampusBuilding = (id) => useQuery(read(`building-${id}`, `buildings/${id}`));
export const useCampusRooms = (params) => useQuery(paged('rooms', 'rooms', params));
export const useCampusRoom = (id, params) => useQuery(read(`room-${id}`, `rooms/${id}`, params, { placeholderData: (previous) => previous }));
export const useRoomImpact = (id, enabled) => useQuery(read(`impact-${id}`, `rooms/${id}/impact`, undefined, { enabled }));
export const useDayPlan = (params) => useQuery(read('day', 'day', params, { placeholderData: (previous) => previous }));
export const useFreeRooms = (params, enabled) => useQuery(read('free', 'rooms/free', params, { enabled }));
export const useRoomBookings = (params) => useQuery(paged('bookings', 'room-bookings', params));
export const useRoomConflicts = () => useQuery(read('conflicts', 'conflicts'));
export const useMaintenance = (params) => useQuery(read('maintenance', 'maintenance', params, { placeholderData: (previous) => previous }));
export const useAssets = (params) => useQuery(paged('assets', 'assets', params));
export const useAsset = (id) => useQuery(read(`asset-${id}`, `assets/${id}`, undefined, { enabled: Boolean(id) }));

/** `kind`: asset-categories or features (CA11). */
export const useCampusList = (kind) => useQuery(read(kind, kind));
export const addListEntry = ({ kind, ...body }) => post(`${root}/${kind}`, body);
export const renameListEntry = ({ kind, id, name }) => put(`${root}/${kind}/${id}`, { name });
export const deleteListEntry = ({ kind, id }) => del(`${root}/${kind}/${id}`);
export const saveBuilding = ({ id, ...body }) => (id ? put(`${root}/buildings/${id}`, body) : post(`${root}/buildings`, body));
export const setBuildingStatus = ({ id, status }) => post(`${root}/buildings/${id}/status`, { status });
export const deleteBuilding = (id) => del(`${root}/buildings/${id}`);
export const addRooms = ({ buildingId, ...body }) => post(`${root}/buildings/${buildingId}/rooms`, body);
export const saveRoom = ({ id, ...body }) => (id ? put(`${root}/rooms/${id}`, body) : post(`${root}/rooms`, body));
export const setRoomStatus = ({ id, ...body }) => post(`${root}/rooms/${id}/status`, body);
export const bookRoom = (body) => post(`${root}/room-bookings`, body);
export const cancelBooking = ({ id, note }) => post(`${root}/room-bookings/${id}/cancel`, { note });
export const moveBooking = ({ id, roomId }) => post(`${root}/room-bookings/${id}/move`, { roomId });
export const ticketPhotoUrl = (id, photoId) => `${API_BASE_URL}/${root}/maintenance/${id}/photos/${photoId}/file`;
/** CA12: photos go one by one. `kind` is `photos` (the problem) or `done-photos` (the finished work). */
export async function addTicketPhotos({ id, kind, files }) {
  for (const file of files) { const body = new FormData(); body.append('photo', file); await post(`${root}/maintenance/${id}/${kind}`, body); }
}
/** The request is kept when a photo fails: `photoError` then says why. */
export async function addTicket({ photos = [], ...body }) {
  const saved = await post(`${root}/maintenance`, body);
  try { await addTicketPhotos({ id: saved.data.id, kind: 'photos', files: photos }); } catch (error) { return { ...saved, photoError: error.message }; }
  return saved;
}
export const updateTicket = ({ id, ...body }) => put(`${root}/maintenance/${id}`, body);
export const addAssets = (body) => post(`${root}/assets`, body);
export const saveAsset = ({ id, ...body }) => put(`${root}/assets/${id}`, body);
export const moveAsset = ({ id, ...body }) => post(`${root}/assets/${id}/move`, body);

/** A change in one part shows in the others (a request closes a room, a booking fills the day), so all of Campus is refreshed. */
export function useCampusMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ['campus'] }) });
}
export const fieldErrors = (error) => Object.fromEntries((error?.errors ?? []).map((item) => [item.path, item.message]));
