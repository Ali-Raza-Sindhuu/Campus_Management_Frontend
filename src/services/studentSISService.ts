import { API_BASE_URL, apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';

export type StudentStatus =
  | 'ACTIVE'
  | 'FROZEN'
  | 'ON_LEAVE'
  | 'WITHDRAWN'
  | 'DISMISSED'
  | 'GRADUATED';

export interface StudentProfile {
  id: number;
  version: number;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  fatherName: string | null;
  dateOfBirth: string | null;
  cnic: string | null;
  gender: string | null;
  nationality: string | null;
  address: string | null;
  permanentAddress: string | null;
  city: string | null;
  stateProvince: string | null;
  postalCode: string | null;
  country: string | null;
}

export interface StudentSelfService {
  mustChangePassword: boolean;
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl?: string | null;
    version: number;
  };
  profile: StudentProfile | null;
  status: { status: StudentStatus; version: number } | null;
  programme: { id: number; code: string; name: string } | null;
  cohort: { id: number; name: string; intake: string | null } | null;
  section: { id: number; code: string; name: string } | null;
  curriculumVersion: { id: number; versionNumber: number; status: string } | null;
  guardians: StudentGuardian[];
  emergencyContacts: StudentEmergencyContact[];
}

export interface StudentGuardian {
  id: number;
  version: number;
  guardianName: string;
  relationship: string;
  phone: string;
  occupation: string | null;
  address: string | null;
}

export interface StudentEmergencyContact {
  id: number;
  version: number;
  name: string;
  relationship: string;
  phone: string;
  email: string | null;
  address: string | null;
  isPrimary: boolean;
}

export interface StudentDocument {
  id: number;
  documentType: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface AdminStudentRow {
  user: { id: number; name: string; email: string; phone: string | null; version: number };
  studentAccount: {
    studentNumber: string | null;
    rollNumber: string | null;
    universityEmail: string | null;
    accountStatus: string;
  };
  studentProfile?: StudentProfile | null;
  admissionRecord?: {
    programId: number;
    cohortId: number | null;
    admissionSessionId: number | null;
    status: string;
    sectionId?: number | null;
  } | null;
  sisStatus?: { status: StudentStatus; version: number } | null;
}

export interface AdminStudentDetail {
  user: AdminStudentRow['user'];
  account: AdminStudentRow['studentAccount'];
  profile: StudentProfile | null;
  status: { status: StudentStatus; version: number } | null;
}

export interface StudentSummary extends AdminStudentDetail {
  program: { id: number; code: string; name: string } | null;
  cohort: { id: number; code: string; name: string } | null;
  curriculumVersion: { id: number; versionNumber: number; name: string } | null;
  activation: {
    tokenIssued: boolean;
    tokenExpiresAt: string | null;
    emailStatus: 'QUEUED' | 'SENT' | 'FAILED' | 'NOT_CONFIGURED';
    activatedAt: string | null;
  };
  counts: { registrations: number; results: number };
}

export interface StudentCohort {
  id: number;
  code: string;
  name: string;
  programId: number;
  curriculumVersionId: number;
  status: string;
  intakeCapacity?: number | null;
}

export interface StudentSection {
  id: number;
  code: string;
  name: string;
  cohortId: number;
  status: string;
  capacity: number;
}

export interface StudentDisciplineCase {
  id: number;
  version: number;
  incidentDate: string;
  category: string;
  description: string;
  actionTaken: string | null;
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'CLOSED';
}

export interface StudentCohortHistory {
  id: number;
  previousCohortId: number | null;
  newCohortId: number;
  previousSectionId: number | null;
  newSectionId: number | null;
  reason: string;
  changedAt: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: { page: number; pageSize: number; total: number };
}

interface PagedData<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

async function getData<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const response = await apiDataClient.get<ApiEnvelope<T>>(path, { params });
  return response.data.data;
}

async function getPage<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
): Promise<PagedData<T>> {
  const response = await apiDataClient.get<ApiEnvelope<T[]>>(path, { params });
  const meta = response.data.meta;
  if (!meta || !Number.isFinite(meta.total)) {
    throw new Error('The API did not return pagination metadata for this list.');
  }
  return { rows: response.data.data, ...meta };
}

export function getAdminStudents(params: {
  page: number;
  pageSize: number;
  q?: string;
  programId?: number;
  cohortId?: number;
  intake?: number;
  status?: StudentStatus;
}): Promise<PagedData<AdminStudentRow>> {
  return getPage(endpoints.admin.students, params);
}

export function getAdminStudent(studentId: number): Promise<AdminStudentDetail> {
  return getData(endpoints.admin.student(studentId));
}

export function getAdminStudentSummary(studentId: number): Promise<StudentSummary> {
  return getData(endpoints.admin.studentSummary(studentId));
}

export function getStudentCohorts(): Promise<PagedData<StudentCohort>> {
  return getPage(endpoints.admin.programmeCohorts, { page: 1, pageSize: 100 });
}

export function getStudentCohortSections(cohortId: number): Promise<PagedData<StudentSection>> {
  return getPage(endpoints.admin.studentCohortSections(cohortId), { page: 1, pageSize: 100 });
}

export async function assignStudentCohort(
  studentId: number,
  input: { cohortId: number; sectionId: number | null; reason: string },
): Promise<{ record: Record<string, unknown>; history: StudentCohortHistory }> {
  const response = await apiDataClient.post<ApiEnvelope<{ record: Record<string, unknown>; history: StudentCohortHistory }>>(
    endpoints.admin.studentCohortAssignment(studentId),
    input,
  );
  return response.data.data;
}

export function getStudentCohortHistory(studentId: number): Promise<PagedData<StudentCohortHistory>> {
  return getPage(endpoints.admin.studentCohortHistory(studentId), { page: 1, pageSize: 100 });
}

export function getStudentDisciplineCases(studentId: number): Promise<PagedData<StudentDisciplineCase>> {
  return getPage(endpoints.admin.studentDisciplineCases(studentId), { page: 1, pageSize: 100 });
}

export function createStudentDisciplineCase(
  studentId: number,
  input: Pick<StudentDisciplineCase, 'incidentDate' | 'category' | 'description'>,
): Promise<StudentDisciplineCase> {
  return apiDataClient.post<ApiEnvelope<StudentDisciplineCase>>(
    endpoints.admin.studentDisciplineCases(studentId),
    input,
  ).then((response) => response.data.data);
}

export function getStudentSelfService(): Promise<StudentSelfService> {
  return getData(endpoints.student.selfService);
}

export async function updateStudentSelfService(input: {
  version: number;
  phone?: string | null;
  address?: string | null;
  emergencyContact?: Partial<StudentEmergencyContact>;
}): Promise<{ profile: StudentProfile; version: number }> {
  const response = await apiDataClient.patch<ApiEnvelope<{ profile: StudentProfile; version: number }>>(
    endpoints.student.selfService,
    input,
  );
  return response.data.data;
}

export async function updateAdminStudentProfile(
  studentId: number,
  input: Partial<Omit<StudentProfile, 'id' | 'version'>> & { version: number },
): Promise<StudentProfile> {
  const response = await apiDataClient.patch<ApiEnvelope<StudentProfile>>(
    endpoints.admin.student(studentId),
    input,
  );
  return response.data.data;
}

export async function updateAdminStudentStatus(
  studentId: number,
  input: { version: number; status: StudentStatus; reason: string },
): Promise<{ status: StudentStatus; version: number }> {
  const response = await apiDataClient.patch<ApiEnvelope<{ status: StudentStatus; version: number }>>(
    endpoints.admin.studentStatus(studentId),
    input,
  );
  return response.data.data;
}

export function getStudentStatusHistory(studentId: number): Promise<PagedData<StudentStatusHistory>> {
  return getPage(endpoints.admin.studentStatusHistory(studentId), { page: 1, pageSize: 100 });
}

export interface StudentStatusHistory {
  id: number;
  previousStatus: StudentStatus | null;
  newStatus: StudentStatus;
  reason: string;
  changedAt: string;
  changedBy: number | null;
}

export function getStudentGuardians(studentId: number): Promise<PagedData<StudentGuardian>> {
  return getPage(endpoints.admin.studentGuardians(studentId), { page: 1, pageSize: 100 });
}

export function createStudentGuardian(
  studentId: number,
  input: Pick<StudentGuardian, 'guardianName' | 'relationship' | 'phone'>
    & Partial<Pick<StudentGuardian, 'occupation' | 'address'>>,
): Promise<StudentGuardian> {
  return apiDataClient.post<ApiEnvelope<StudentGuardian>>(endpoints.admin.studentGuardians(studentId), input)
    .then((response) => response.data.data);
}

export function getStudentEmergencyContacts(studentId: number): Promise<PagedData<StudentEmergencyContact>> {
  return getPage(endpoints.admin.studentEmergencyContacts(studentId), { page: 1, pageSize: 100 });
}

export function createStudentEmergencyContact(
  studentId: number,
  input: Pick<StudentEmergencyContact, 'name' | 'relationship' | 'phone'>
    & Partial<Pick<StudentEmergencyContact, 'email' | 'address' | 'isPrimary'>>,
): Promise<StudentEmergencyContact> {
  return apiDataClient.post<ApiEnvelope<StudentEmergencyContact>>(
    endpoints.admin.studentEmergencyContacts(studentId),
    input,
  ).then((response) => response.data.data);
}

export function getAdminStudentDocuments(studentId: number): Promise<PagedData<StudentDocument>> {
  return getPage(endpoints.admin.studentDocuments(studentId), { page: 1, pageSize: 100 });
}

export async function uploadAdminStudentDocument(
  studentId: number,
  file: File,
  documentType: string,
  onUploadProgress: (progress: number) => void,
): Promise<StudentDocument> {
  const form = new FormData();
  form.append('file', file);
  form.append('documentType', documentType);
  const response = await apiDataClient.post<ApiEnvelope<StudentDocument>>(
    endpoints.admin.studentDocuments(studentId),
    form,
    { onUploadProgress: ({ loaded, total }) => onUploadProgress(total ? Math.round((loaded / total) * 100) : 0) },
  );
  return response.data.data;
}

export function getStudentDocuments(): Promise<PagedData<StudentDocument>> {
  return getPage(endpoints.student.selfServiceDocuments, { page: 1, pageSize: 100 });
}

export async function uploadStudentDocument(
  file: File,
  documentType: string,
  onUploadProgress: (progress: number) => void,
): Promise<StudentDocument> {
  const form = new FormData();
  form.append('file', file);
  form.append('documentType', documentType);
  const response = await apiDataClient.post<ApiEnvelope<StudentDocument>>(
    endpoints.student.selfServiceDocuments,
    form,
    { onUploadProgress: ({ loaded, total }) => onUploadProgress(total ? Math.round((loaded / total) * 100) : 0) },
  );
  return response.data.data;
}

export async function downloadStudentDocument(path: string, suggestedName: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, { credentials: 'include' });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : `Document download failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = suggestedName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

export function getStudentDocumentDownloadPath(documentId: number): string {
  return endpoints.student.selfServiceDocument(documentId);
}

export function getAdminStudentDocumentDownloadPath(studentId: number, documentId: number): string {
  return endpoints.admin.studentDocument(studentId, documentId);
}
