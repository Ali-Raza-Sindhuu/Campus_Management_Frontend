import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import type { EmployeeRecord, EmployeeStatus } from './employeeStore';
import { TEMPORARY_HRMS_IDENTITIES } from '@/shared/temporaryHrmsIdentities';
import { TEMPORARY_CSE_ASSISTANT_PROFESSORS } from '@/shared/temporaryCseStaffing';

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: { total?: number } };

export type HrEmployeeApiRecord = {
  id: number;
  employeeNumber: string;
  category: 'FACULTY' | 'ADMINISTRATIVE' | 'TECHNICAL' | 'SUPPORT' | 'MANAGEMENT';
  employmentType: string;
  status: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  fullName: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  dateOfBirth: string | null;
  nationality: string;
  cnic: string | null;
  personalEmail: string | null;
  personalPhone: string | null;
  officialEmail: string | null;
  primaryDepartmentId: number | null;
  primaryOfficeId: number | null;
  joiningDate: string | null;
  createdAt: string;
  updatedAt: string;
};

type Department = { id: number; name: string };
type OrgTree = { academicUnits: Array<{ departments?: Department[] }>; standaloneOffices?: unknown[] };

const employeePath = `${endpoints.admin.hrEmployees}`;

function day(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

function formatStatus(status: string): EmployeeStatus {
  const labels: Record<string, EmployeeStatus> = {
    CANDIDATE: 'Candidate',
    ONBOARDING: 'Onboarding',
    ACTIVE: 'Active',
    ON_LEAVE: 'On Leave',
    SUSPENDED: 'Suspended',
    NOTICE: 'Notice',
    SEPARATED: 'Separated',
    RETIRED: 'Retired',
    ARCHIVED: 'Archived',
  };
  return labels[status] ?? 'Onboarding';
}

function departmentMap(tree: OrgTree): Map<number, string> {
  return new Map((tree.academicUnits ?? []).flatMap((unit) => unit.departments ?? []).map((department) => [department.id, department.name]));
}

export function mapHrEmployee(record: HrEmployeeApiRecord, departments: Map<number, string> = new Map()): EmployeeRecord {
  const nameParts = record.fullName.trim().split(/\s+/);
  const demoIdentity = TEMPORARY_HRMS_IDENTITIES.find((identity) =>
    identity.employeeId === record.employeeNumber
    && identity.email === record.officialEmail?.toLowerCase(),
  );
  const demoStaffingEmployee = TEMPORARY_CSE_ASSISTANT_PROFESSORS.find((employee) =>
    employee.employeeId === record.employeeNumber
    && employee.email === record.officialEmail?.toLowerCase(),
  );
  return {
    id: String(record.id),
    employeeCode: record.employeeNumber,
    firstName: record.firstName || nameParts[0] || '',
    lastName: record.lastName || nameParts.slice(1).join(' '),
    fullName: record.fullName,
    email: record.officialEmail ?? record.personalEmail ?? '',
    phone: record.personalPhone ?? '',
    dateOfBirth: day(record.dateOfBirth),
    gender: record.gender ?? '',
    maritalStatus: '',
    nationality: record.nationality ?? '',
    nationalId: record.cnic ?? '',
    address: '',
    city: '',
    emergencyName: '',
    emergencyRelationship: '',
    emergencyPhone: '',
    department: record.primaryDepartmentId
      ? departments.get(record.primaryDepartmentId) ?? `Department #${record.primaryDepartmentId}`
      : demoIdentity?.departmentName ?? 'Not assigned',
    designation: demoIdentity?.responsibility ?? demoStaffingEmployee?.designation ?? 'Not assigned',
    employmentType: record.employmentType,
    joiningDate: day(record.joiningDate),
    workLocation: record.primaryOfficeId ? demoIdentity?.officeName ?? `Office #${record.primaryOfficeId}` : demoIdentity?.officeName ?? '',
    manager: '',
    status: formatStatus(record.status),
    basicSalary: '',
    category: record.category,
    primaryDepartmentId: record.primaryDepartmentId,
    recruitmentRole: demoIdentity?.responsibility ?? demoStaffingEmployee?.designation,
    isTemporaryDemo: Boolean(demoIdentity || demoStaffingEmployee),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function listHrEmployees(search = ''): Promise<EmployeeRecord[]> {
  const [employeesResponse, treeResponse] = await Promise.all([
    apiDataClient.get<ApiEnvelope<HrEmployeeApiRecord[]>>(employeePath, { params: { limit: 200, offset: 0, search: search.trim() || undefined } }),
    apiDataClient.get<ApiEnvelope<OrgTree>>(endpoints.admin.hrOrgTree),
  ]);
  if (!employeesResponse.data.success || !treeResponse.data.success) throw new Error('The HRMS API returned an unsuccessful employee response.');
  const departments = departmentMap(treeResponse.data.data);
  return employeesResponse.data.data.map((employee) => mapHrEmployee(employee, departments));
}

export async function getHrEmployee(id: string): Promise<EmployeeRecord> {
  const [employeeResponse, treeResponse] = await Promise.all([
    apiDataClient.get<ApiEnvelope<HrEmployeeApiRecord>>(`${employeePath}/${encodeURIComponent(id)}`),
    apiDataClient.get<ApiEnvelope<OrgTree>>(endpoints.admin.hrOrgTree),
  ]);
  if (!employeeResponse.data.success || !treeResponse.data.success) throw new Error('The HRMS API returned an unsuccessful employee response.');
  return mapHrEmployee(employeeResponse.data.data, departmentMap(treeResponse.data.data));
}

export type HrEmployeeInput = {
  firstName: string;
  lastName: string;
  personalEmail: string | null;
  officialEmail: string | null;
  personalPhone: string | null;
  dateOfBirth: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  nationality: string;
  cnic?: string | null;
  category: HrEmployeeApiRecord['category'];
  employmentType: HrEmployeeApiRecord['employmentType'];
  joiningDate: string;
  primaryDepartmentId: number | null;
};

export async function createHrEmployee(input: HrEmployeeInput): Promise<EmployeeRecord> {
  const response = await apiDataClient.post<ApiEnvelope<HrEmployeeApiRecord>>(employeePath, input);
  if (!response.data.success) throw new Error(response.data.message || 'The HRMS API could not create the employee.');
  return mapHrEmployee(response.data.data);
}

export async function updateHrEmployee(id: string, input: Partial<HrEmployeeInput>): Promise<EmployeeRecord> {
  const response = await apiDataClient.patch<ApiEnvelope<HrEmployeeApiRecord>>(`${employeePath}/${encodeURIComponent(id)}`, input);
  if (!response.data.success) throw new Error(response.data.message || 'The HRMS API could not update the employee.');
  return mapHrEmployee(response.data.data);
}

export async function listHrDepartments(): Promise<Department[]> {
  const response = await apiDataClient.get<ApiEnvelope<OrgTree>>(endpoints.admin.hrOrgTree);
  if (!response.data.success) throw new Error('The HRMS API could not load departments.');
  return (response.data.data.academicUnits ?? []).flatMap((unit) => unit.departments ?? []);
}

export type HrEmployeeDocumentApiRecord = {
  id: number;
  employeeId: number;
  documentType: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  rejectionReason: string | null;
  createdAt: string;
};

export async function listHrEmployeeDocuments(employeeId: string): Promise<HrEmployeeDocumentApiRecord[]> {
  const response = await apiDataClient.get<ApiEnvelope<HrEmployeeDocumentApiRecord[]>>(endpoints.admin.hrEmployeeDocuments(employeeId));
  if (!response.data.success) throw new Error(response.data.message || 'Unable to load employee documents.');
  return response.data.data;
}

export async function verifyHrEmployeeDocument(documentId: number, action: 'VERIFY' | 'REJECT', rejectionReason?: string): Promise<void> {
  const response = await apiDataClient.post<ApiEnvelope<unknown>>(endpoints.admin.hrDocumentVerify(documentId), { action, ...(rejectionReason ? { rejectionReason } : {}) });
  if (!response.data.success) throw new Error(response.data.message || 'Unable to update document verification.');
}

export type HrEmployeeAddressApiRecord = {
  id: number;
  addressType: 'CURRENT' | 'PERMANENT';
  line1: string;
  line2: string | null;
  city: string;
  district: string | null;
  province: string | null;
  postalCode: string | null;
  country: string;
};

export async function listHrEmployeeAddresses(employeeId: string): Promise<HrEmployeeAddressApiRecord[]> {
  const response = await apiDataClient.get<ApiEnvelope<HrEmployeeAddressApiRecord[]>>(endpoints.admin.hrEmployeeAddresses(employeeId));
  if (!response.data.success) throw new Error(response.data.message || 'Unable to load employee addresses.');
  return response.data.data;
}

export async function saveHrEmployeeAddresses(employeeId: string, addresses: Array<{
  addressType: 'CURRENT' | 'PERMANENT';
  line1: string;
  line2?: string;
  city: string;
  district?: string;
  province?: string;
  postalCode?: string;
  country?: string;
}>): Promise<void> {
  const response = await apiDataClient.put<ApiEnvelope<unknown>>(endpoints.admin.hrEmployeeAddresses(employeeId), { addresses });
  if (!response.data.success) throw new Error(response.data.message || 'Unable to save employee addresses.');
}

export type HrEmergencyContactApiRecord = { id: number; name: string; relationship: string; phone: string; alternatePhone: string | null; priority: number };
export type HrDependantApiRecord = { id: number; name: string; relationship: string; dateOfBirth: string | null; isNominee: boolean; nominationSharePercent: number | null };

export async function listHrEmployeeEmergencyContacts(employeeId: string): Promise<HrEmergencyContactApiRecord[]> {
  const response = await apiDataClient.get<ApiEnvelope<HrEmergencyContactApiRecord[]>>(endpoints.admin.hrEmployeeEmergencyContacts(employeeId));
  if (!response.data.success) throw new Error(response.data.message || 'Unable to load emergency contacts.');
  return response.data.data;
}

export async function createHrEmployeeEmergencyContact(employeeId: string, input: { name: string; relationship: string; phone: string; priority?: number }): Promise<void> {
  const response = await apiDataClient.post<ApiEnvelope<unknown>>(endpoints.admin.hrEmployeeEmergencyContacts(employeeId), input);
  if (!response.data.success) throw new Error(response.data.message || 'Unable to add emergency contact.');
}

export async function listHrEmployeeDependants(employeeId: string): Promise<HrDependantApiRecord[]> {
  const response = await apiDataClient.get<ApiEnvelope<HrDependantApiRecord[]>>(endpoints.admin.hrEmployeeDependants(employeeId));
  if (!response.data.success) throw new Error(response.data.message || 'Unable to load employee dependants.');
  return response.data.data;
}

export async function createHrEmployeeDependant(employeeId: string, input: { name: string; relationship: 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING' | 'OTHER'; dateOfBirth?: string; isNominee?: boolean }): Promise<void> {
  const response = await apiDataClient.post<ApiEnvelope<unknown>>(endpoints.admin.hrEmployeeDependants(employeeId), input);
  if (!response.data.success) throw new Error(response.data.message || 'Unable to add employee dependant.');
}

