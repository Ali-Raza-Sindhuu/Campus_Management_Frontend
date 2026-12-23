import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { del, get, getPage, post, request } from '@/shared/api/httpClient';

/** Announcements — backend `/admin/comms/*` and the reader's `/{admin,student,teacher}/announcements` (docs/13 §13.1). */
export const useAnnouncements = (params) => useQuery({ queryKey: ['comms', 'list', params], queryFn: ({ signal }) => getPage('admin/comms/announcements', params, signal), placeholderData: (previous) => previous });
export const useAudienceOptions = () => useQuery({ queryKey: ['comms', 'options'], queryFn: ({ signal }) => get('admin/comms/audience', undefined, signal), staleTime: 300_000 });
export const useAudienceCount = (params) => useQuery({ queryKey: ['comms', 'count', params], queryFn: ({ signal }) => get('admin/comms/audience/count', params, signal), placeholderData: (previous) => previous });
export const saveAnnouncement = ({ id, ...body }) => (id ? request(`admin/comms/announcements/${id}`, { method: 'PUT', body }) : post('admin/comms/announcements', body));
export const publishAnnouncement = ({ id, ...body }) => post(`admin/comms/announcements/${id}/publish`, body);
export const withdrawAnnouncement = ({ id, reason }) => post(`admin/comms/announcements/${id}/withdraw`, { reason });
export const deleteAnnouncement = (id) => del(`admin/comms/announcements/${id}`);
export function useCommsMutation(mutationFn) { const client = useQueryClient(); return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: ['comms'] }) }); }

/** What is for the signed-in person; asked again every two minutes while the page is open. */
export const useFeed = (portal) => useQuery({ queryKey: ['comms', 'feed', portal], queryFn: ({ signal }) => get(`${portal}/announcements`, undefined, signal), staleTime: 60_000, refetchInterval: 120_000 });
export function useMarkRead(portal) { const client = useQueryClient(); return useMutation({ mutationFn: (id) => post(id ? `${portal}/announcements/${id}/read` : `${portal}/announcements/read`, {}), onSuccess: ({ data }) => client.setQueryData(['comms', 'feed', portal], data) }); }
