import { get, getPage, post } from '@/shared/api/httpClient';

export const fetchHome = (signal) => get('public/home', undefined, signal);
/** params: { type: 'news'|'event'|'notice', scope?: 'upcoming'|'past', page, pageSize } */
export const fetchPosts = (params, signal) => getPage('public/posts', params, signal);
export const fetchPost = (slug, signal) => get(`public/posts/${encodeURIComponent(slug)}`, undefined, signal);
export const fetchBusRoutes = (signal) => get('public/transport/routes', undefined, signal);
export const fetchHostels = (signal) => get('public/hostels', undefined, signal);
export const fetchPage = (slug, signal) => get(`public/pages/${encodeURIComponent(slug)}`, undefined, signal);
export const fetchFaqs = (signal) => get('public/faqs', undefined, signal);
export const fetchLeadership = (signal) => get('public/leadership', undefined, signal);
export const sendContactMessage = (body) => post('public/contact', body);
