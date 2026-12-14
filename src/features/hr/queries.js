import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import * as api from './api';

export const useVacancies = (params = {}) => useQuery({ queryKey: ['public', 'vacancies', params], queryFn: ({ signal }) => api.fetchVacancies(params, signal), placeholderData: keepPreviousData });
export const useVacancy = (slug) => useQuery({ queryKey: ['public', 'vacancy', slug], queryFn: ({ signal }) => api.fetchVacancy(slug, signal) });
export const useApplyForVacancy = () => useMutation({ mutationFn: api.applyForVacancy });
