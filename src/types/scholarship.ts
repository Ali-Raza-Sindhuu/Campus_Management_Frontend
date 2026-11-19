export type ScholarshipApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'DOCUMENTS_REQUIRED'
  | 'SHORTLISTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'WAITLISTED'
  | 'AWARDED'
  | 'WITHDRAWN';

export interface ScholarshipApplication {
  id: number;
  scholarshipId: string;
  scholarshipName: string;
  status: ScholarshipApplicationStatus;
  academicSummary: string;
  guardianIncome: string;
  familyDependants: string;
  householdExpenses: string;
  employmentInformation: string;
  assets: string;
  documents: string[];
  submittedAt: string | null;
  reviewRemarks: string | null;
  awardDetails: string | null;
  notificationStatus?: 'SIMULATED' | 'DISABLED';
  notificationCreatedAt?: string;
}

export type ScholarshipReviewAction = 'under_review' | 'documents_required' | 'shortlisted' | 'approve' | 'reject' | 'waitlist' | 'award';

export type ScholarshipApiStatus = 'APPLIED' | 'UNDER_REVIEW' | 'DOCUMENTS_REQUIRED' | 'RECOMMENDED' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'CANCELLED' | 'WAITLISTED';
export interface ScholarshipScheme { id: number; code: string; name: string; description: string | null; category: string; benefitType: 'PERCENT' | 'FIXED_AMOUNT' | 'FULL'; benefitValue: number | null; maxBenefitValue: number | null; appliesToCategories: string[] | null; degreeAwardLevels: string[] | null; programIds: number[] | null; status: string; effectiveFrom: string | null; effectiveUntil: string | null; bands?: ScholarshipMeritBand[]; }
export interface ScholarshipMeritBand { id: number; qualificationLevel: string | null; minPercentage: number; maxPercentage: number; awardPercent: number; }
export interface ScholarshipApiApplication { id: number; applicationId: number; schemeId: number; status: ScholarshipApiStatus; requestedPercent: number | null; recommendedPercent: number | null; approvedPercent: number | null; approvedAmount: number | null; createdAt?: string; scheme?: ScholarshipScheme; }
export interface ScholarshipApiAward { id: number; applicationId: number; schemeId: number; benefitType: 'PERCENT' | 'FIXED_AMOUNT' | 'FULL'; benefitPercent: number | null; benefitAmount: number | null; appliesToCategories: string[] | null; status: string; awardLetterNumber: string | null; scheme?: ScholarshipScheme; }
