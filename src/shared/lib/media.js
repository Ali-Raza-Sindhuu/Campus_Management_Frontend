import { API_BASE_URL } from '@/shared/api/httpClient';

const API_ORIGIN = new URL(API_BASE_URL, typeof window === 'undefined' ? 'http://localhost' : window.location.origin).origin;

export const resolveMediaUrl = (url) => (
  typeof url === 'string' && url.startsWith('/media/')
    ? new URL(url, API_ORIGIN).toString()
    : url
);
