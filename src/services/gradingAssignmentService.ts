import { apiDataClient } from "@/services/apiClient";
import { endpoints } from "@/services/endpoints";
import type { ApiResponse } from "@/types/api";

export interface GradingSystemOption {
  id: number;
  code: string;
  name: string;
}

export interface GradingVersionOption {
  id: number;
  gradingSystemId: number;
  versionNumber: number;
  status: string;
  effectiveFrom: string;
}

export interface AdmissionSessionOption {
  id: number;
  name: string;
  academicYear: string;
  sessionType: string;
}

export interface GradingAssignmentHistoryEntry {
  id: number;
  action: string;
  fromVersion: number | null;
  toVersion: number;
  reason: string | null;
  actorId: number | null;
  createdAt: string;
}

export interface ProgrammeGradingAssignment {
  id: number;
  programId: number;
  admissionSessionId: number | null;
  gradingSystemVersionId: number;
  version: number;
  endedAt: string | null;
  endedBy: number | null;
  createdBy: number | null;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string;
  admissionSession: AdmissionSessionOption | null;
  gradingSystemVersion: GradingVersionOption & {
    gradingSystem: GradingSystemOption;
  };
  history: GradingAssignmentHistoryEntry[];
}

export interface CreateGradingAssignmentInput {
  gradingSystemVersionId: number;
  admissionSessionId?: number;
}

export async function getProgrammeGradingAssignments(programId: number): Promise<ProgrammeGradingAssignment[]> {
  const response = await apiDataClient.get<ApiResponse<ProgrammeGradingAssignment[]>>(
    endpoints.admin.programmeGradingAssignments(programId),
    { params: { includeEnded: true } },
  );
  return response.data.data;
}

export async function getGradingSystemsForAssignment(): Promise<GradingSystemOption[]> {
  const response = await apiDataClient.get<ApiResponse<GradingSystemOption[]>>(endpoints.admin.gradingSystems);
  return response.data.data;
}

export async function getGradingVersionsForAssignment(systemId: number): Promise<GradingVersionOption[]> {
  const response = await apiDataClient.get<ApiResponse<GradingVersionOption[]>>(endpoints.admin.gradingSystemVersions(systemId));
  return response.data.data;
}

export async function getAdmissionSessionsForAssignment(): Promise<AdmissionSessionOption[]> {
  const response = await apiDataClient.get<ApiResponse<AdmissionSessionOption[]>>(endpoints.admin.admissionSessions);
  return response.data.data;
}

export async function createProgrammeGradingAssignment(programId: number, input: CreateGradingAssignmentInput): Promise<ProgrammeGradingAssignment> {
  const response = await apiDataClient.post<ApiResponse<ProgrammeGradingAssignment>>(
    endpoints.admin.programmeGradingAssignments(programId),
    input,
  );
  return response.data.data;
}

export async function endProgrammeGradingAssignment(
  assignmentId: number,
  input: { version: number; reason?: string },
): Promise<ProgrammeGradingAssignment> {
  const response = await apiDataClient.patch<ApiResponse<ProgrammeGradingAssignment>>(
    endpoints.admin.endProgrammeGradingAssignment(assignmentId),
    input,
  );
  return response.data.data;
}
