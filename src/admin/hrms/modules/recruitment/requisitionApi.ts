import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';

export type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: { total?: number; limit?: number; offset?: number } };

export type RequisitionStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'NEEDS_CORRECTION'
  | 'APPROVED'
  | 'REJECTED'
  | 'OPEN'
  | 'FILLED'
  | 'CLOSED'
  | 'CANCELLED';

export type RequisitionRecord = {
  id: number;
  requisitionNumber: string;
  designationId: number;
  gradeId: number | null;
  positionId: number | null;
  departmentId: number | null;
  academicUnitId: number | null;
  officeId: number | null;
  requestedPositions: number;
  employmentType: string;
  academicRank: string | null;
  requiredRank: string | null;
  requiredQualification: string | null;
  requiredExperience: string | null;
  requiredSkills: string | null;
  vacancyRequirements: string | null;
  jobResponsibilities: string | null;
  justification: string;
  disciplineGroup: string | null;
  preferredJoiningDate: string | null;
  applicationClosingDate: string | null;
  closesOn: string | null;
  remarks: string | null;
  status: RequisitionStatus;
  requestedBy: number | null;
  submittedAt?: string | null;
  staffingSnapshot: Record<string, unknown> | null;
  staffingWarnings: Array<Record<string, unknown>> | null;
  approvalChain: Array<{ stageNo: number; roleName: string; assignedUserId?: number | null }>;
  approvalCycle: number;
  approvalHistory: Array<{ id: number; approvalCycle: number; stageNo: number; roleName: string; approverId: number | null; approverName?: string | null; decision: string; remarks: string | null; decidedAt: string }>;
  createdAt: string;
  updatedAt: string;
};

export type ApprovalInboxRecord = RequisitionRecord & {
  departmentName: string | null;
  academicUnitName: string | null;
  officeName: string | null;
  designationName: string | null;
  positionName: string | null;
  gradeName: string | null;
  requestedByName: string | null;
  submittedByName: string | null;
  currentApprovalRole: string | null;
  currentApproverUserId: number | null;
  approvalBlockReason: string | null;
  approvalHistory: Array<{
    id: number;
    approvalCycle: number;
    stageNo: number;
    roleName: string;
    approverId: number | null;
    approverName: string | null;
    decision: string;
    remarks: string | null;
    decidedAt: string;
  }>;
  headcountSummary: {
    authorizedPositions: number;
    filledPositions: number;
    reservedPositions: number;
    availableVacancies: number;
    requestedPositions: number;
  };
};

export type ApprovalInboxTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'ALL' | 'BLOCKED';
export type ApprovalInboxResult = {
  items: ApprovalInboxRecord[];
  total: number;
  summary: { pending: number; approved: number; rejected: number; returned: number; blocked: number };
  limit: number;
  offset: number;
};

export type RequisitionInput = {
  designationId: number;
  gradeId?: number | null;
  positionId?: number | null;
  departmentId?: number | null;
  academicUnitId?: number | null;
  officeId?: number | null;
  requestedPositions: number;
  employmentType: 'PERMANENT' | 'TENURE_TRACK' | 'CONTRACT' | 'VISITING' | 'ADJUNCT' | 'PART_TIME' | 'PROBATION' | 'INTERN';
  academicRank?: string | null;
  requiredRank?: string | null;
  requiredQualification?: string | null;
  requiredExperience?: string | null;
  requiredSkills?: string | null;
  vacancyRequirements?: string | null;
  jobResponsibilities?: string | null;
  justification: string;
  disciplineGroup?: string | null;
  preferredJoiningDate?: string | null;
  applicationClosingDate?: string | null;
  closesOn?: string | null;
  remarks?: string | null;
};

export type OptionRecord = {
  id: number;
  name?: string;
  title?: string;
  code?: string;
  sanctionedHeadcount?: number;
  filledCount?: number;
  reservedCount?: number;
  availableHeadcount?: number;
};
export type ApprovalScopeType = 'UNIVERSITY' | 'DEPARTMENT' | 'ACADEMIC_UNIT' | 'DESIGNATION';
export type ApprovalChainStage = { stageNo: number; roleName: string };
export type ApprovalChainRecord = ApprovalChainStage & { id: number; scopeType: ApprovalScopeType; scopeId: number | null; isActive: boolean };

export async function listRequisitions(params: { search?: string; status?: RequisitionStatus; departmentId?: number; limit?: number; offset?: number } = {}) {
  const response = await apiDataClient.get<ApiEnvelope<RequisitionRecord[]>>(endpoints.admin.hrRequisitions, { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data;
}

export async function getRequisition(id: number) {
  const response = await apiDataClient.get<ApiEnvelope<RequisitionRecord>>(endpoints.admin.hrRequisitionDetail(id));
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function createRequisition(input: RequisitionInput) {
  const response = await apiDataClient.post<ApiEnvelope<RequisitionRecord>>(endpoints.admin.hrRequisitions, input);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function updateRequisition(id: number, input: Partial<RequisitionInput>) {
  const response = await apiDataClient.patch<ApiEnvelope<RequisitionRecord>>(endpoints.admin.hrRequisitionDetail(id), input);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function requisitionAction(id: number, action: 'submit' | 'resubmit' | 'approve' | 'reject' | 'return' | 'cancel' | 'open' | 'close' | 'fill', body?: Record<string, unknown>) {
  const paths = {
    submit: endpoints.admin.hrRequisitionSubmit,
    resubmit: endpoints.admin.hrRequisitionResubmit,
    approve: endpoints.admin.hrRequisitionApprove,
    reject: endpoints.admin.hrRequisitionReject,
    return: endpoints.admin.hrRequisitionReturn,
    cancel: endpoints.admin.hrRequisitionCancel,
    open: endpoints.admin.hrRequisitionOpen,
    close: endpoints.admin.hrRequisitionClose,
    fill: endpoints.admin.hrRequisitionFill,
  };
  const response = await apiDataClient.post<ApiEnvelope<RequisitionRecord>>(paths[action](id), body ?? {});
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listDepartments() {
  const response = await apiDataClient.get<ApiEnvelope<{ academicUnits: Array<{ departments?: OptionRecord[] }>; standaloneOffices?: OptionRecord[] }>>(endpoints.admin.hrOrgTree);
  if (!response.data.success) throw new Error(response.data.message);
  return (response.data.data.academicUnits ?? []).flatMap((unit) => unit.departments ?? []);
}

export async function listDropdown(endpoint: string): Promise<OptionRecord[]> {
  const response = await apiDataClient.get<ApiEnvelope<OptionRecord[]>>(endpoint);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listApprovalChains(params: { scopeType?: ApprovalScopeType; scopeId?: number } = {}) {
  const response = await apiDataClient.get<ApiEnvelope<ApprovalChainRecord[]>>(endpoints.admin.hrRequisitionApprovalChains, { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function saveApprovalChain(input: { scopeType: ApprovalScopeType; scopeId: number | null; stages: ApprovalChainStage[] }) {
  const response = await apiDataClient.put<ApiEnvelope<{ scopeType: ApprovalScopeType; scopeId: number | null; stages: ApprovalChainStage[] }>>(
    endpoints.admin.hrRequisitionApprovalChainConfig,
    input,
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listApprovalInbox(params: {
  tab: ApprovalInboxTab;
  search?: string;
  fromDate?: string;
  toDate?: string;
  limit?: number;
  offset?: number;
}) {
  const response = await apiDataClient.get<ApiEnvelope<ApprovalInboxResult>>(endpoints.admin.hrApprovalInbox, { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function getApprovalInboxItem(id: number) {
  const response = await apiDataClient.get<ApiEnvelope<ApprovalInboxRecord>>(endpoints.admin.hrApprovalInboxDetail(id));
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function retryApprovalRouting(id: number) {
  const response = await apiDataClient.post<ApiEnvelope<ApprovalInboxRecord>>(endpoints.admin.hrRetryApprovalRouting(id), {});
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}
