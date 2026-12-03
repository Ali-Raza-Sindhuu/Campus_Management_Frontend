import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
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
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryCategory>>>(apiEndpoints.library.adminCategories, { params }));
}

export async function createLibraryCategory(input: { name: string; description?: string | null }): Promise<LibraryCategory> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryCategory>>(apiEndpoints.library.adminCategories, input));
}

export async function updateLibraryCategory(id: number, input: { version: number; name?: string; description?: string | null }): Promise<LibraryCategory> {
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryCategory>>(apiEndpoints.library.adminCategory(id), input));
}

export async function deleteLibraryCategory(id: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(apiEndpoints.library.adminCategory(id)));
}

// ---------------- Admin Titles ----------------
export async function getLibraryTitles(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  categoryId?: number;
}): Promise<PagedLibraryData<LibraryTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryTitle>>>(apiEndpoints.library.adminTitles, { params }));
}

export async function getLibraryTitle(id: number): Promise<LibraryTitle> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryTitle>>(apiEndpoints.library.adminTitle(id)));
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
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryTitle>>(apiEndpoints.library.adminTitles, input));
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
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryTitle>>(apiEndpoints.library.adminTitle(id), input));
}

export async function deleteLibraryTitle(id: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(apiEndpoints.library.adminTitle(id)));
}

// ---------------- Admin Copies ----------------
export async function getLibraryCopies(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  titleId?: number;
}): Promise<PagedLibraryData<LibraryCopy>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryCopy>>>(apiEndpoints.library.adminCopies, { params }));
}

export async function createLibraryCopy(input: {
  barcode: string;
  titleId: number;
  shelfLocation?: string | null;
  status?: LibraryCopyStatus;
}): Promise<LibraryCopy> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryCopy>>(apiEndpoints.library.adminCopies, input));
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
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryCopy>>(apiEndpoints.library.adminCopy(id), input));
}

export async function deleteLibraryCopy(id: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(apiEndpoints.library.adminCopy(id)));
}

// ---------------- Admin Members ----------------
export async function getLibraryMembers(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<PagedLibraryData<LibraryMember>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryMember>>>(apiEndpoints.library.adminMembers, { params }));
}

export async function createLibraryMember(
  input: { memberType: 'STUDENT'; studentId: number } | { memberType: 'STAFF'; hrEmployeeId: number },
): Promise<LibraryMember> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryMember>>(apiEndpoints.library.adminMembers, input));
}

export async function updateLibraryMemberStatus(memberId: number, status: LibraryMemberStatus): Promise<LibraryMember> {
  return unwrap(apiDataClient.patch<ApiEnvelope<LibraryMember>>(apiEndpoints.library.adminMemberStatus(memberId), { status }));
}

// ---------------- Admin Settings ----------------
export async function getLibrarySettings(): Promise<LibrarySetting[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibrarySetting[]>>(apiEndpoints.library.adminSettings));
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
  return unwrap(apiDataClient.put<ApiEnvelope<LibrarySetting>>(apiEndpoints.library.adminSettingsType(memberType), input));
}

// ---------------- Circulation ----------------
export async function issueLibraryCopy(barcode: string, memberId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(apiEndpoints.library.issueLoan, { barcode, memberId }));
}

export async function returnLibraryLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(apiEndpoints.library.returnLoan(loanId)));
}

export async function renewLibraryLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(apiEndpoints.library.renewLoan(loanId)));
}

// ---------------- Reports ----------------
export async function getOverdueReport(params?: { page?: number; pageSize?: number }): Promise<PagedLibraryData<LibraryOverdueReportItem>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryOverdueReportItem>>>(apiEndpoints.library.overdueReport, { params }));
}

export async function getMostBorrowedReport(params?: { page?: number; pageSize?: number }): Promise<PagedLibraryData<LibraryMostBorrowedItem>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryMostBorrowedItem>>>(apiEndpoints.library.mostBorrowedReport, { params }));
}

export async function getMemberHistory(memberId: number, params?: { page?: number; pageSize?: number }): Promise<PagedLibraryData<LibraryLoan>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryLoan>>>(apiEndpoints.library.memberHistoryReport(memberId), { params }));
}

export async function getFinesSummary(): Promise<LibraryFinesSummaryItem[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryFinesSummaryItem[]>>(apiEndpoints.library.finesSummaryReport));
}

// ---------------- Clearance ----------------
export async function getStudentLibraryClearance(studentId: number): Promise<LibraryClearance> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryClearance>>(apiEndpoints.library.clearance(studentId)));
}

// ---------------- Jobs ----------------
export async function runAccrueFinesJob(): Promise<{ success: boolean; message: string; data: LibraryJobResult }> {
  const response = await apiDataClient.post<ApiEnvelope<LibraryJobResult>>(apiEndpoints.library.accrueFines);
  return response.data;
}

export async function runExpireHoldsJob(): Promise<{ success: boolean; message: string; data: LibraryJobResult }> {
  const response = await apiDataClient.post<ApiEnvelope<LibraryJobResult>>(apiEndpoints.library.expireHolds);
  return response.data;
}

// ---------------- Course Reading List ----------------
export async function getCourseReadingList(courseId: number): Promise<CourseReadingListItem[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<CourseReadingListItem[]>>(apiEndpoints.library.courseReadingList(courseId)));
}

export async function addCourseReadingListItem(
  courseId: number,
  input: { titleId: number; requirementType: CourseRequirementType },
): Promise<CourseReadingListItem> {
  return unwrap(apiDataClient.post<ApiEnvelope<CourseReadingListItem>>(apiEndpoints.library.courseReadingList(courseId), input));
}

export async function removeCourseReadingListItem(courseId: number, itemId: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(apiEndpoints.library.courseReadingListItem(courseId, itemId)));
}

// ---------------- Student Self Service ----------------
export async function getStudentCatalogue(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  categoryId?: number;
}): Promise<PagedLibraryData<LibraryTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryTitle>>>(apiEndpoints.library.studentCatalogue, { params }));
}

export async function getStudentLoans(): Promise<LibraryLoan[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryLoan[]>>(apiEndpoints.library.studentLoans));
}

export async function renewStudentLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(apiEndpoints.library.studentRenew(loanId)));
}

export async function getStudentReservations(): Promise<LibraryReservation[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryReservation[]>>(apiEndpoints.library.studentReservations));
}

export async function reserveStudentTitle(titleId: number): Promise<LibraryReservation> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryReservation>>(apiEndpoints.library.studentReservations, { titleId }));
}

export async function cancelStudentReservation(reservationId: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(apiEndpoints.library.studentReservation(reservationId)));
}

export async function getStudentFines(): Promise<LibraryFine[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryFine[]>>(apiEndpoints.library.studentFines));
}

// ---------------- Staff Self Service ----------------
export async function getStaffCatalogue(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  categoryId?: number;
}): Promise<PagedLibraryData<LibraryTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<LibraryTitle>>>(apiEndpoints.library.staffCatalogue, { params }));
}

export async function getStaffLoans(): Promise<LibraryLoan[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryLoan[]>>(apiEndpoints.library.staffLoans));
}

export async function renewStaffLoan(loanId: number): Promise<LibraryLoan> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryLoan>>(apiEndpoints.library.staffRenew(loanId)));
}

export async function getStaffReservations(): Promise<LibraryReservation[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryReservation[]>>(apiEndpoints.library.staffReservations));
}

export async function reserveStaffTitle(titleId: number): Promise<LibraryReservation> {
  return unwrap(apiDataClient.post<ApiEnvelope<LibraryReservation>>(apiEndpoints.library.staffReservations, { titleId }));
}

export async function cancelStaffReservation(reservationId: number): Promise<void> {
  await unwrap(apiDataClient.delete<ApiEnvelope<null>>(apiEndpoints.library.staffReservation(reservationId)));
}

export async function getStaffFines(): Promise<LibraryFine[]> {
  return unwrap(apiDataClient.get<ApiEnvelope<LibraryFine[]>>(apiEndpoints.library.staffFines));
}

// ---------------- Public Catalogue ----------------
export async function getPublicLibraryCatalogue(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<PagedLibraryData<PublicCatalogueTitle>> {
  return unwrap(apiDataClient.get<ApiEnvelope<PagedLibraryData<PublicCatalogueTitle>>>(apiEndpoints.library.publicTitles, { params }));
}
