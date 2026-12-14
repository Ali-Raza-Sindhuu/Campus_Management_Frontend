import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchCatalogue } from './api';

export const useCatalogueSearch = (params) => useQuery({ queryKey: ['public', 'library', params], queryFn: ({ signal }) => searchCatalogue(params, signal), placeholderData: keepPreviousData });
