import { API_BASE_URL } from '@/shared/api/httpClient';

const API_ORIGIN = new URL(API_BASE_URL).origin;

export const resolveMediaUrl = (url) => (
  typeof url === 'string' && url.startsWith('/media/')
    ? new URL(url, API_ORIGIN).toString()
    : url
);
