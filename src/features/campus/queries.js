import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchBuildings } from './api';

export const useBuildings = (params = {}) => useQuery({ queryKey: ['public', 'buildings', params], queryFn: ({ signal }) => fetchBuildings(params, signal), placeholderData: keepPreviousData });
