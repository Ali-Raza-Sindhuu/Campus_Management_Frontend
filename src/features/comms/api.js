import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL, del, get, getPage, post, request } from '@/shared/api/httpClient';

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

/** Personal notifications (docs/13 §13.3), one list for each portal. */
export const useNotifications = (portal) => useQuery({ queryKey: ['comms', 'notifications', portal], queryFn: ({ signal }) => get(`${portal}/notifications`, undefined, signal), staleTime: 60_000, refetchInterval: 120_000 });
export function useReadNotification(portal) { const client = useQueryClient(); return useMutation({ mutationFn: (id) => post(id ? `${portal}/notifications/${id}/read` : `${portal}/notifications/read`, {}), onSuccess: ({ data }) => client.setQueryData(['comms', 'notifications', portal], data) }); }

/** Support tickets (docs/13 §13.2): office `/admin/comms/tickets`, student `/student/tickets`. A message may carry one file. */
const form = (values, file) => { const body = new FormData(); Object.entries(values).forEach(([name, value]) => body.append(name, value)); if (file) body.append('file', file); return body; };
export const useTickets = (params) => useQuery({ queryKey: ['comms', 'tickets', params], queryFn: ({ signal }) => get('admin/comms/tickets', params, signal), placeholderData: (previous) => previous });
export const useTicket = (id) => useQuery({ queryKey: ['comms', 'ticket', String(id)], queryFn: ({ signal }) => get(`admin/comms/tickets/${id}`, undefined, signal), enabled: Boolean(id), retry: false });
export const answerTicket = ({ id, file, ...values }) => post(`admin/comms/tickets/${id}/messages`, form(values, file));
export const changeTicket = ({ id, ...body }) => post(`admin/comms/tickets/${id}/change`, body);
export const useMyTickets = () => useQuery({ queryKey: ['comms', 'my-tickets'], queryFn: ({ signal }) => get('student/tickets', undefined, signal) });
export const useMyTicket = (id) => useQuery({ queryKey: ['comms', 'my-ticket', id], queryFn: ({ signal }) => get(`student/tickets/${encodeURIComponent(id)}`, undefined, signal), retry: false });
export const openTicket = ({ file, ...values }) => post('student/tickets', form(values, file));
export const replyTicket = ({ id, file, ...values }) => post(`student/tickets/${encodeURIComponent(id)}/messages`, form(values, file));
export const closeTicket = (id) => post(`student/tickets/${encodeURIComponent(id)}/close`, {});
export const ticketFileUrl = (portal, id, messageId) => `${API_BASE_URL}/${portal === 'admin' ? 'admin/comms' : 'student'}/tickets/${encodeURIComponent(id)}/messages/${messageId}/file`;
