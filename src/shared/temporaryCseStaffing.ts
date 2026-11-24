export type TemporaryCseStaffingEmployee = {
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  departmentName: string;
  departmentCode: string;
  facultyName: string;
  facultyCode: string;
  designation: string;
  designationCode: string;
  grade: string;
  positionCode: string;
  joiningDate: string;
  employmentType: "PERMANENT";
  isTemporaryDemo: true;
};

export const TEMPORARY_CSE_ASSISTANT_PROFESSORS: TemporaryCseStaffingEmployee[] = Array.from(
  { length: 10 },
  (_, index) => {
    const sequence = String(index + 1).padStart(2, "0");
    const name = `CSE Demo Faculty ${sequence}`;
    return {
      employeeId: `EMP-DEMO-CSE-AP-${sequence}`,
      firstName: "CSE Demo",
      lastName: `Faculty ${sequence}`,
      fullName: name,
      email: `cse-demo-faculty-${sequence.toLowerCase()}@demo.invalid`,
      departmentName: "Computer Science",
      departmentCode: "CSE",
      facultyName: "Faculty of Computing & Information Technology",
      facultyCode: "FIT",
      designation: "Assistant Professor",
      designationCode: "AC-FAC-01",
      grade: "BPS-19",
      positionCode: "POS-001",
      joiningDate: "2026-01-01",
      employmentType: "PERMANENT",
      isTemporaryDemo: true,
    };
  },
);

export const TEMPORARY_CSE_STAFFING_POSITION = {
  id: "POS-001",
  code: "POS-001",
  title: "Assistant Professor",
  designationCode: "AC-FAC-01",
  department: "Computer Science",
  departmentCode: "CSE",
  faculty: "Faculty of Computing & Information Technology",
  facultyCode: "FIT",
  grade: "BPS-19",
  employmentType: "Permanent",
  authorizedHeadcount: 12,
  filledHeadcount: TEMPORARY_CSE_ASSISTANT_PROFESSORS.length,
  availableHeadcount: 12 - TEMPORARY_CSE_ASSISTANT_PROFESSORS.length,
  status: "Active" as const,
  enforcementMode: "STRICT" as const,
  description: "Teaching, research, and academic supervision. Temporary fictional staffing scenario.",
};
