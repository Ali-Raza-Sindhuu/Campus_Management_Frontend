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

export async function getModuleWorkspace(key: ModuleWorkspaceKey): Promise<ModuleWorkspacePayload> {
  const response = await apiDataClient.get<ApiResponse<ModuleWorkspacePayload>>(`v1/admin/module-workspaces/${key}`);
  return response.data.data;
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
  return response.data.data;
}
