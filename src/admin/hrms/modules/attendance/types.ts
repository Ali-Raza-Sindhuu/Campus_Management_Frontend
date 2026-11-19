export type AttendanceStatus = "Present" | "Absent" | "Late" | "Half Day" | "On Leave" | "Holiday";
export type LeaveStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";
export type LeaveType = "Annual" | "Casual" | "Sick" | "Maternity" | "Paternity" | "Unpaid" | "Study";
export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  checkIn: string;
  checkOut: string;
  hours: number;
  status: AttendanceStatus;
  note?: string;
}
export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  workingDays: string[];
  department: string;
  active: boolean;
}
export interface LeavePolicy {
  id: string;
  name: LeaveType;
  annualAllowance: number;
  carryForward: number;
  requiresDocument: boolean;
  description: string;
}
export interface LeaveApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedOn: string;
  approver: string;
  attachment?: string;
}
export interface LeaveBalance {
  employeeId: string;
  employeeName: string;
  department: string;
  balances: Record<LeaveType, { entitled: number; used: number; pending: number }>;
}
export interface AttendanceStats {
  present: number;
  absent: number;
  late: number;
  onLeave: number;
  total: number;
}
