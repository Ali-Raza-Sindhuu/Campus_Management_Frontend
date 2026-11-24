import { TEMPORARY_HRMS_IDENTITIES } from "@/shared/temporaryHrmsIdentities";
import { TEMPORARY_CSE_ASSISTANT_PROFESSORS } from "@/shared/temporaryCseStaffing";

export type EmployeeStatus = "Active" | "On Leave" | "Inactive" | "Resigned" | "Candidate" | "Onboarding" | "Suspended" | "Notice" | "Separated" | "Retired" | "Archived";
export type EmployeeDocumentStatus = "Verified" | "Pending Review" | "Rejected";

export interface EmployeeRecord {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  maritalStatus: string;
  nationality: string;
  nationalId: string;
  address: string;
  city: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  department: string;
  designation: string;
  employmentType: string;
  joiningDate: string;
  workLocation: string;
  manager: string;
  status: EmployeeStatus;
  basicSalary: string;
  category?: "FACULTY" | "ADMINISTRATIVE" | "TECHNICAL" | "SUPPORT" | "MANAGEMENT";
  primaryDepartmentId?: number | null;
  recruitmentRole?: string;
  isTemporaryDemo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeeDocument {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  documentName: string;
  category: string;
  uploadedAt: string;
  fileName: string;
  fileSize: string;
  mimeType: string;
  status: EmployeeDocumentStatus;
  notes: string;
  fileData?: string;
}

const employeeStorageKey = "hrms-demo-employees";
const documentStorageKey = "hrms-demo-employee-documents";

export const initialEmployees: EmployeeRecord[] = [
  {
    id: "EMP-1001",
    employeeCode: "EMP-1001",
    firstName: "Ayesha",
    lastName: "Khan",
    fullName: "Ayesha Khan",
    email: "ayesha.khan@university.edu",
    phone: "+92 300 1234567",
    dateOfBirth: "1992-03-12",
    gender: "Female",
    maritalStatus: "Single",
    nationality: "Pakistani",
    nationalId: "35202-1234567-8",
    address: "House 24, Model Town",
    city: "Lahore, Pakistan",
    emergencyName: "Nadia Khan",
    emergencyRelationship: "Sibling",
    emergencyPhone: "+92 321 7654321",
    department: "Computer Science",
    designation: "Assistant Professor",
    employmentType: "Full-time",
    joiningDate: "2021-08-16",
    workLocation: "Main Campus",
    manager: "Dr. Imran Siddiqui",
    status: "Active",
    basicSalary: "",
  },
  {
    id: "EMP-1002",
    employeeCode: "EMP-1002",
    firstName: "Hamza",
    lastName: "Ahmed",
    fullName: "Hamza Ahmed",
    email: "hamza.ahmed@university.edu",
    phone: "+92 301 2345678",
    dateOfBirth: "1994-07-24",
    gender: "Male",
    maritalStatus: "Married",
    nationality: "Pakistani",
    nationalId: "35202-2345678-9",
    address: "Street 8, Johar Town",
    city: "Lahore, Pakistan",
    emergencyName: "Sara Ahmed",
    emergencyRelationship: "Spouse",
    emergencyPhone: "+92 322 8765432",
    department: "Human Resources",
    designation: "HR Officer",
    employmentType: "Full-time",
    joiningDate: "2022-03-07",
    workLocation: "Main Campus",
    manager: "Ms. Sana Iqbal",
    status: "Active",
    basicSalary: "",
  },
  {
    id: "EMP-1003",
    employeeCode: "EMP-1003",
    firstName: "Fatima",
    lastName: "Noor",
    fullName: "Fatima Noor",
    email: "fatima.noor@university.edu",
    phone: "+92 302 3456789",
    dateOfBirth: "1989-05-05",
    gender: "Female",
    maritalStatus: "Married",
    nationality: "Pakistani",
    nationalId: "35202-3456789-0",
    address: "Apartment 12, Garden Town",
    city: "Lahore, Pakistan",
    emergencyName: "Omar Noor",
    emergencyRelationship: "Spouse",
    emergencyPhone: "+92 333 9876543",
    department: "Finance",
    designation: "Accounts Manager",
    employmentType: "Full-time",
    joiningDate: "2019-11-21",
    workLocation: "Finance Block",
    manager: "Mr. Kamran Ali",
    status: "On Leave",
    basicSalary: "",
  },
  {
    id: "EMP-1004", employeeCode: "EMP-1004", firstName: "Usman", lastName: "Tariq", fullName: "Usman Tariq",
    email: "usman.tariq@university.edu", phone: "+92 303 4567890", dateOfBirth: "", gender: "Male",
    maritalStatus: "", nationality: "Pakistani", nationalId: "", address: "", city: "",
    emergencyName: "", emergencyRelationship: "", emergencyPhone: "", department: "Information Technology",
    designation: "IT Support Engineer", employmentType: "Full-time", joiningDate: "2023-01-10",
    workLocation: "Main Campus", manager: "", status: "Active", basicSalary: "",
  },
  {
    id: "EMP-1005", employeeCode: "EMP-1005", firstName: "Zainab", lastName: "Malik", fullName: "Zainab Malik",
    email: "zainab.malik@university.edu", phone: "+92 304 5678901", dateOfBirth: "", gender: "Female",
    maritalStatus: "", nationality: "Pakistani", nationalId: "", address: "", city: "",
    emergencyName: "", emergencyRelationship: "", emergencyPhone: "", department: "Admissions",
    designation: "Admissions Coordinator", employmentType: "Full-time", joiningDate: "2020-06-01",
    workLocation: "Main Campus", manager: "", status: "Inactive", basicSalary: "",
  },
  {
    id: "EMP-1006", employeeCode: "EMP-1006", firstName: "Bilal", lastName: "Hussain", fullName: "Bilal Hussain",
    email: "bilal.hussain@university.edu", phone: "+92 305 6789012", dateOfBirth: "", gender: "Male",
    maritalStatus: "", nationality: "Pakistani", nationalId: "", address: "", city: "",
    emergencyName: "", emergencyRelationship: "", emergencyPhone: "", department: "Computer Science",
    designation: "Lab Engineer", employmentType: "Full-time", joiningDate: "2024-02-12",
    workLocation: "Main Campus", manager: "", status: "Active", basicSalary: "",
  },
  {
    id: "EMP-1007", employeeCode: "EMP-1007", firstName: "Maryam", lastName: "Shah", fullName: "Maryam Shah",
    email: "maryam.shah@university.edu", phone: "+92 306 7890123", dateOfBirth: "", gender: "Female",
    maritalStatus: "", nationality: "Pakistani", nationalId: "", address: "", city: "",
    emergencyName: "", emergencyRelationship: "", emergencyPhone: "", department: "Student Affairs",
    designation: "Student Affairs Officer", employmentType: "Full-time", joiningDate: "2022-09-19",
    workLocation: "Main Campus", manager: "", status: "Resigned", basicSalary: "",
  },
  ...TEMPORARY_HRMS_IDENTITIES.map((identity): EmployeeRecord => ({
    id: identity.employeeId,
    employeeCode: identity.employeeId,
    firstName: identity.firstName,
    lastName: identity.lastName,
    fullName: identity.fullName,
    email: identity.email,
    phone: "",
    dateOfBirth: "",
    gender: "",
    maritalStatus: "",
    nationality: "",
    nationalId: "",
    address: "",
    city: "",
    emergencyName: "",
    emergencyRelationship: "",
    emergencyPhone: "",
    department: identity.departmentName,
    designation: identity.designation,
    employmentType: "Temporary Demo",
    joiningDate: "",
    workLocation: identity.officeName ?? "Main Campus",
    manager: "",
    status: "Active",
    basicSalary: "",
    category: identity.category,
    recruitmentRole: identity.roleName,
    isTemporaryDemo: true,
  })),
  ...TEMPORARY_CSE_ASSISTANT_PROFESSORS.map((employee): EmployeeRecord => ({
    id: employee.employeeId,
    employeeCode: employee.employeeId,
    firstName: employee.firstName,
    lastName: employee.lastName,
    fullName: employee.fullName,
    email: employee.email,
    phone: "",
    dateOfBirth: "",
    gender: "",
    maritalStatus: "",
    nationality: "",
    nationalId: "",
    address: "",
    city: "",
    emergencyName: "",
    emergencyRelationship: "",
    emergencyPhone: "",
    department: employee.departmentName,
    designation: employee.designation,
    employmentType: "Permanent / Regular",
    joiningDate: employee.joiningDate,
    workLocation: "Computer Science Department (Temporary Demo)",
    manager: "Dr. Kamran Siddiqui",
    status: "Active",
    basicSalary: "",
    category: "FACULTY",
    isTemporaryDemo: true,
  })),
];

export const initialEmployeeDocuments: EmployeeDocument[] = [
  {
    id: "DOC-2001", employeeId: "EMP-1001", employeeName: "Ayesha Khan", employeeCode: "EMP-1001",
    department: "Computer Science", documentName: "Appointment Letter", category: "Employment",
    uploadedAt: "2025-10-14", fileName: "ayesha-appointment-letter.pdf", fileSize: "420 KB",
    mimeType: "application/pdf", status: "Verified", notes: "Signed appointment letter received.",
  },
  {
    id: "DOC-2002", employeeId: "EMP-1001", employeeName: "Ayesha Khan", employeeCode: "EMP-1001",
    department: "Computer Science", documentName: "CNIC Copy", category: "Identity",
    uploadedAt: "2025-10-14", fileName: "ayesha-cnic.pdf", fileSize: "310 KB",
    mimeType: "application/pdf", status: "Verified", notes: "Identity document checked.",
  },
  {
    id: "DOC-2003", employeeId: "EMP-1002", employeeName: "Hamza Ahmed", employeeCode: "EMP-1002",
    department: "Human Resources", documentName: "Academic Transcript", category: "Academic",
    uploadedAt: "2025-10-18", fileName: "hamza-transcript.pdf", fileSize: "860 KB",
    mimeType: "application/pdf", status: "Pending Review", notes: "",
  },
  {
    id: "DOC-2004", employeeId: "EMP-1003", employeeName: "Fatima Noor", employeeCode: "EMP-1003",
    department: "Finance", documentName: "Experience Certificate", category: "Experience",
    uploadedAt: "2025-10-20", fileName: "fatima-experience.pdf", fileSize: "540 KB",
    mimeType: "application/pdf", status: "Rejected", notes: "Document is unclear. Please upload a readable copy.",
  },
  {
    id: "DOC-2005", employeeId: "EMP-1004", employeeName: "Usman Tariq", employeeCode: "EMP-1004",
    department: "Information Technology", documentName: "Profile Photograph", category: "Identity",
    uploadedAt: "2025-10-22", fileName: "usman-profile.jpg", fileSize: "190 KB",
    mimeType: "image/jpeg", status: "Pending Review", notes: "",
  },
  {
    id: "DOC-2006", employeeId: "EMP-1005", employeeName: "Zainab Malik", employeeCode: "EMP-1005",
    department: "Admissions", documentName: "Degree Certificate", category: "Academic",
    uploadedAt: "2025-10-25", fileName: "zainab-degree.pdf", fileSize: "720 KB",
    mimeType: "application/pdf", status: "Verified", notes: "Original sighted by HR.",
  },
];

function isEmployeeStatus(value: unknown): value is EmployeeStatus {
  return value === "Active" || value === "On Leave" || value === "Inactive" || value === "Resigned"
    || value === "Candidate" || value === "Onboarding" || value === "Suspended" || value === "Notice"
    || value === "Separated" || value === "Retired" || value === "Archived";
}

function normalizeEmployee(value: Partial<EmployeeRecord> & Record<string, unknown>): EmployeeRecord | null {
  const employeeCode = String(value.employeeCode ?? value.id ?? "").trim();
  if (!employeeCode) return null;
  const name = String(value.fullName ?? value.name ?? `${value.firstName ?? ""} ${value.lastName ?? ""}`).trim();
  const nameParts = name.split(/\s+/);
  const firstName = String(value.firstName ?? nameParts.shift() ?? "");
  const lastName = String(value.lastName ?? nameParts.join(" "));

  return {
    id: String(value.id ?? employeeCode),
    employeeCode,
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`.trim(),
    email: String(value.email ?? ""),
    phone: String(value.phone ?? ""),
    dateOfBirth: String(value.dateOfBirth ?? ""),
    gender: String(value.gender ?? ""),
    maritalStatus: String(value.maritalStatus ?? ""),
    nationality: String(value.nationality ?? "Pakistani"),
    nationalId: String(value.nationalId ?? ""),
    address: String(value.address ?? ""),
    city: String(value.city ?? ""),
    emergencyName: String(value.emergencyName ?? ""),
    emergencyRelationship: String(value.emergencyRelationship ?? ""),
    emergencyPhone: String(value.emergencyPhone ?? ""),
    department: String(value.department ?? ""),
    designation: String(value.designation ?? ""),
    employmentType: String(value.employmentType ?? "Full-time"),
    joiningDate: String(value.joiningDate ?? ""),
    workLocation: String(value.workLocation ?? "Main Campus"),
    manager: String(value.manager ?? ""),
    status: isEmployeeStatus(value.status) ? value.status : "Active",
    basicSalary: String(value.basicSalary ?? ""),
    category: value.category === "FACULTY" || value.category === "ADMINISTRATIVE" || value.category === "TECHNICAL" || value.category === "SUPPORT" || value.category === "MANAGEMENT" ? value.category : undefined,
    primaryDepartmentId: typeof value.primaryDepartmentId === "number" ? value.primaryDepartmentId : null,
    recruitmentRole: typeof value.recruitmentRole === "string" ? value.recruitmentRole : undefined,
    isTemporaryDemo: value.isTemporaryDemo === true,
    createdAt: value.createdAt ? String(value.createdAt) : undefined,
    updatedAt: value.updatedAt ? String(value.updatedAt) : undefined,
  };
}

export function getEmployeeRecords(): EmployeeRecord[] {
  const saved = window.localStorage.getItem(employeeStorageKey);
  if (saved === null) return structuredClone(initialEmployees);
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) throw new Error("Saved employee records have an invalid format.");

  const records = new Map(initialEmployees.map((employee) => [employee.employeeCode, structuredClone(employee)]));
  const temporaryEmployees = new Map(initialEmployees
    .filter((employee) => employee.isTemporaryDemo)
    .map((employee) => [employee.employeeCode, employee]));
  for (const value of parsed) {
    if (!value || typeof value !== "object") continue;
    const employee = normalizeEmployee(value as Partial<EmployeeRecord> & Record<string, unknown>);
    if (employee) {
      const fixedIdentity = temporaryEmployees.get(employee.employeeCode);
      records.set(employee.employeeCode, fixedIdentity ? {
        ...employee,
        id: fixedIdentity.id,
        employeeCode: fixedIdentity.employeeCode,
        firstName: fixedIdentity.firstName,
        lastName: fixedIdentity.lastName,
        fullName: fixedIdentity.fullName,
        email: fixedIdentity.email,
        department: fixedIdentity.department,
        designation: fixedIdentity.designation,
        employmentType: fixedIdentity.employmentType,
        status: fixedIdentity.status,
        category: fixedIdentity.category,
        recruitmentRole: fixedIdentity.recruitmentRole,
        isTemporaryDemo: true,
      } : employee);
    }
  }
  return Array.from(records.values());
}

export function getEmployeeRecord(id: string | undefined): EmployeeRecord | undefined {
  if (!id) return undefined;
  return getEmployeeRecords().find((employee) => employee.id === id || employee.employeeCode === id);
}

export function saveEmployeeRecord(employee: EmployeeRecord, previousId?: string): void {
  const records = getEmployeeRecords();
  const existing = records.find((record) =>
    record.employeeCode === previousId || record.id === previousId
    || record.employeeCode === employee.employeeCode || record.id === employee.id,
  );
  if (existing?.isTemporaryDemo && (
    employee.employeeCode !== existing.employeeCode
    || employee.firstName !== existing.firstName
    || employee.lastName !== existing.lastName
    || employee.fullName !== existing.fullName
    || employee.email !== existing.email
    || employee.department !== existing.department
    || employee.designation !== existing.designation
    || employee.status !== existing.status
  )) {
    throw new Error("Temporary demo identity details and status cannot be changed in the employee directory.");
  }
  const next = records.filter((record) =>
    record.employeeCode !== employee.employeeCode
    && record.id !== employee.id
    && record.employeeCode !== previousId
    && record.id !== previousId,
  );
  next.push({ ...employee, id: employee.id || employee.employeeCode, updatedAt: new Date().toISOString() });
  window.localStorage.setItem(employeeStorageKey, JSON.stringify(next));
}

export function getEmployeeDocuments(): EmployeeDocument[] {
  const saved = window.localStorage.getItem(documentStorageKey);
  if (saved === null) return structuredClone(initialEmployeeDocuments);
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) throw new Error("Saved employee documents have an invalid format.");
  return parsed as EmployeeDocument[];
}

export function saveEmployeeDocuments(documents: EmployeeDocument[]): void {
  const persistentDocuments = documents.map(({ fileData: _fileData, ...document }) => document);
  window.localStorage.setItem(documentStorageKey, JSON.stringify(persistentDocuments));
}

export function employeeName(employee: Pick<EmployeeRecord, "firstName" | "lastName" | "fullName">): string {
  return employee.fullName || `${employee.firstName} ${employee.lastName}`.trim();
}

export function employeeInitials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}
