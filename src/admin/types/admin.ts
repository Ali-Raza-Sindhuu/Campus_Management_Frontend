/** Administrator console types (admissions workspace). */

export interface DashboardMetrics {
  totalApplications: number;
  onlineApplications: number;
  physicalApplications: number;
  paidApplications: number;
  pendingPayments: number;
  underReview: number;
  pendingOnlineApplications: number;
  eligibleApplicants: number;
  selectedApplicants: number;
  rejectedApplicants: number;
  enrolledStudents: number;
}

export interface DashboardApplication {
  id: number;
  applicationNumber: string | null;
  applicationSource: string;
  applicationStatus: string;
  paymentStatus?: string | null;
  createdAt?: string | null;
  submittedAt?: string | null;
  student?: { name?: string | null; email?: string | null } | null;
  applicantProfile?: {
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    cnic?: string | null;
    dateOfBirth?: string | null;
    city?: string | null;
    country?: string | null;
    address?: string | null;
  } | null;
  programAdmissionSession?: { program?: { name?: string | null } | null } | null;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  recentApplications: DashboardApplication[];
  byProgram: Array<{ name: string; count: number }>;
  bySession: Array<{ name: string; count: number }>;
  pendingTasks: { documents: number; payments: number };
}

export interface ApplicationRow {
  id: number;
  applicantType?: 'DOMESTIC' | 'OVERSEAS_PAKISTANI' | 'INTERNATIONAL';
  admissionAccountId?: number | null;
  applicationNumber: string | null;
  applicationSource: string;
  applicationStatus: string;
  paymentStatus: string;
  applicantProfile?: {
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    cnic?: string | null;
    dateOfBirth?: string | null;
    city?: string | null;
    country?: string | null;
    address?: string | null;
  } | null;
  applicantGuardian?: Record<string, string | null> | null;
  submittedAt: string | null;
  student?: { name?: string | null; email?: string | null };
  admissionSession?: { name: string };
  programAdmissionSession?: {
    applicationFee?: number | string;
    paymentTiming?: string;
    program?: { name: string };
  };
  voucher?: {
    voucherNumber: string;
    amount: string | number;
    currency?: string;
    status: string;
  } | null;
}

export interface ApplicationDetail extends ApplicationRow {
  readiness?: {
    mode: string;
    ready: boolean;
    stage: string;
    blockers: string[];
    checks: Record<string, boolean>;
  };
  directAdmissionDecision?: {
    decision: 'APPROVED' | 'REJECTED';
    decidedAt: string;
  } | null;
  statusHistory?: Array<{
    previousStatus: string | null;
    newStatus: string;
    remarks?: string | null;
    changedAt?: string;
  }>;
  student?: {
    name: string;
    email: string | null;
    phone: string | null;
    studentProfile?: { dateOfBirth?: string; cnic?: string; address?: string };
    guardians?: Array<{
      guardianName: string;
      relationship: string;
      phone: string;
      address: string | null;
    }>;
  };
  academicRecords?: Array<{
    qualificationLevel: string;
    institutionName: string;
    board: string | null;
    passingYear: number;
    obtainedMarks: number;
    totalMarks: number;
    percentage: number;
  }>;
  documents?: Array<{
    id: number;
    documentType: string;
    originalFilename?: string;
    mimeType?: string;
    verificationStatus: string;
  }>;
  payments?: Array<{
    id: number;
    amount: number;
    paymentMethod: string;
    paymentStatus: string;
    transactionReference: string | null;
  }>;
  voucher?: { voucherNumber: string; amount: string | number; currency?: string; status: string };
  applicantProfile?: {
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    cnic?: string | null;
    dateOfBirth?: string | null;
    city?: string | null;
    country?: string | null;
    address?: string | null;
  } | null;
  applicantGuardian?: Record<string, string | null> | null;
}

export interface ApplicationFilters {
  search?: string;
  applicationStatus?: string;
  paymentStatus?: string;
  programId?: string;
  sessionId?: string;
  dateFrom?: string;
  dateTo?: string;
  applicationSource?: string;
  page?: number;
  pageSize?: number;
}

/** A review action an administrator can run against the API. */
export type ReviewCommand =
  | { kind: 'application'; id: number; action: string; reason?: string }
  | { kind: 'document'; id: number; action: 'verify' | 'reject'; reason?: string }
  | { kind: 'payment'; id: number; action: 'verify' | 'reject'; reason?: string };
