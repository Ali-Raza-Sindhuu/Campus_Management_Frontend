import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';

export type StructureKind = 'institution' | 'faculties' | 'departments' | 'degreeTypes' | 'degrees' | 'programmes' | 'academicYears' | 'semesters' | 'calendarWindows' | 'rooms' | 'cohorts' | 'admissionSessions' | 'sections';
export type StructureRecord = Record<string, unknown> & { id?: number | string };
type Envelope<T> = { success: boolean; message: string; data: T; meta?: { page?: number; pageSize?: number; total?: number; limit?: number; offset?: number } };
export type ResourcePage = { rows: StructureRecord[]; total: number };
export type AcademicWindow = { open: boolean; startsAt: string | null; endsAt: string | null };
const pageSize = 25;

const defaultSort: Partial<Record<StructureKind, string>> = {
  faculties: 'name',
  departments: 'name',
  degreeTypes: 'name',
  degrees: 'name',
  programmes: 'name',
  academicYears: '-startDate',
  semesters: 'startDate',
  calendarWindows: 'startsAt',
  rooms: 'block',
  cohorts: 'code',
  admissionSessions: '-applicationStartDate',
  sections: 'sectionCode',
};

function endpoint(kind: StructureKind): string {
  const map: Record<StructureKind, string> = {
    institution: endpoints.admin.institutionProfile, faculties: endpoints.admin.academicUnits, departments: endpoints.admin.academicDepartments,
    degreeTypes: endpoints.admin.degreeTypes, degrees: endpoints.admin.academicDegrees, programmes: endpoints.admin.academicPrograms,
    academicYears: endpoints.admin.academicYears, semesters: endpoints.admin.semesters, calendarWindows: endpoints.admin.calendarEvents,
    rooms: endpoints.admin.academicRooms, cohorts: endpoints.admin.programmeCohorts, admissionSessions: endpoints.admin.admissionSessions,
    sections: apiEndpoints.academic.teaching.allSections,
  };
  return map[kind];
}

function listParams(kind: StructureKind, page: number, search: string): Record<string, number | string> {
  const params: Record<string, number | string> = {};
  if (kind !== 'institution' && kind !== 'sections') {
    params.page = page;
    params.pageSize = pageSize;
    params.sort = defaultSort[kind] ?? 'name';
    if (search.trim()) params.q = search.trim();
  }
  if (kind === 'faculties') params.unitType = 'FACULTY';
  if (kind === 'sections') {
    params.page = page;
    params.pageSize = pageSize;
    params.sort = defaultSort[kind] ?? 'sectionCode';
    if (search.trim()) params.q = search.trim();
  }
  return params;
}

async function load(kind: StructureKind, page: number, search: string): Promise<ResourcePage> {
  const response = await apiDataClient.get<Envelope<StructureRecord[] | StructureRecord | null>>(endpoint(kind), { params: listParams(kind, page, search) });
  const data = response.data.data;
  if (kind === 'institution') return { rows: data && !Array.isArray(data) ? [data] : [], total: data && !Array.isArray(data) ? 1 : 0 };
  const rows = Array.isArray(data) ? data : [];
  return { rows, total: response.data.meta?.total ?? rows.length };
}

export function useAcademicStructureResources(kind: StructureKind, page: number, search: string) {
  return useQuery({ queryKey: ['academic-structure', kind, page, search], queryFn: () => load(kind, page, search), retry: false });
}

export function useAcademicStructureMutation(kind: StructureKind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number | string; values: StructureRecord }) => {
      if (kind === 'institution') return (await apiDataClient.put<Envelope<StructureRecord>>(endpoint(kind), values)).data.data;
      if (kind === 'semesters') {
        const { academicYearId, ...semester } = values;
        if (id != null) {
          const termId = Number(id);
          if (!Number.isSafeInteger(termId) || termId <= 0) throw new Error('Select a valid term before updating it.');
          return (await apiDataClient.patch<Envelope<StructureRecord>>(apiEndpoints.academic.calendar.term(termId), semester)).data.data;
        }
        const yearId = Number(academicYearId);
        if (!Number.isSafeInteger(yearId) || yearId <= 0) throw new Error('Select a valid academic year before creating a semester.');
        return (await apiDataClient.post<Envelope<StructureRecord>>(endpoints.admin.academicYearSemesters(yearId), semester)).data.data;
      }
      if (id != null) return (await apiDataClient.patch<Envelope<StructureRecord>>(apiEndpoints.academic.structure.resourceItem(kind, id, endpoint(kind)), values)).data.data;
      return (await apiDataClient.post<Envelope<StructureRecord>>(endpoint(kind), values)).data.data;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['academic-structure', kind] }),
  });
}

export function useAcademicStructureDelete(kind: StructureKind) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: number | string) => apiDataClient.delete(apiEndpoints.academic.structure.resourceItem(kind, id, endpoint(kind))), onSuccess: () => client.invalidateQueries({ queryKey: ['academic-structure', kind] }) });
}

export function useCurrentAcademicWindows(semesterId: string) {
  return useQuery({ queryKey: ['academic-windows-current', semesterId], queryFn: async () => (await apiDataClient.get<Envelope<Record<string, AcademicWindow>>>(apiEndpoints.academic.calendar.currentWindows, { params: { semesterId } })).data.data, enabled: Boolean(semesterId), retry: false });
}
