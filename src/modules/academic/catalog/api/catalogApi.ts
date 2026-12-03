import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';
import type {
  PublicCatalogPage,
  PublicProgramDetail,
  PublicProgramListItem,
  PublicProgramResult,
  PublicShortCourse,
  PublicShortCourseResult,
} from '../types/catalog';

export interface PublicProgramFilters {
  search?: string;
  faculty?: string;
  degreeLevel?: string;
  intakeTerm?: string;
}

export interface PublicShortCourseFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: number;
  departmentId?: number;
}

export async function getPublicProgramCatalog(
  filters: PublicProgramFilters = {},
): Promise<PublicProgramListItem[]> {
  const response = await apiDataClient.get<ApiEnvelope<PublicProgramListItem[]>>(
    apiEndpoints.academic.catalog.programs,
    { params: filters },
  );
  return response.data.data;
}

export async function getPublicProgramBySlug(slug: string): Promise<PublicProgramResult> {
  const response = await apiDataClient.get<ApiEnvelope<PublicProgramResult>>(
    apiEndpoints.academic.catalog.programBySlug(slug),
  );
  return response.data.data;
}

export async function getPublicShortCourseCatalog(
  filters: PublicShortCourseFilters = {},
): Promise<PublicCatalogPage<PublicShortCourse>> {
  const response = await apiDataClient.get<
    ApiEnvelope<PublicShortCourse[]> & { meta: Omit<PublicCatalogPage<unknown>, 'items'> }
  >(
    apiEndpoints.academic.catalog.shortCourses,
    { params: filters },
  );
  return {
    items: response.data.data,
    ...response.data.meta,
  };
}

export async function getPublicShortCourseBySlug(slug: string): Promise<PublicShortCourseResult> {
  const response = await apiDataClient.get<ApiEnvelope<PublicShortCourseResult>>(
    apiEndpoints.academic.catalog.shortCourseBySlug(slug),
  );
  return response.data.data;
}
