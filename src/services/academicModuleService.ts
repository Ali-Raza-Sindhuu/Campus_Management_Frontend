import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { AcademicDashboardData, AcademicEnvelope, AcademicListResponse, AcademicRecord } from '@/types/academicModule';

export type AcademicQueryValue = string | number | boolean;

export interface AcademicListQuery {
  page: number;
  pageSize: number;
  search: string;
  status?: string;
  sort?: string;
  filters?: Record<string, AcademicQueryValue>;
}

export interface AcademicResourceApiOptions {
  endpoint?: string;
  searchParam?: string;
  statusParam?: string;
  statusValues?: Record<string, AcademicQueryValue>;
  fixedParams?: Record<string, AcademicQueryValue>;
  clientSideProcessing?: boolean;
}

export interface AcademicPageMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface AcademicResourcePage<T> {
  items: T[];
  meta: AcademicPageMeta;
}

export interface AcademicTermOption {
  id: number;
  label: string;
  isCurrent: boolean;
}

export interface AcademicArchiveRequest {
  method: 'post' | 'patch' | 'delete';
  path: (resource: string, id: number) => string;
  body?: unknown;
}

export interface AcademicLookupOption {
  id: number;
  label: string;
}

export interface ActiveDegreeLevelRule {
  minCgpa: number | null;
  defaultDurationSemesters: number;
  defaultMaxDurationSemesters: number;
  defaultTotalCreditHours: number;
}

function resourceEndpoint(resource: string, options?: AcademicResourceApiOptions): string {
  return options?.endpoint ?? endpoints.admin.academicResource(encodeURIComponent(resource));
}

export async function listAcademicRecords<T extends AcademicRecord>(
  resource: string,
  query: AcademicListQuery,
  options?: AcademicResourceApiOptions,
): Promise<AcademicResourcePage<T>> {
  const params: Record<string, AcademicQueryValue> = {
    ...options?.fixedParams,
    page: query.page,
    pageSize: query.pageSize,
  };
  const search = query.search.trim();
  if (search) params[options?.searchParam ?? 'search'] = search;
  if (query.status && options?.statusParam) {
    params[options.statusParam] = options.statusValues?.[query.status] ?? query.status;
  }
  if (query.sort) params.sort = query.sort;
  Object.assign(params, query.filters);

  type ListData = T[] | { items: T[]; meta?: Partial<AcademicPageMeta> };
  const response = await apiDataClient.get<AcademicEnvelope<ListData> & { meta?: Partial<AcademicPageMeta> }>(
    resourceEndpoint(resource, options),
    { params },
  );
  const data = response.data.data;
  const isPage = !Array.isArray(data) && typeof data === 'object' && data !== null && Array.isArray(data.items);
  if (!Array.isArray(data) && !isPage) {
    throw new TypeError('Academic list response must contain an array or an items array.');
  }
  const items = isPage ? data.items : data as T[];
  if (options?.clientSideProcessing && Array.isArray(data)) {
    let filtered = [...items];
    const search = query.search.trim().toLocaleLowerCase();
    if (search) filtered = filtered.filter((item) => JSON.stringify(item).toLocaleLowerCase().includes(search));
    for (const [key, value] of Object.entries(query.filters ?? {})) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLocaleLowerCase()}`);
      filtered = filtered.filter((item) => {
        const row = item as Record<string, unknown>;
        const actual = row[key] ?? row[snakeKey];
        return String(actual ?? '') === String(value);
      });
    }
    if (query.status && options.statusParam) {
      const expected = options.statusValues?.[query.status] ?? query.status;
      filtered = filtered.filter((item) => {
        const row = item as Record<string, unknown>;
        const actual = row[options.statusParam as string];
        return String(actual ?? '') === String(expected);
      });
    }
    if (query.sort) {
      const descending = query.sort.startsWith('-');
      const key = descending ? query.sort.slice(1) : query.sort;
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLocaleLowerCase()}`);
      filtered.sort((left, right) => {
        const a = (left as Record<string, unknown>)[key] ?? (left as Record<string, unknown>)[snakeKey];
        const b = (right as Record<string, unknown>)[key] ?? (right as Record<string, unknown>)[snakeKey];
        const comparison = typeof a === 'number' && typeof b === 'number'
          ? a - b
          : String(a ?? '').localeCompare(String(b ?? ''));
        return descending ? -comparison : comparison;
      });
    }
    const total = filtered.length;
    const start = (query.page - 1) * query.pageSize;
    return {
      items: filtered.slice(start, start + query.pageSize),
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  }
  const responseMeta = isPage ? data.meta : response.data.meta;
  return {
    items,
    meta: {
      page: responseMeta?.page ?? query.page,
      pageSize: responseMeta?.pageSize ?? query.pageSize,
      total: responseMeta?.total ?? items.length,
    },
  };
}

export async function getAcademicRecordById<T>(
  resource: string,
  id: number,
  options?: AcademicResourceApiOptions,
): Promise<T> {
  const response = await apiDataClient.get<AcademicEnvelope<T>>(apiEndpoints.academic.structure.resourceItem(resource, id, resourceEndpoint(resource, options)));
  return response.data.data;
}

export async function createAcademicRecord<T, TPayload>(
  resource: string,
  payload: TPayload,
  options?: AcademicResourceApiOptions,
): Promise<T> {
  const response = await apiDataClient.post<AcademicEnvelope<T>>(resourceEndpoint(resource, options), payload);
  return response.data.data;
}

export async function updateAcademicRecord<T, TPayload>(
  resource: string,
  id: number,
  payload: TPayload,
  options?: AcademicResourceApiOptions,
): Promise<T> {
  const response = await apiDataClient.patch<AcademicEnvelope<T>>(apiEndpoints.academic.structure.resourceItem(resource, id, resourceEndpoint(resource, options)), payload);
  return response.data.data;
}

export async function archiveAcademicRecord<T>(
  resource: string,
  id: number,
  request: AcademicArchiveRequest,
): Promise<T> {
  const path = request.path(resource, id);
  const response = request.method === 'patch'
    ? await apiDataClient.patch<AcademicEnvelope<T>>(path, request.body)
    : request.method === 'delete'
      ? await apiDataClient.delete<AcademicEnvelope<T>>(path)
      : await apiDataClient.post<AcademicEnvelope<T>>(path, request.body);
  return response.data.data;
}

export async function removeAcademicRecord(
  resource: string,
  id: number,
  options?: AcademicResourceApiOptions,
): Promise<void> {
  await apiDataClient.delete(apiEndpoints.academic.structure.resourceItem(resource, id, resourceEndpoint(resource, options)));
}

export async function academicRecordAction<T, TBody = unknown>(
  resource: string,
  id: number,
  actionName: string,
  body?: TBody,
  options?: AcademicResourceApiOptions,
): Promise<T> {
  const response = await apiDataClient.post<AcademicEnvelope<T>>(
    `${resourceEndpoint(resource, options)}/${id}/${encodeURIComponent(actionName)}`,
    body,
  );
  return response.data.data;
}

export async function getAcademicDashboard(): Promise<AcademicDashboardData> {
  const response = await apiDataClient.get<AcademicEnvelope<AcademicDashboardData>>(endpoints.admin.academicDashboard);
  return response.data.data;
}

export async function getAcademicSidebarBadges(): Promise<Record<string, number>> {
  const response = await apiDataClient.get<AcademicEnvelope<Record<string, number>>>(endpoints.admin.academicSidebarBadges);
  return response.data.data;
}

export async function getAcademicResource(resource: string, params: { page: number; pageSize: number; search?: string; status?: string }): Promise<AcademicListResponse<AcademicRecord>['data']> {
  return listAcademicRecords(resource, {
    page: params.page,
    pageSize: params.pageSize,
    search: params.search ?? '',
    status: params.status,
  }, { searchParam: resource === 'courses' ? 'q' : 'search', statusParam: 'status' });
}

export async function listAcademicAdvisorApprovals(page: number, pageSize: number): Promise<AcademicResourcePage<AcademicRecord>> {
  return listAcademicRecords('advisor-approvals', { page, pageSize, search: '' }, {
    endpoint: apiEndpoints.academic.registration.advisorApprovals,
  });
}

export async function decideAcademicAdvisorApproval(
  requestId: number,
  decision: 'approve' | 'reject',
  note: string,
): Promise<void> {
  await apiDataClient.post<AcademicEnvelope<unknown>>(
    `${apiEndpoints.academic.registration.advisorApprovals}/${requestId}/decide`,
    { decision, note },
  );
}

export async function getAllAcademicResources(resource: string, search = ''): Promise<AcademicRecord[]> {
  const pageSize = 100;
  const first = await getAcademicResource(resource, { page: 1, pageSize, search });
  const records = [...first.items];
  for (let page = 2; records.length < first.meta.total; page += 1) {
    const result = await getAcademicResource(resource, { page, pageSize, search });
    if (!result.items.length) break;
    records.push(...result.items);
  }
  return records;
}

export async function getAcademicProgramCurricula(programId: number): Promise<AcademicRecord[]> {
  const response = await apiDataClient.get<AcademicEnvelope<AcademicRecord[]>>(endpoints.admin.academicProgramCurricula(programId));
  return response.data.data;
}

export async function getAcademicProgramCountForDepartment(departmentId: number): Promise<number> {
  const result = await listAcademicRecords<AcademicRecord>('programs', {
    page: 1,
    pageSize: 1,
    search: '',
    filters: { departmentId },
  }, { endpoint: endpoints.admin.academicStructurePrograms });
  return result.meta.total;
}

export async function getAcademicProgramOfferings(programId: number): Promise<AcademicRecord[]> {
  const response = await apiDataClient.get<AcademicEnvelope<AcademicRecord[]>>(
    endpoints.admin.academicProgramOfferings,
    { params: { programId } },
  );
  return response.data.data;
}

export async function getAcademicLookup(resource: string): Promise<AcademicLookupOption[]> {
  const response = await apiDataClient.get<AcademicEnvelope<AcademicLookupOption[]>>(endpoints.admin.academicLookup(resource));
  return response.data.data;
}

async function getAllRecords<T extends AcademicRecord>(
  resource: string,
  options: AcademicResourceApiOptions,
  filters?: Record<string, AcademicQueryValue>,
): Promise<T[]> {
  const pageSize = 100;
  const records: T[] = [];
  let total = Number.MAX_SAFE_INTEGER;
  for (let page = 1; records.length < total; page += 1) {
    const result = await listAcademicRecords<T>(resource, { page, pageSize, search: '', filters }, options);
    records.push(...result.items);
    total = result.meta.total;
    if (!result.items.length) break;
  }
  return records;
}

interface NamedAcademicRecord extends AcademicRecord {
  code: string;
  name: string;
}

export async function getActiveFacultyLookupOptions(): Promise<AcademicLookupOption[]> {
  const records = await getAllRecords<NamedAcademicRecord>('faculties', {
    endpoint: endpoints.admin.academicUnits,
    searchParam: 'q',
    fixedParams: { unitType: 'FACULTY', isActive: true },
  });
  return records.map((record) => ({ id: record.id, label: `${record.code} — ${record.name}` }));
}

export async function getActiveDepartmentLookupOptions(): Promise<AcademicLookupOption[]> {
  const records = await getAllRecords<NamedAcademicRecord>('departments', {
    endpoint: endpoints.admin.academicDepartments,
    searchParam: 'q',
    fixedParams: { isActive: true },
  });
  return records.map((record) => ({ id: record.id, label: `${record.code} — ${record.name}` }));
}

interface ProgramLookupRecord extends NamedAcademicRecord {
  isActive: boolean;
  programmeStatus: string;
}

export async function getActiveProgramLookupOptions(): Promise<AcademicLookupOption[]> {
  const records = await getAllRecords<ProgramLookupRecord>('programs', {
    endpoint: endpoints.admin.academicStructurePrograms,
    searchParam: 'q',
    fixedParams: { isActive: true, programmeStatus: 'ACTIVE' },
  });
  return records.map((record) => ({ id: record.id, label: `${record.code} — ${record.name}` }));
}

interface DegreeLookupRecord extends AcademicRecord {
  abbreviation: string;
  name: string;
  degreeTypeId: number | null;
  degreeType?: { id: number; name: string; awardLevel: string | null } | null;
}

const degreeApiOptions: AcademicResourceApiOptions = {
  endpoint: endpoints.admin.academicDegrees,
  searchParam: 'q',
};

async function getAcademicDegrees(): Promise<DegreeLookupRecord[]> {
  return getAllRecords<DegreeLookupRecord>('degrees', degreeApiOptions);
}

export async function getAcademicDegreeLookupOptions(): Promise<AcademicLookupOption[]> {
  const records = await getAcademicDegrees();
  return records.map((record) => ({
    id: record.id,
    label: `${record.degreeType?.name ?? record.degreeType?.awardLevel ?? 'Degree'} — ${record.abbreviation} · ${record.name}`,
  }));
}

interface DegreeLevelLookupRecord extends AcademicRecord {
  code: string;
  name: string;
}

export async function getActiveDegreeLevelLookupOptions(): Promise<AcademicLookupOption[]> {
  const response = await apiDataClient.get<AcademicEnvelope<DegreeLevelLookupRecord[]>>(
    endpoints.admin.academicDegreeLevels,
  );
  return response.data.data.map((level) => ({
    id: level.id,
    label: `${level.code} — ${level.name}`,
  }));
}

export async function getActiveDegreeLevelRule(degreeLevelId: number): Promise<ActiveDegreeLevelRule> {
  const response = await apiDataClient.get<AcademicEnvelope<ActiveDegreeLevelRule>>(
    endpoints.admin.academicDegreeLevelActiveRule(degreeLevelId),
  );
  return response.data.data;
}

interface ProgrammeStructureRuleRecord extends AcademicRecord {
  degreeTypeId: number;
  status: string;
  effectiveFrom: string;
  effectiveUntil: string | null;
  minimumGraduationCgpa: number | null;
}

export async function getMinimumGraduationCgpaForDegree(degreeId: number): Promise<number | null> {
  const degree = (await getAcademicDegrees()).find((record) => record.id === degreeId);
  const degreeTypeId = degree?.degreeType?.id ?? degree?.degreeTypeId;
  if (!degreeTypeId) return null;
  const response = await apiDataClient.get<AcademicEnvelope<ProgrammeStructureRuleRecord[]>>(
    endpoints.admin.programmeStructureRules,
    { params: { degreeTypeId, status: 'PUBLISHED' } },
  );
  const today = new Date().toISOString().slice(0, 10);
  const currentRule = response.data.data
    .filter((rule) => rule.status === 'PUBLISHED' && rule.effectiveFrom <= today && (!rule.effectiveUntil || rule.effectiveUntil >= today))
    .sort((left, right) => right.effectiveFrom.localeCompare(left.effectiveFrom))[0];
  return currentRule?.minimumGraduationCgpa ?? null;
}

export async function getAcademicTermsForSelector(): Promise<AcademicTermOption[]> {
  const [lookup, terms] = await Promise.all([
    getAcademicLookup('terms'),
    getAcademicResource('terms', { page: 1, pageSize: 100 }),
  ]);
  const labels = new Map(lookup.map((term) => [term.id, term.label]));
  return terms.items.map((term) => {
    const name = labels.get(term.id) ?? (typeof term.name === 'string' ? term.name : `Term ${term.id}`);
    const sequence = typeof term.sequence_number === 'number' ? term.sequence_number : null;
    const label = sequence === null ? name : `${name} (Term ${sequence})`;
    const currentValue = term.is_current;
    return {
      id: term.id,
      label,
      isCurrent: currentValue === true || currentValue === 1 || currentValue === '1',
    };
  });
}
