import { get } from '@/shared/api/httpClient';

export const fetchFeeStructures = (params, signal) => get('public/admissions/fee-structures', params, signal);
export const fetchScholarships = (signal) => get('public/scholarships', undefined, signal);
