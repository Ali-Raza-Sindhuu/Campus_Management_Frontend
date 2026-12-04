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
  CatalogPageList,
  CatalogPageRecord,
  ProgramOffering,
  MissingCatalogTargets,
} from '../types/catalog';

export interface PublicProgramFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  faculty?: string;
  degreeLevel?: string;
  intakeTerm?: string;
  duration?: string;
  sort?: 'name' | '-name';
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
): Promise<PublicCatalogPage<PublicProgramListItem>> {
  const response = await apiDataClient.get<
    ApiEnvelope<PublicProgramListItem[]> & { meta: Omit<PublicCatalogPage<unknown>, 'items'> }
  >(
    apiEndpoints.academic.catalog.programs,
    { params: filters },
  );
  return { items: response.data.data, ...response.data.meta };
}

export async function captureProgramLead(input: { name: string; email: string; message: string; programId: number; intakeId: number }): Promise<{ reference: string; status: string }> {
  const response = await apiDataClient.post<ApiEnvelope<{ reference: string; status: string }>>(
    apiEndpoints.academic.catalog.programLeads,
    input,
  );
  return response.data.data;
}

export async function listProgramOfferings(filters: { status?: string } = {}): Promise<ProgramOffering[]> {
  const response = await apiDataClient.get<ApiEnvelope<ProgramOffering[]>>(
    apiEndpoints.academic.catalog.programOfferings,
    { params: filters },
  );
  return response.data.data;
}

export async function saveProgramOffering(input: {
  programId: number;
  intakeSemesterId: number;
  seats: number;
  applicationOpenDate: string;
  applicationCloseDate: string;
  feeAmount?: number | null;
  mode?: string;
  eligibilityText?: string | null;
}): Promise<ProgramOffering> {
  const response = await apiDataClient.post<ApiEnvelope<ProgramOffering>>(
    apiEndpoints.academic.catalog.programOfferings,
    input,
  );
  return response.data.data;
}

export async function transitionProgramOffering(id: number, status: ProgramOffering['status']): Promise<ProgramOffering> {
  const response = await apiDataClient.post<ApiEnvelope<ProgramOffering>>(
    apiEndpoints.academic.catalog.programOfferingTransition(id),
    { status },
  );
  return response.data.data;
}

export async function getProgramOfferingEvents(id: number): Promise<Array<Record<string, unknown>>> {
  const response = await apiDataClient.get<ApiEnvelope<Array<Record<string, unknown>>>>(
    apiEndpoints.academic.catalog.programOfferingEvents(id),
  );
  return response.data.data;
}

export async function listCatalogPages(filters: { page?: number; pageSize?: number; search?: string; targetType?: 'PROGRAM' | 'COURSE'; status?: string } = {}): Promise<CatalogPageList<CatalogPageRecord>> {
  const response = await apiDataClient.get<
    ApiEnvelope<CatalogPageRecord[]> & { meta: Omit<CatalogPageList<unknown>, 'rows'> }
  >(apiEndpoints.academic.catalog.catalogPages, { params: filters });
  return { rows: response.data.data, ...response.data.meta };
}

export async function getMissingCatalogTargets(): Promise<MissingCatalogTargets> {
  const response = await apiDataClient.get<ApiEnvelope<MissingCatalogTargets>>(
    apiEndpoints.academic.catalog.catalogPagesMissing,
  );
  return response.data.data;
}

export async function getCatalogPage(id: number): Promise<CatalogPageRecord> {
  const response = await apiDataClient.get<ApiEnvelope<CatalogPageRecord>>(apiEndpoints.academic.catalog.catalogPage(id));
  return response.data.data;
}

export async function saveCatalogPage(input: Partial<CatalogPageRecord> & { targetType?: 'PROGRAM' | 'COURSE'; targetId?: number }, id?: number): Promise<CatalogPageRecord> {
  const response = id
    ? await apiDataClient.patch<ApiEnvelope<CatalogPageRecord>>(apiEndpoints.academic.catalog.catalogPage(id), input)
    : await apiDataClient.post<ApiEnvelope<CatalogPageRecord>>(apiEndpoints.academic.catalog.catalogPages, input);
  return response.data.data;
}

export async function getCatalogPagePreview(id: number): Promise<Record<string, unknown>> {
  const response = await apiDataClient.get<ApiEnvelope<Record<string, unknown>>>(apiEndpoints.academic.catalog.catalogPagePreview(id));
  return response.data.data;
}

export async function uploadCatalogPageBanner(id: number, file: File): Promise<CatalogPageRecord> {
  const body = new FormData();
  body.append('file', file);
  const response = await apiDataClient.post<ApiEnvelope<CatalogPageRecord>>(apiEndpoints.academic.catalog.catalogPageBanner(id), body);
  return response.data.data;
}

export async function deleteCatalogPageBanner(id: number): Promise<void> {
  await apiDataClient.delete(apiEndpoints.academic.catalog.catalogPageBanner(id));
}

export async function catalogPageAction(id: number, action: 'publish' | 'unpublish' | 'archive'): Promise<CatalogPageRecord> {
  const path = action === 'publish'
    ? apiEndpoints.academic.catalog.catalogPagePublish(id)
    : action === 'unpublish'
      ? apiEndpoints.academic.catalog.catalogPageUnpublish(id)
      : apiEndpoints.academic.catalog.catalogPageArchive(id);
  const response = await apiDataClient.post<ApiEnvelope<CatalogPageRecord>>(path, {});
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
