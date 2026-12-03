import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';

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
  const response = await apiDataClient.get<Envelope<CandidateRecord[]>>(apiEndpoints.hr.recruitment.candidates, { params: { limit: 200, ...params } });
  if (!response.data.success) throw new Error(response.data.message);
  return { rows: response.data.data, total: response.data.meta?.total ?? response.data.data.length };
}

export async function listEmployees() {
  const response = await apiDataClient.get<Envelope<EmployeeOption[]>>(apiEndpoints.hr.employees, { params: { limit: 200 } });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function updateCandidateStatus(id: number, status: string, reason?: string) {
  const response = await apiDataClient.patch<Envelope<CandidateRecord>>(
    apiEndpoints.hr.recruitment.candidateStatus(id),
    { status, reason },
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function getCandidate(id: number) {
  const response = await apiDataClient.get<Envelope<CandidateDetail>>(apiEndpoints.hr.recruitment.candidate(id));
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function screenCandidate(id: number) {
  const response = await apiDataClient.post<Envelope<{ overall: string; criteria: Array<{ criterion: string; status: string; message: string }> }>>(
    apiEndpoints.hr.recruitment.candidateScreen(id),
    {},
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listInterviewRounds(params: { candidateId?: number } = {}) {
  const response = await apiDataClient.get<Envelope<InterviewRoundRecord[]>>(apiEndpoints.hr.recruitment.interviewRounds, { params });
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
    apiEndpoints.hr.recruitment.candidateInterviews(candidateId),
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
  const response = await apiDataClient.post<Envelope<Record<string, unknown>>>(apiEndpoints.hr.recruitment.interviewScore(roundId), body);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function completeAssessmentRound(roundId: number, remarks?: string) {
  const response = await apiDataClient.post<Envelope<InterviewRoundRecord>>(apiEndpoints.hr.recruitment.interviewComplete(roundId), { remarks });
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
    apiEndpoints.hr.recruitment.candidateSelectionDecision(candidateId),
    body,
  );
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listOffers(params: { candidateId?: number; status?: string } = {}) {
  const response = await apiDataClient.get<Envelope<OfferRecord[]>>(apiEndpoints.hr.recruitment.offers, { params });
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
  const response = await apiDataClient.post<Envelope<OfferRecord>>(apiEndpoints.hr.recruitment.candidateOffers(candidateId), body);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function approveOffer(id: number, remarks: string) {
  const response = await apiDataClient.post<Envelope<OfferRecord>>(apiEndpoints.hr.recruitment.offerApprove(id), { remarks });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function issueOffer(id: number) {
  const response = await apiDataClient.post<Envelope<OfferRecord & { acceptanceToken: string }>>(apiEndpoints.hr.recruitment.offerIssue(id), {});
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function withdrawOffer(id: number, reason: string) {
  const response = await apiDataClient.post<Envelope<OfferRecord>>(apiEndpoints.hr.recruitment.offerWithdraw(id), { reason });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listCandidateOnboardingTasks(candidateId: number) {
  const response = await apiDataClient.get<Envelope<CandidateOnboardingTask[]>>(apiEndpoints.hr.recruitment.candidateOnboardingTasks(candidateId));
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function completeCandidateOnboardingTask(id: number, status: 'DONE' | 'WAIVED', reason?: string) {
  const response = await apiDataClient.patch<Envelope<CandidateOnboardingTask>>(apiEndpoints.hr.recruitment.candidateOnboardingTaskStatus(id), { status, reason });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function hireCandidate(id: number, createAccount: boolean) {
  const response = await apiDataClient.post<Envelope<Record<string, unknown>>>(apiEndpoints.hr.recruitment.hireCandidate(id), { createAccount });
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
  }>>(apiEndpoints.hr.recruitment.recruitmentProgressReport);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listOnboardingTemplates() {
  const response = await apiDataClient.get<Envelope<OnboardingTemplateOption[]>>(apiEndpoints.hr.recruitment.onboardingTemplates);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export async function listOnboardingTasks(params: { employeeId?: number } = {}) {
  const response = await apiDataClient.get<Envelope<Array<Record<string, unknown>>>>(apiEndpoints.hr.recruitment.onboardingTasks, { params });
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}
