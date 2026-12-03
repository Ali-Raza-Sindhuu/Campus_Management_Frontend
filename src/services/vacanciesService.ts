import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { Vacancy } from '@/types/careers';

type ApiEnvelope<T> = { success: boolean; message: string; data: T };
type ApiVacancy = Omit<Vacancy, 'positionType' | 'employmentType'> & {
  positionType: string;
  employmentType: string;
};

const positionTypes: Vacancy['positionType'][] = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Visiting Faculty',
];

function mapVacancy(vacancy: ApiVacancy): Vacancy {
  const normalizedTitle = vacancy.positionType.toLowerCase();
  const positionType = positionTypes.find((position) => position.toLowerCase() === normalizedTitle)
    ?? (normalizedTitle.includes('visiting') ? 'Visiting Faculty'
      : normalizedTitle.includes('associate') ? 'Associate Professor'
        : normalizedTitle.includes('professor') ? 'Assistant Professor'
          : 'Lecturer');
  const normalizedEmployment = vacancy.employmentType.toUpperCase();
  const employmentType: Vacancy['employmentType'] = ['VISITING', 'ADJUNCT'].includes(normalizedEmployment)
    ? 'Visiting'
    : normalizedEmployment === 'PART_TIME'
      ? 'Part-time'
      : ['CONTRACT', 'PROBATION', 'INTERN'].includes(normalizedEmployment)
        ? 'Contract'
        : 'Full-time';
  return { ...vacancy, positionType, employmentType };
}

export async function getVacancies(): Promise<Vacancy[]> {
  const response = await apiDataClient.get<ApiEnvelope<ApiVacancy[]>>(apiEndpoints.hr.publicVacancies);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data.map(mapVacancy);
}

export async function getVacancyBySlug(slug: string): Promise<Vacancy | null> {
  try {
    const response = await apiDataClient.get<ApiEnvelope<ApiVacancy>>(apiEndpoints.hr.publicVacancy(slug));
    if (!response.data.success) throw new Error(response.data.message);
    return mapVacancy(response.data.data);
  } catch (error) {
    if (error instanceof Error && error.message === 'Vacancy not found or no longer accepting applications') return null;
    throw error;
  }
}
