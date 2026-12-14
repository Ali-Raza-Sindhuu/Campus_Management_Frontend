import { get } from '@/shared/api/httpClient';

export const fetchInstitution = (signal) => get('public/institution', undefined, signal);
