import { keepPreviousData, useQuery } from '@tanstack/react-query';
import * as api from './api';

export const useFeeStructures = (params = {}) => useQuery({ queryKey: ['public', 'fee-structures', params], queryFn: ({ signal }) => api.fetchFeeStructures(params, signal), placeholderData: keepPreviousData });
export const useScholarships = () => useQuery({ queryKey: ['public', 'scholarships'], queryFn: ({ signal }) => api.fetchScholarships(signal) });
