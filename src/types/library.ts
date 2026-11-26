export type LibraryMemberType = 'STUDENT' | 'STAFF';
export type LibraryMemberStatus = 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
export type LibraryTitleStatus = 'ACTIVE' | 'INACTIVE';
export type LibraryCopyStatus = 'AVAILABLE' | 'ISSUED' | 'RESERVED' | 'LOST' | 'DAMAGED' | 'WITHDRAWN';
export type LibraryReservationStatus = 'QUEUED' | 'HOLD' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';
export type LibraryFineStatus = 'UNPAID' | 'POSTED' | 'PAID' | 'WAIVED';
export type CourseRequirementType = 'REQUIRED' | 'RECOMMENDED';

export interface PagedLibraryData<T> {
  items: T[];
  page: number;
  pageSize: number;
}

export interface LibraryCategory {
  id: number;
  name: string;
  description: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryTitle {
  id: number;
  isbn: string | null;
  title: string;
  authors: string[];
  publisher: string | null;
  year: number | null;
  edition: string | null;
  language: string | null;
  categoryId: number | null;
  category?: string | null;
  subjects: string[];
  description: string | null;
  status: LibraryTitleStatus;
  version: number;
  availabilityCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LibraryCopy {
  id: number;
  barcode: string;
  titleId: number;
  title?: string;
  shelfLocation: string | null;
  status: LibraryCopyStatus;
  version: number;
  heldForReservationId?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryMember {
  id: number;
  memberType: LibraryMemberType;
  studentId: number | null;
  hrEmployeeId: number | null;
  status: LibraryMemberStatus;
  personName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LibrarySetting {
  memberType: LibraryMemberType;
  loanDays: number;
  maxLoans: number;
  maxRenewals: number;
  finePerDay: number;
  fineCap: number;
  unpaidFineThreshold: number;
  overdueBlockDays: number;
  version: number;
}

export interface LibraryLoan {
  id: number;
  copyId: number;
  memberId: number;
  memberType?: LibraryMemberType;
  barcode?: string;
  title?: string;
  issuedAt: string;
  dueAt: string;
  returnedAt: string | null;
  renewCount: number;
  status: 'ACTIVE' | 'RETURNED' | 'LOST';
  fineAmount: number;
  overdueDays?: number;
  version?: number;
}

export interface LibraryReservation {
  id: number;
  titleId: number;
  memberId: number;
  queuePosition: number;
  status: LibraryReservationStatus;
  notifiedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  title?: string;
}

export interface LibraryFine {
  id: number;
  loanId: number;
  memberId: number;
  amount: number;
  reason: string;
  status: LibraryFineStatus;
  ledgerEntryId: number | null;
  accrualDate: string | null;
  dueAt?: string;
  barcode?: string;
  title?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface LibraryFinesSummaryItem {
  status: string;
  fineCount: number;
  totalAmount: number;
}

export interface LibraryOverdueReportItem {
  loanId: number;
  memberId: number;
  memberType: LibraryMemberType;
  copyId: number;
  barcode: string;
  title: string;
  issuedAt: string;
  dueAt: string;
  overdueDays: number;
  fineAmount: number;
}

export interface LibraryMostBorrowedItem {
  id: number;
  title: string;
  isbn: string | null;
  borrowCount: number;
}

export interface LibraryClearance {
  cleared: boolean;
  openLoans: number;
  unpaidFines: number;
}

export interface CourseReadingListItem {
  id: number;
  courseId: number;
  titleId: number;
  requirementType: CourseRequirementType;
  title: string;
  authors: string[];
  isbn: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicCatalogueTitle {
  title: string;
  authors: string[];
  category: string | null;
  availabilityCount: number;
}

export interface LibraryJobResult {
  claimed: boolean;
  accrued?: number;
  expired?: number;
}
