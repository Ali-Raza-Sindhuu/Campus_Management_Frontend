import { apiDataClient } from './apiClient';
import type {
  CourseReadingListItem,
  CourseRequirementType,
  LibraryCategory,
  LibraryClearance,
  LibraryCopy,
  LibraryCopyStatus,
  LibraryFine,
  LibraryFinesSummaryItem,
  LibraryJobResult,
  LibraryLoan,
  LibraryMember,
  LibraryMemberStatus,
  LibraryMemberType,
  LibraryMostBorrowedItem,
  LibraryOverdueReportItem,
  LibraryReservation,
  LibrarySetting,
  LibraryTitle,
  LibraryTitleStatus,
  PagedLibraryData,
  PublicCatalogueTitle,
} from '@/types/library';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown[];
}

async function unwrap<T>(request: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  const response = await request;
  if (!response.data || !response.data.success) {
    throw new Error(response.data?.message || 'The library API returned an unsuccessful response.');
  }
  return response.data.data;
}

// ---------------- Admin Categories ----------------
export async function getLibraryCategories(params?: { page?: number; pageSize?: number; search?: string }): Promise<PagedLibraryData<LibraryCategory>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryCategory>>>('v1/admin/library/categories', { params }));
}

export async function createLibraryCategory(input: { name: string; description?: string | null }): Promise<LibraryCategory> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryCategory>>('v1/admin/library/categories', input));
}

export async function updateLibraryCategory(id: number, input: { version: number; name?: string; description?: string | null }): Promise<LibraryCategory> {
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryCategory>>(`v1/admin/library/categories/${id}`, input));
}

export async function deleteLibraryCategory(id: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(`v1/admin/library/categories/${id}`));
}

// ---------------- Admin Titles ----------------
export async function getLibraryTitles(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  categoryId?: number;
}): Promise<PagedLibraryData<LibraryTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryTitle>>>('v1/admin/library/titles', { params }));
}

export async function getLibraryTitle(id: number): Promise<LibraryTitle> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryTitle>>(`v1/admin/library/titles/${id}`));
}

export async function createLibraryTitle(input: {
  isbn?: string | null;
  title: string;
  authors: string[];
  publisher?: string | null;
  year?: number | null;
  edition?: string | null;
  language?: string | null;
  categoryId?: number | null;
  subjects: string[];
  description?: string | null;
  status?: LibraryTitleStatus;
}): Promise<LibraryTitle> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryTitle>>('v1/admin/library/titles', input));
}

export async function updateLibraryTitle(
  id: number,
  input: {
    version: number;
    isbn?: string | null;
    title?: string;
    authors?: string[];
    publisher?: string | null;
    year?: number | null;
    edition?: string | null;
    language?: string | null;
    categoryId?: number | null;
    subjects?: string[];
    description?: string | null;
    status?: LibraryTitleStatus;
  },
): Promise<LibraryTitle> {
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryTitle>>(`v1/admin/library/titles/${id}`, input));
}

export async function deleteLibraryTitle(id: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(`v1/admin/library/titles/${id}`));
}

// ---------------- Admin Copies ----------------
export async function getLibraryCopies(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  titleId?: number;
}): Promise<PagedLibraryData<LibraryCopy>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryCopy>>>('v1/admin/library/copies', { params }));
}

export async function createLibraryCopy(input: {
  barcode: string;
  titleId: number;
  shelfLocation?: string | null;
  status?: LibraryCopyStatus;
}): Promise<LibraryCopy> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryCopy>>('v1/admin/library/copies', input));
}

export async function updateLibraryCopy(
  id: number,
  input: {
    version: number;
    barcode?: string;
    titleId?: number;
    shelfLocation?: string | null;
    status?: LibraryCopyStatus;
  },
): Promise<LibraryCopy> {
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryCopy>>(`v1/admin/library/copies/${id}`, input));
}

export async function deleteLibraryCopy(id: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(`v1/admin/library/copies/${id}`));
}

// ---------------- Admin Members ----------------
export async function getLibraryMembers(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<PagedLibraryData<LibraryMember>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryMember>>>('v1/admin/library/members', { params }));
}

export async function createLibraryMember(
  input: { memberType: 'STUDENT'; studentId: number } | { memberType: 'STAFF'; hrEmployeeId: number },
): Promise<LibraryMember> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryMember>>('v1/admin/library/members', input));
}

export async function updateLibraryMemberStatus(memberId: number, status: LibraryMemberStatus): Promise<LibraryMember> {
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryMember>>(`v1/admin/library/members/${memberId}/status`, { status }));
}

// ---------------- Admin Settings ----------------
export async function getLibrarySettings(): Promise<LibrarySetting[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibrarySetting[]>>('v1/admin/library/settings'));
}

export async function saveLibrarySettings(
  memberType: LibraryMemberType,
  input: {
    version?: number;
    loanDays: number;
    maxLoans: number;
    maxRenewals: number;
    finePerDay: number;
    fineCap: number;
    unpaidFineThreshold?: number;
    overdueBlockDays: number;
  },
): Promise<LibrarySetting> {
  return unwrap(apiDataClient.put<ApiEnvelope<LibrarySetting>>(`v1/admin/library/settings/${memberType}`, input));
}

// ---------------- Circulation ----------------
export async function issueLibraryCopy(barcode: string, memberId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>('v1/admin/library/loans/issue', { barcode, memberId }));
}

export async function returnLibraryLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(`v1/admin/library/loans/${loanId}/return`));
}

export async function renewLibraryLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(`v1/admin/library/loans/${loanId}/renew`));
}

// ---------------- Reports ----------------
export async function getOverdueReport(params?: { page?: number; pageSize?: number }): Promise<PagedLibraryData<LibraryOverdueReportItem>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryOverdueReportItem>>>('v1/admin/library/reports/overdue', { params }));
}

export async function getMostBorrowedReport(params?: { page?: number; pageSize?: number }): Promise<PagedLibraryData<LibraryMostBorrowedItem>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryMostBorrowedItem>>>('v1/admin/library/reports/most-borrowed', { params }));
}

export async function getMemberHistory(memberId: number, params?: { page?: number; pageSize?: number }): Promise<PagedLibraryData<LibraryLoan>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryLoan>>>(`v1/admin/library/reports/members/${memberId}/history`, { params }));
}

export async function getFinesSummary(): Promise<LibraryFinesSummaryItem[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryFinesSummaryItem[]>>('v1/admin/library/reports/fines-summary'));
}

// ---------------- Clearance ----------------
export async function getStudentLibraryClearance(studentId: number): Promise<LibraryClearance> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryClearance>>(`v1/admin/library/clearance/${studentId}`));
}

// ---------------- Jobs ----------------
export async function runAccrueFinesJob(): Promise<{ success: boolean; message: string; data: LibraryJobResult }> {
  const response = await apiDataClient.post<ApiEnvelope<LibraryJobResult>>('v1/admin/library/jobs/accrue-fines');
  return response.data;
}

export async function runExpireHoldsJob(): Promise<{ success: boolean; message: string; data: LibraryJobResult }> {
  const response = await apiDataClient.post<ApiEnvelope<LibraryJobResult>>('v1/admin/library/jobs/expire-holds');
  return response.data;
}

// ---------------- Course Reading List ----------------
export async function getCourseReadingList(courseId: number): Promise<CourseReadingListItem[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<CourseReadingListItem[]>>(`v1/admin/courses/${courseId}/library/reading-list`));
}

export async function addCourseReadingListItem(
  courseId: number,
  input: { titleId: number; requirementType: CourseRequirementType },
): Promise<CourseReadingListItem> {
  return unwrap(apiDataClient.post<ApiEnvelope<CourseReadingListItem>>(`v1/admin/courses/${courseId}/library/reading-list`, input));
}

export async function removeCourseReadingListItem(courseId: number, itemId: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(`v1/admin/courses/${courseId}/library/reading-list/${itemId}`));
}

// ---------------- Student Self Service ----------------
export async function getStudentCatalogue(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  categoryId?: number;
}): Promise<PagedLibraryData<LibraryTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryTitle>>>('v1/student/library/catalogue', { params }));
}

export async function getStudentLoans(): Promise<LibraryLoan[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryLoan[]>>('v1/student/library/loans'));
}

export async function renewStudentLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(`v1/student/library/loans/${loanId}/renew`));
}

export async function getStudentReservations(): Promise<LibraryReservation[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryReservation[]>>('v1/student/library/reservations'));
}

export async function reserveStudentTitle(titleId: number): Promise<LibraryReservation> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryReservation>>('v1/student/library/reservations', { titleId }));
}

export async function cancelStudentReservation(reservationId: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(`v1/student/library/reservations/${reservationId}`));
}

export async function getStudentFines(): Promise<LibraryFine[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryFine[]>>('v1/student/library/fines'));
}

// ---------------- Staff Self Service ----------------
export async function getStaffCatalogue(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  categoryId?: number;
}): Promise<PagedLibraryData<LibraryTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryTitle>>>('v1/staff/library/catalogue', { params }));
}

export async function getStaffLoans(): Promise<LibraryLoan[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryLoan[]>>('v1/staff/library/loans'));
}

export async function renewStaffLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(`v1/staff/library/loans/${loanId}/renew`));
}

export async function getStaffReservations(): Promise<LibraryReservation[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryReservation[]>>('v1/staff/library/reservations'));
}

export async function reserveStaffTitle(titleId: number): Promise<LibraryReservation> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryReservation>>('v1/staff/library/reservations', { titleId }));
}

export async function cancelStaffReservation(reservationId: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(`v1/staff/library/reservations/${reservationId}`));
}

export async function getStaffFines(): Promise<LibraryFine[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryFine[]>>('v1/staff/library/fines'));
}

// ---------------- Public Catalogue ----------------
export async function getPublicLibraryCatalogue(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<PagedLibraryData<PublicCatalogueTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<PublicCatalogueTitle>>>('v1/public/library/titles', { params }));
}
