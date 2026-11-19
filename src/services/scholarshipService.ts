import { isDemoMode } from '@/lib/dataMode';
import { demoAdmin, demoScholarships } from './providers/demo/demoState';
import { localDataClient } from './localDataClient';
import { endpoints } from './endpoints';
import type { ApiResponse } from '@/types/api';
import type { ScholarshipApplication, ScholarshipApiApplication, ScholarshipApiAward, ScholarshipScheme, ScholarshipReviewAction } from '@/types/scholarship';

type ScholarshipDraftInput = Omit<ScholarshipApplication, 'id' | 'status' | 'submittedAt' | 'reviewRemarks' | 'awardDetails'> & { id?: number };
export type ScholarshipMine = { applications: ScholarshipApiApplication[]; awards: ScholarshipApiAward[] };

const apiApplicationToUi = (row: ScholarshipApiApplication): ScholarshipApplication => ({
  id: row.id,
  scholarshipId: String(row.schemeId),
  scholarshipName: row.scheme?.name ?? `Scholarship ${row.schemeId}`,
  status: row.status === 'RECOMMENDED' ? 'SHORTLISTED' : row.status === 'APPROVED' ? 'AWARDED' : row.status === 'CANCELLED' ? 'WITHDRAWN' : row.status === 'APPLIED' ? 'SUBMITTED' : row.status,
  academicSummary: '', guardianIncome: '', familyDependants: '', householdExpenses: '', employmentInformation: '', assets: '', documents: [],
  submittedAt: row.createdAt ?? null, reviewRemarks: null,
  awardDetails: row.approvedPercent != null ? `${row.approvedPercent}% tuition discount` : row.approvedAmount != null ? String(row.approvedAmount) : null,
});

export async function getMyScholarshipApplications(): Promise<ScholarshipApplication[]> {
  if (isDemoMode) return demoScholarships.applications();
  const response = await localDataClient.get<ApiResponse<ScholarshipMine>>(endpoints.scholarships.mine);
  return response.data.data.applications.map(apiApplicationToUi);
}

export async function getMyScholarshipData(): Promise<ScholarshipMine> {
  const statusMap: Record<ScholarshipApplication['status'], ScholarshipApiApplication['status']> = {
    DRAFT: 'APPLIED',
    SUBMITTED: 'APPLIED',
    UNDER_REVIEW: 'UNDER_REVIEW',
    DOCUMENTS_REQUIRED: 'DOCUMENTS_REQUIRED',
    SHORTLISTED: 'RECOMMENDED',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    WAITLISTED: 'WAITLISTED',
    AWARDED: 'APPROVED',
    WITHDRAWN: 'WITHDRAWN',
  };
  const applications = demoScholarships.applications().map((application) => ({
    id: application.id,
    applicationId: application.id,
    schemeId: Number(application.scholarshipId) || 1,
    status: statusMap[application.status],
    requestedPercent: null,
    recommendedPercent: null,
    approvedPercent: null,
    approvedAmount: null,
    createdAt: application.submittedAt ?? undefined,
    scheme: undefined,
  }));
  return { applications, awards: [] };
}

export async function getAvailableScholarshipSchemes(): Promise<ScholarshipScheme[]> {
  return [
    { id: 1, code: 'MERIT-26', name: 'Merit-Based Scholarship', description: 'Illustrative merit support for high-achieving students.', category: 'MERIT', benefitType: 'PERCENT', benefitValue: 25, maxBenefitValue: 50, appliesToCategories: ['TUITION'], degreeAwardLevels: ['BACHELOR'], programIds: null, status: 'ACTIVE', effectiveFrom: '2026-09-01', effectiveUntil: '2027-06-30' },
    { id: 2, code: 'NEED-26', name: 'Need-Based Assistance', description: 'Illustrative financial assistance based on household circumstances.', category: 'NEED', benefitType: 'PERCENT', benefitValue: 30, maxBenefitValue: 60, appliesToCategories: ['TUITION'], degreeAwardLevels: ['BACHELOR', 'MASTER'], programIds: null, status: 'ACTIVE', effectiveFrom: '2026-09-01', effectiveUntil: '2027-06-30' },
  ];
}

export async function saveScholarshipApplication(input: ScholarshipDraftInput): Promise<ScholarshipApplication> {
  if (isDemoMode) return demoScholarships.save(input);
  throw new Error('Select a scholarship from an admission application to submit it. The enrolled-student page is read-only.');
}

export async function submitScholarshipApplication(id: number): Promise<ScholarshipApplication> {
  if (isDemoMode) return demoScholarships.submit(id);
  throw new Error('Scholarship submission is performed from the admission application workflow.');
}

export async function withdrawScholarshipApplication(id: number): Promise<ScholarshipApplication> {
  if (isDemoMode) return demoScholarships.withdraw(id);
  throw new Error('Scholarship withdrawal is not exposed by the current backend contract.');
}

export async function getAdminScholarshipApplications(status?: string): Promise<ScholarshipApplication[]> {
  if (isDemoMode) return demoAdmin.scholarshipApplications();
  const response = await localDataClient.get<ApiResponse<ScholarshipApiApplication[]>>(endpoints.admin.scholarshipApplications, { params: status ? { status } : undefined });
  return response.data.data.map(apiApplicationToUi);
}

export async function getAdminScholarshipDashboard(): Promise<{ applications: Record<string, number>; awards: Record<string, number> }> {
  const rows = demoAdmin.scholarshipApplications();
  const count = (status: string) => rows.filter((row) => row.status === status).length;
  return {
    applications: { total: rows.length, submitted: count('SUBMITTED'), underReview: count('UNDER_REVIEW'), approved: count('APPROVED') + count('AWARDED'), rejected: count('REJECTED') },
    awards: { total: count('AWARDED'), active: count('AWARDED') },
  };
}

export async function reviewScholarshipApplication(id: number, action: ScholarshipReviewAction, remarks: string, awardDetails = ''): Promise<void> {
  if (isDemoMode) { demoAdmin.reviewScholarshipApplication(id, action, remarks, awardDetails); return; }
  const actionMap: Record<ScholarshipReviewAction, string> = { under_review: 'UNDER_REVIEW', documents_required: 'REQUEST_DOCUMENTS', shortlisted: 'RECOMMEND', approve: 'APPROVE', reject: 'REJECT', waitlist: 'REQUEST_DOCUMENTS', award: 'APPROVE' };
  const percentMatch = awardDetails.match(/(\d+(?:\.\d+)?)\s*%/);
  await localDataClient.post(endpoints.admin.scholarshipApplicationReview(id), { action: actionMap[action], notes: remarks || null, percent: percentMatch ? Number(percentMatch[1]) : undefined });
}
