import { apiDataClient } from '@/services/apiClient';

type Envelope<T> = { success: boolean; message: string; data: T; meta?: { total: number; limit: number; offset: number } };

export type CandidateRecord = {
  id: number;
  applicationNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  requisitionId: number;
  status: string;
  eligibilityResult: { overall?: string; criteria?: Array<{ criterion: string; status: string; message: string }> } | null;
  createdAt: string;
};

export type InterviewRoundRecord = {
  id: number;
  candidateId: number;
  roundNo: number;
  roundType: 'INTERVIEW' | 'RESEARCH_SEMINAR' | 'TEACHING_DEMONSTRATION';
  scheduledAt: string;
  mode: 'IN_PERSON' | 'ONLINE' | 'HYBRID';
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
};

export type OfferRecord = {
  id: number;
  candidateId: number;
  designationId: number;
  gradeId: number | null;
  startDate: string;
  expiresOn: string;
  proposedSalary: number | null;
  status: string;
  createdAt?: string;
  approvedAt?: string | null;
  issuedAt?: string | null;
  decisionAt?: string | null;
  approvalRemarks?: string | null;
  decisionRemarks?: string | null;
};
export type CandidateDetail = CandidateRecord & {
  requisition: {
    designationId: number;
    gradeId: number | null;
    academicRank: string | null;
  };
};
export type CandidateOnboardingTask = {
  id: number;
  candidateId: number;
  task: string;
  ownerRole: string;
  dueDate: string | null;
  isRequired: boolean;
  status: 'PENDING' | 'DONE' | 'WAIVED';
  completionRemarks: string | null;
};
export type OnboardingTemplateOption = { id: number; code: string; name: string };
export type EmployeeOption = { id: number; fullName: string; employeeNumber: string };

export async function listCandidates(params: { search?: string; status?: string; requisitionId?: number } = {}) {
  const response = await apiDataClient.get<Envelope<CandidateRecord[]>>('/admin/hr/recruitment/candidates', { params: { limit: 200, ...params } });
  if (!response.data.success) throw new Error(response.data.message);
  return { rows: response.data.data, total: response.data.meta?.total ?? response.data.data.length };
}

export async function listEmployees() {
  const response = await apiDataClient.get<Envelope<EmployeeOption[]>>('/admin/hr/employees', { params: { limit: 200 } });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function updateCandidateStatus(id: number, status: string, reason?: string) {
  const response = await apiDataClient.patch<Envelope<CandidateRecord>>(
    `/admin/hr/recruitment/candidates/${id}/status`,
    { status, reason },
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function getCandidate(id: number) {
  const response = await apiDataClient.get<Envelope<CandidateDetail>>(`/admin/hr/recruitment/candidates/${id}`);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function screenCandidate(id: number) {
  const response = await apiDataClient.post<Envelope<{ overall: string; criteria: Array<{ criterion: string; status: string; message: string }> }>>(
    `/admin/hr/recruitment/candidates/${id}/eligibility-screen`,
    {},
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listInterviewRounds(params: { candidateId?: number } = {}) {
  const response = await apiDataClient.get<Envelope<InterviewRoundRecord[]>>('/admin/hr/recruitment/interview-rounds', { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function scheduleInterview(input: {
  candidateId: number;
  roundType: InterviewRoundRecord['roundType'];
  scheduledAt: string;
  mode: InterviewRoundRecord['mode'];
  location?: string;
  meetingUrl?: string;
  panelistEmployeeIds: number[];
}) {
  const { candidateId, ...body } = input;
  const response = await apiDataClient.post<Envelope<InterviewRoundRecord>>(
    `/admin/hr/recruitment/candidates/${candidateId}/interviews`,
    body,
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function submitAssessmentScore(input: {
  roundId: number;
  criteria: Record<string, number>;
  recommendation: 'STRONG_HIRE' | 'HIRE' | 'RESERVE' | 'REJECT';
  notes?: string;
}) {
  const { roundId, ...body } = input;
  const response = await apiDataClient.post<Envelope<Record<string, unknown>>>(`/admin/hr/recruitment/interview-rounds/${roundId}/score`, body);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function completeAssessmentRound(roundId: number, remarks?: string) {
  const response = await apiDataClient.post<Envelope<InterviewRoundRecord>>(`/admin/hr/recruitment/interview-rounds/${roundId}/complete`, { remarks });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function recordSelectionDecision(input: {
  candidateId: number;
  decision: 'SELECTED' | 'RESERVED' | 'REJECTED';
  boardMemberEmployeeIds: number[];
  rationale: string;
}) {
  const { candidateId, ...body } = input;
  const response = await apiDataClient.post<Envelope<unknown>>(
    `/admin/hr/recruitment/candidates/${candidateId}/selection-decision`,
    body,
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listOffers(params: { candidateId?: number; status?: string } = {}) {
  const response = await apiDataClient.get<Envelope<OfferRecord[]>>('/admin/hr/recruitment/offers', { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function createOffer(input: {
  candidateId: number;
  designationId: number;
  gradeId?: number | null;
  startDate: string;
  expiresOn: string;
  proposedSalary: number;
  onboardingTemplateId: number;
}) {
  const { candidateId, ...body } = input;
  const response = await apiDataClient.post<Envelope<OfferRecord>>(`/admin/hr/recruitment/candidates/${candidateId}/offers`, body);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function approveOffer(id: number, remarks: string) {
  const response = await apiDataClient.post<Envelope<OfferRecord>>(`/admin/hr/recruitment/offers/${id}/approve`, { remarks });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function issueOffer(id: number) {
  const response = await apiDataClient.post<Envelope<OfferRecord & { acceptanceToken: string }>>(`/admin/hr/recruitment/offers/${id}/issue`, {});
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function withdrawOffer(id: number, reason: string) {
  const response = await apiDataClient.post<Envelope<OfferRecord>>(`/admin/hr/recruitment/offers/${id}/withdraw`, { reason });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listCandidateOnboardingTasks(candidateId: number) {
  const response = await apiDataClient.get<Envelope<CandidateOnboardingTask[]>>(`/admin/hr/recruitment/candidates/${candidateId}/onboarding-tasks`);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function completeCandidateOnboardingTask(id: number, status: 'DONE' | 'WAIVED', reason?: string) {
  const response = await apiDataClient.patch<Envelope<CandidateOnboardingTask>>(`/admin/hr/recruitment/onboarding/tasks/${id}/candidate-status`, { status, reason });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function hireCandidate(id: number, createAccount: boolean) {
  const response = await apiDataClient.post<Envelope<Record<string, unknown>>>(`/admin/hr/candidates/${id}/hire`, { createAccount });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function runRecruitmentProgressReport() {
  const response = await apiDataClient.get<Envelope<{
    key: 'RECRUITMENT_PROGRESS';
    available: boolean;
    reason?: string;
    rows: Array<Record<string, unknown>>;
    generatedAt: string;
  }>>('/admin/hr/reports/RECRUITMENT_PROGRESS');
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listOnboardingTemplates() {
  const response = await apiDataClient.get<Envelope<OnboardingTemplateOption[]>>('/admin/hr/onboarding/templates');
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listOnboardingTasks(params: { employeeId?: number } = {}) {
  const response = await apiDataClient.get<Envelope<Array<Record<string, unknown>>>>('/admin/hr/onboarding/tasks', { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}
