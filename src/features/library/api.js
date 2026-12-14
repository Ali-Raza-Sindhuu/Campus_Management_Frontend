import { getPage } from '@/shared/api/httpClient';

export const searchCatalogue = (params, signal) => getPage('public/library/search', params, signal);
