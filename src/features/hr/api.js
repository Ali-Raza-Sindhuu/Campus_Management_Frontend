import { get, request } from '@/shared/api/httpClient';

export const fetchVacancies = (params, signal) => get('public/careers/vacancies', params, signal);
export const fetchVacancy = (slug, signal) => get(`public/careers/vacancies/${encodeURIComponent(slug)}`, undefined, signal);
/** formData must contain the CV under the "cv" key. */
export const applyForVacancy = ({ slug, formData }) => request(`public/careers/vacancies/${encodeURIComponent(slug)}/applications`, { method: 'POST', body: formData });
