import { apiDataClient } from '@/services/apiClient';
import type { RootState } from '@/apps/campus-erp/store';

export type ModuleWorkspaceKey = 'academic' | 'sis';
export type ModuleWorkspaceState = Partial<Pick<
  RootState,
  | 'erp'
  | 'org'
  | 'batches'
  | 'degrees'
  | 'programMaster'
  | 'sections'
  | 'institution'
  | 'academicSessions'
  | 'grading'
  | 'timetable'
  | 'sis'
  | 'sisRecords'
  | 'sisEnrollment'
  | 'sisAcademicRecords'
  | 'sisProgression'
  | 'sisAttendance'
  | 'sisOperations'
>>;

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface ModuleWorkspacePayload {
  data: ModuleWorkspaceState;
  revision: number;
}

function normalizeWorkspaceData(value: unknown): ModuleWorkspaceState {
  let data = value;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data) as unknown;
    } catch {
      throw new Error('The Academic workspace returned invalid JSON data.');
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('The Academic workspace response must contain an object.');
  }
  return data as ModuleWorkspaceState;
}

export async function getModuleWorkspace(key: ModuleWorkspaceKey): Promise<ModuleWorkspacePayload> {
  const response = await apiDataClient.get<ApiResponse<ModuleWorkspacePayload>>(`v1/admin/module-workspaces/${key}`);
  const payload = response.data.data;
  return { ...payload, data: normalizeWorkspaceData(payload.data) };
}

export async function saveModuleWorkspace(
  key: ModuleWorkspaceKey,
  revision: number,
  data: ModuleWorkspaceState,
): Promise<ModuleWorkspacePayload> {
  const response = await apiDataClient.put<ApiResponse<ModuleWorkspacePayload>>(
    `v1/admin/module-workspaces/${key}`,
    { revision, data },
  );
  const payload = response.data.data;
  return { ...payload, data: normalizeWorkspaceData(payload.data) };
}
