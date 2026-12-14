import { get } from '@/shared/api/httpClient';

export const fetchBuildings = (params, signal) => get('public/campus/buildings', params, signal);
