import type { AttendanceRecord, Shift, LeavePolicy, LeaveApplication, LeaveBalance, LeaveType } from "./types";
import { TEMPORARY_HRMS_IDENTITIES, temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

export const employees = [
  { id: "EMP-1001", name: "Ayesha Khan", department: "Computer Science" },
  { id: "EMP-1002", name: "Usman Tariq", department: "Finance" },
  { id: "EMP-1004", name: "Hamza Ali", department: "Electrical Engineering" },
  { id: "EMP-1005", name: "Sara Ahmed", department: "Admissions" },
  { id: "EMP-1006", name: "Bilal Shah", department: "Computer Science" },
  { id: "EMP-1007", name: "Maham Raza", department: "Library" },
  { id: "EMP-1008", name: "Zain Abbas", department: "Finance" },
  ...TEMPORARY_HRMS_IDENTITIES.map((identity) => ({
    id: identity.employeeId,
    name: identity.fullName,
    department: identity.departmentName,
  })),
];

export const attendanceRecords: AttendanceRecord[] = [
  { id: "ATT-001", employeeId: "EMP-1001", employeeName: "Ayesha Khan", department: "Computer Science", date: "2026-11-14", checkIn: "08:52", checkOut: "17:04", hours: 8.2, status: "Present" },
  { id: "ATT-002", employeeId: "EMP-1002", employeeName: "Usman Tariq", department: "Finance", date: "2026-11-14", checkIn: "09:18", checkOut: "17:02", hours: 7.7, status: "Late" },
  { id: "ATT-003", employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, department: temporaryHrmsIdentityFor("HR_MANAGER").departmentName, date: "2026-11-14", checkIn: "08:59", checkOut: "13:05", hours: 4.1, status: "Half Day" },
  { id: "ATT-004", employeeId: "EMP-1004", employeeName: "Hamza Ali", department: "Electrical Engineering", date: "2026-11-14", checkIn: "—", checkOut: "—", hours: 0, status: "Absent" },
  { id: "ATT-005", employeeId: "EMP-1005", employeeName: "Sara Ahmed", department: "Admissions", date: "2026-11-14", checkIn: "—", checkOut: "—", hours: 0, status: "On Leave" },
  { id: "ATT-006", employeeId: "EMP-1006", employeeName: "Bilal Shah", department: "Computer Science", date: "2026-11-14", checkIn: "08:43", checkOut: "17:11", hours: 8.5, status: "Present" },
  { id: "ATT-007", employeeId: "EMP-1007", employeeName: "Maham Raza", department: "Library", date: "2026-11-14", checkIn: "09:02", checkOut: "17:00", hours: 7.9, status: "Present" },
  { id: "ATT-008", employeeId: "EMP-1008", employeeName: "Zain Abbas", department: "Finance", date: "2026-11-14", checkIn: "09:24", checkOut: "17:03", hours: 7.6, status: "Late" }
];

export const shifts: Shift[] = [
  { id: "SH-01", name: "Standard Day", startTime: "09:00", endTime: "17:00", graceMinutes: 10, workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"], department: "All Departments", active: true },
  { id: "SH-02", name: "Early Shift", startTime: "08:00", endTime: "16:00", graceMinutes: 5, workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], department: "Library", active: true },
  { id: "SH-03", name: "Evening Support", startTime: "13:00", endTime: "21:00", graceMinutes: 10, workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"], department: "IT Support", active: false }
];

export const leavePolicies: LeavePolicy[] = [
  { id: "LP-01", name: "Annual", annualAllowance: 20, carryForward: 5, requiresDocument: false, description: "Planned annual time off for eligible employees." },
  { id: "LP-02", name: "Casual", annualAllowance: 10, carryForward: 0, requiresDocument: false, description: "Short personal leave for urgent matters." },
  { id: "LP-03", name: "Sick", annualAllowance: 10, carryForward: 0, requiresDocument: true, description: "Medical leave. Supporting documents may be required." },
  { id: "LP-04", name: "Maternity", annualAllowance: 90, carryForward: 0, requiresDocument: true, description: "Maternity leave subject to institutional policy." },
  { id: "LP-05", name: "Paternity", annualAllowance: 7, carryForward: 0, requiresDocument: true, description: "Paternity leave subject to institutional policy." },
  { id: "LP-06", name: "Unpaid", annualAllowance: 0, carryForward: 0, requiresDocument: false, description: "Approved unpaid absence." },
  { id: "LP-07", name: "Study", annualAllowance: 5, carryForward: 0, requiresDocument: true, description: "Leave for approved academic or professional development." }
];

export const leaveApplications: LeaveApplication[] = [
  { id: "LV-2026-0142", employeeId: "EMP-1005", employeeName: "Sara Ahmed", department: "Admissions", type: "Annual", startDate: "2026-11-14", endDate: "2026-11-16", days: 3, reason: "Family commitment out of city.", status: "Approved", appliedOn: "2026-11-05", approver: "Dr. Nadia Saleem" },
  { id: "LV-2026-0143", employeeId: "EMP-1002", employeeName: "Usman Tariq", department: "Finance", type: "Sick", startDate: "2026-11-17", endDate: "2026-11-18", days: 2, reason: "Medical rest advised.", status: "Pending", appliedOn: "2026-11-13", approver: "Mr. Kamran Iqbal", attachment: "medical-note.pdf" },
  { id: "LV-2026-0144", employeeId: "EMP-1001", employeeName: "Ayesha Khan", department: "Computer Science", type: "Casual", startDate: "2026-11-20", endDate: "2026-11-20", days: 1, reason: "Personal appointment.", status: "Pending", appliedOn: "2026-11-14", approver: "Prof. Imran Shah" },
  { id: "LV-2026-0139", employeeId: "EMP-1004", employeeName: "Hamza Ali", department: "Electrical Engineering", type: "Annual", startDate: "2026-10-22", endDate: "2026-10-24", days: 3, reason: "Personal travel.", status: "Rejected", appliedOn: "2026-10-15", approver: "Dr. Nadia Saleem" },
  { id: "LV-2026-0145", employeeId: "EMP-1007", employeeName: "Maham Raza", department: "Library", type: "Study", startDate: "2026-11-24", endDate: "2026-11-25", days: 2, reason: "Attend a professional workshop.", status: "Pending", appliedOn: "2026-11-14", approver: "Ms. Farah Noor", attachment: "workshop-invitation.pdf" }
];

const leaveTypes: LeaveType[] = ["Annual", "Casual", "Sick", "Maternity", "Paternity", "Unpaid", "Study"];
export const leaveBalances: LeaveBalance[] = employees.map((employee, index) => ({
  employeeId: employee.id,
  employeeName: employee.name,
  department: employee.department,
  balances: Object.fromEntries(leaveTypes.map((type, i) => {
    const entitled = leavePolicies.find(p => p.name === type)?.annualAllowance ?? 0;
    const used = (index + i) % 4;
    const pending = (index + i) % 5 === 0 ? 1 : 0;
    return [type, { entitled, used: Math.min(used, entitled), pending }];
  })) as LeaveBalance["balances"]
}));
