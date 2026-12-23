import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { del, get, post, request } from '@/shared/api/httpClient';

/** Website admin — backend `/admin/website/*` (docs/13 §13.0, WB1–WB8). */
const root = 'admin/website';
const put = (path, body) => request(path, { method: 'PUT', body });
const read = (key, path, options) => ({ queryKey: ['website', ...key], queryFn: ({ signal }) => get(`${root}/${path}`, undefined, signal), ...options });
const paged = (key, path, params, options) => ({ queryKey: ['website', key, params], queryFn: async ({ signal }) => { const { data, meta } = await request(`${root}/${path}`, { params, signal }); return { ...data, meta }; }, placeholderData: (previous) => previous, ...options });

export const usePages = () => useQuery(read(['pages'], 'pages'));
export const usePage = (id) => useQuery(read(['page', String(id)], `pages/${id}`, { refetchOnWindowFocus: false }));
export const usePosts = (params) => useQuery(paged('posts', 'posts', params));
export const usePost = (id) => useQuery(read(['post', String(id)], `posts/${id}`, { enabled: id !== 'new', refetchOnWindowFocus: false }));
export const useItems = (kind, enabled = true) => useQuery(read(['items', kind], kind, { enabled }));
export const useMedia = (params, enabled = true) => useQuery(paged('media', 'media', params, { enabled }));
export const useMediaFile = (id) => useQuery(read(['media-file', String(id)], `media/${id}`, { enabled: Boolean(id) }));
export const useMessages = (params) => useQuery(paged('messages', 'messages', params));

export const createPage = (body) => post(`${root}/pages`, body);
export const savePage = ({ id, ...body }) => put(`${root}/pages/${id}`, body);
export const pageAction = ({ id, action, ...body }) => post(`${root}/pages/${id}/${action}`, body);
export const deletePage = (id) => del(`${root}/pages/${id}`);
export const savePost = ({ id, ...body }) => (id ? put(`${root}/posts/${id}`, body) : post(`${root}/posts`, body));
export const deletePost = (id) => del(`${root}/posts/${id}`);
export const previewText = (source) => post(`${root}/preview`, { source }).then(({ data }) => data.html);
export const saveItem = ({ kind, id, ...body }) => (id ? put(`${root}/${kind}/${id}`, body) : post(`${root}/${kind}`, body));
export const orderItems = ({ kind, ids }) => put(`${root}/${kind}/order`, { ids });
export const deleteItem = ({ kind, id }) => del(`${root}/${kind}/${id}`);
export const uploadPhoto = ({ file, title, credit }) => { const form = new FormData(); form.append('file', file); form.append('title', title ?? ''); form.append('credit', credit ?? ''); return post(`${root}/media`, form); };
export const updatePhoto = ({ id, ...body }) => put(`${root}/media/${id}`, body);
export const deletePhoto = (id) => del(`${root}/media/${id}`);
export const updateMessage = ({ id, ...body }) => put(`${root}/messages/${id}`, body);
export const deleteMessage = (id) => del(`${root}/messages/${id}`);

export function useWebsiteMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => { client.invalidateQueries({ queryKey: ['website'] }); client.invalidateQueries({ queryKey: ['public'] }); } });
}

/* Times are typed and shown in Pakistan time and sent with their offset. */
export const toLocalInput = (value) => (value ? new Date(new Date(value).getTime() + 5 * 3_600_000).toISOString().slice(0, 16) : '');
export const fromLocalInput = (value) => (value ? `${value}:00+05:00` : '');
/** Field messages by dotted path, e.g. `sections.0.title`. */
export const errorsOf = (error) => Object.fromEntries((error?.errors ?? []).map((item) => [Array.isArray(item.path) ? item.path.join('.') : item.path, item.message]));
