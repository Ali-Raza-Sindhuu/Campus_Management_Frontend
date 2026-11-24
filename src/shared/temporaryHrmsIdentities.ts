export type TemporaryHrmsIdentity = {
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  roleName: "DEPARTMENT_HEAD" | "DEAN" | "HR_MANAGER";
  responsibility: string;
  designation: string;
  category: "FACULTY" | "MANAGEMENT";
  departmentName: string;
  departmentCode?: string;
  facultyName?: string;
  facultyCode?: string;
  officeName?: string;
  officeCode?: string;
  isTemporaryDemo: true;
};

export const TEMPORARY_HRMS_IDENTITIES: TemporaryHrmsIdentity[] = [
  {
    employeeId: "EMP-HR-1201",
    firstName: "Kamran",
    lastName: "Siddiqui",
    fullName: "Dr. Kamran Siddiqui",
    email: "emp-hr-1201@demo.invalid",
    roleName: "DEPARTMENT_HEAD",
    responsibility: "Department Head (HOD)",
    designation: "Professor",
    category: "FACULTY",
    departmentName: "Computer Science",
    departmentCode: "CSE",
    facultyName: "Faculty of Computing & Information Technology",
    facultyCode: "FIT",
    isTemporaryDemo: true,
  },
  {
    employeeId: "EMP-HR-1202",
    firstName: "Imran",
    lastName: "Shahzad",
    fullName: "Dr. Imran Shahzad",
    email: "emp-hr-1202@demo.invalid",
    roleName: "DEAN",
    responsibility: "Dean",
    designation: "Professor",
    category: "FACULTY",
    departmentName: "Faculty of Computing & Information Technology",
    facultyName: "Faculty of Computing & Information Technology",
    facultyCode: "FIT",
    isTemporaryDemo: true,
  },
  {
    employeeId: "EMP-HR-1204",
    firstName: "Usama",
    lastName: "Ahmed",
    fullName: "Usama Ahmed",
    email: "emp-hr-1204@demo.invalid",
    roleName: "HR_MANAGER",
    responsibility: "HR Manager",
    designation: "HR Manager",
    category: "MANAGEMENT",
    departmentName: "Central HR",
    officeName: "Central HR",
    officeCode: "DEMO-CENTRAL-HR",
    isTemporaryDemo: true,
  },
];

export function temporaryHrmsIdentityFor(roleName: TemporaryHrmsIdentity["roleName"]): TemporaryHrmsIdentity {
  const identity = TEMPORARY_HRMS_IDENTITIES.find((candidate) => candidate.roleName === roleName);
  if (!identity) throw new Error(`Temporary HRMS identity for ${roleName} is missing.`);
  return identity;
}
