import { useQuery } from '@tanstack/react-query';
import { fetchInstitution } from './api';

export const useInstitution = () => useQuery({ queryKey: ['public', 'institution'], queryFn: ({ signal }) => fetchInstitution(signal), staleTime: 30 * 60_000 });
