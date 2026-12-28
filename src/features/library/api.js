import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { del, get, getPage, patch, post, request } from '@/shared/api/httpClient';

/** Library — backend `/admin/library/*` and `/{student,teacher}/library/*` (docs/13 §12.1, LB1–LB8). */
const root = 'admin/library';
const read = (key, path, params, options) => ({ queryKey: ['library', ...key], queryFn: ({ signal }) => get(path, params, signal), ...options });
const paged = (key, path, params, options) => ({ queryKey: ['library', ...key, params], queryFn: async ({ signal }) => { const { data, meta } = await request(path, { params, signal }); return { ...data, meta }; }, placeholderData: (previous) => previous, ...options });

export const useTitles = (params) => useQuery(paged(['titles'], `${root}/items`, params));
export const useTitle = (id) => useQuery(read(['title', String(id)], `${root}/items/${id}`));
export const useLibraryRooms = () => useQuery(read(['rooms'], `${root}/rooms`, undefined, { staleTime: 600_000 }));
export const useLoans = (params) => useQuery(paged(['loans'], `${root}/loans`, params));
export const useReservations = () => useQuery(read(['reservations'], `${root}/reservations`));
export const usePolicies = () => useQuery(read(['policies'], `${root}/policies`, undefined, { refetchOnWindowFocus: false }));
export const useReaders = (q) => useQuery(read(['readers', q], `${root}/readers`, { q }, { enabled: q.length >= 2 }));
export const useReader = (type, id) => useQuery(read(['reader', type, String(id)], `${root}/readers/${type}/${id}`, undefined, { enabled: Boolean(type && id) }));

export const saveTitle = ({ id, ...body }) => (id ? request(`${root}/items/${id}`, { method: 'PUT', body }) : post(`${root}/items`, body));
export const lookupIsbn = (isbn) => get(`${root}/isbn/${encodeURIComponent(isbn)}`);
export const deleteTitle = (id) => del(`${root}/items/${id}`);
export const addCopies = ({ id, ...body }) => post(`${root}/items/${id}/copies`, body);
export const saveCopy = ({ id, ...body }) => patch(`${root}/copies/${id}`, body);
export const issueBook = (body) => post(`${root}/issue`, body);
export const returnBook = (body) => post(`${root}/return`, body);
export const renewLoan = (id) => post(`${root}/loans/${id}/renew`, {});
export const reserveFor = (body) => post(`${root}/reservations`, body);
export const cancelReservation = (id) => post(`${root}/reservations/${id}/cancel`, {});
export const savePolicies = (body) => request(`${root}/policies`, { method: 'PUT', body });

export const useMyLibrary = (portal) => useQuery(read(['mine', portal], `${portal}/library`));
export const useLibrarySearch = (portal, params) => useQuery(paged(['mine', portal, 'search'], `${portal}/library/search`, params));
export const renewMine = ({ portal, id }) => post(`${portal}/library/loans/${id}/renew`, {});
export const reserveMine = ({ portal, itemId }) => post(`${portal}/library/reservations`, { itemId });
export const cancelMine = ({ portal, id }) => post(`${portal}/library/reservations/${id}/cancel`, {});

export function useLibraryMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: ['library'] }) });
}

/* Public catalogue search (website). */
export const searchCatalogue = (params, signal) => getPage('public/library/search', params, signal);
