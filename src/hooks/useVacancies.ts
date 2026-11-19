import { useQuery } from '@tanstack/react-query';
import { getVacancies, getVacancyBySlug } from '@/services/vacanciesService';
import { queryKeys } from './queryKeys';

const vacanciesQueryKey = queryKeys.vacancies;

export function useVacancies() {
  return useQuery({
    queryKey: vacanciesQueryKey,
    queryFn: getVacancies,
  });
}

export function useVacancy(slug: string) {
  return useQuery({
    queryKey: [...vacanciesQueryKey, slug],
    queryFn: () => getVacancyBySlug(slug),
    enabled: slug.length > 0,
  });
}
