/*
 * Data access for vacancies. Today it reads demonstration data.
 * To connect a recruitment API later, change these functions only; the hooks
 * and pages consume them through TanStack Query and need no changes.
 */
import { vacancies as demoVacancies } from '@/data/vacancies';
import type { Vacancy } from '@/types/careers';

export async function getVacancies(): Promise<Vacancy[]> {
  return demoVacancies.map((vacancy) => ({ ...vacancy }));
}

export async function getVacancyBySlug(slug: string): Promise<Vacancy | null> {
  const found = demoVacancies.find((vacancy) => vacancy.slug === slug);
  return found ? { ...found } : null;
}
