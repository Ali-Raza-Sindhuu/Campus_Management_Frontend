import type { ReportDefinition, ScheduledReport, AuditEvent, RoleDefinition, NotificationPreference, OrganizationSettings } from "./types";

export const reports: ReportDefinition[] = [
  { id: "RPT-001", name: "HR Workforce Overview", category: "HR Overview", description: "Headcount, employee status, department distribution, and workforce trends.", lastGenerated: "2026-11-12 09:30", owner: "HR Admin", format: "PDF", status: "Ready" },
  { id: "RPT-002", name: "Employee Master Register", category: "Employees", description: "Employee identifiers, positions, departments, and employment status.", lastGenerated: "2026-11-11 16:10", owner: "HR Admin", format: "Excel", status: "Ready" },
  { id: "RPT-003", name: "Monthly Attendance Summary", category: "Attendance", description: "Attendance, lateness, absence, and approved leave summary.", lastGenerated: "2026-11-10 08:00", owner: "Attendance Officer", format: "Excel", status: "Ready" },
  { id: "RPT-004", name: "Payroll Register", category: "Payroll", description: "Monthly earnings, deductions, and net pay register.", lastGenerated: "2026-11-08 12:15", owner: "Payroll Officer", format: "Excel", status: "Ready" },
  { id: "RPT-005", name: "Recruitment Pipeline", category: "Recruitment", description: "Vacancies, applications, screening, interviews, and offers.", lastGenerated: "2026-11-07 14:40", owner: "Recruitment Lead", format: "PDF", status: "Ready" },
  { id: "RPT-006", name: "Performance Review Completion", category: "Performance", description: "Review cycle progress, completion, ratings, and overdue reviews.", lastGenerated: "2026-11-12 10:00", owner: "HR Admin", format: "CSV", status: "Ready" },
  { id: "RPT-007", name: "Contract Expiry Register", category: "Contracts", description: "Upcoming contract expiries, renewals, and contract status.", lastGenerated: "2026-11-09 11:20", owner: "HR Admin", format: "Excel", status: "Ready" },
  { id: "RPT-008", name: "Department Headcount", category: "Employees", description: "Employee counts grouped by department and employment type.", lastGenerated: "2026-11-06 15:00", owner: "HR Analyst", format: "CSV", status: "Ready" }
];

export const scheduledReports: ScheduledReport[] = [
  { id: "SCH-001", reportName: "HR Workforce Overview", frequency: "Monthly", nextRun: "2026-12-01 08:00", recipients: ["hr.admin@example.edu", "registrar@example.edu"], format: "PDF", enabled: true },
  { id: "SCH-002", reportName: "Monthly Attendance Summary", frequency: "Weekly", nextRun: "2026-11-16 07:30", recipients: ["attendance@example.edu"], format: "Excel", enabled: true },
  { id: "SCH-003", reportName: "Payroll Register", frequency: "Monthly", nextRun: "2026-12-02 09:00", recipients: ["payroll@example.edu"], format: "Excel", enabled: false }
];

export const auditEvents: AuditEvent[] = [
  { id: "AUD-1001", actor: "Ali Raza", action: "Updated employee profile", module: "Employees", target: "EMP-1001 · Ayesha Khan", timestamp: "2026-11-14 09:42:18", ipAddress: "10.10.2.14", result: "Success" },
  { id: "AUD-1002", actor: temporaryHrmsIdentityFor("HR_MANAGER").fullName, action: "Approved contract renewal", module: "Contracts", target: "CON-2026-002", timestamp: "2026-11-14 09:18:03", ipAddress: "10.10.2.21", result: "Success" },
  { id: "AUD-1003", actor: "Usman Tariq", action: "Attempted payroll export", module: "Payroll", target: "Payroll Register", timestamp: "2026-11-14 08:55:41", ipAddress: "10.10.3.08", result: "Failed" },
  { id: "AUD-1004", actor: "Sara Ahmed", action: "Created job requisition", module: "Recruitment", target: "REQ-2026-031", timestamp: "2026-11-13 16:30:12", ipAddress: "10.10.4.11", result: "Success" },
  { id: "AUD-1005", actor: "HR Admin", action: "Changed notification preferences", module: "Settings", target: "Notification preferences", timestamp: "2026-11-13 15:04:55", ipAddress: "10.10.2.14", result: "Success" },
  { id: "AUD-1006", actor: "Unknown", action: "Invalid login attempt", module: "Authentication", target: "admin account", timestamp: "2026-11-13 03:12:09", ipAddress: "203.0.113.42", result: "Failed" },
  { id: "AUD-1007", actor: "Nadia Saleem", action: "Generated attendance report", module: "Reports", target: "RPT-003", timestamp: "2026-11-12 10:21:40", ipAddress: "10.10.5.16", result: "Success" }
];

export const roles: RoleDefinition[] = [
  { id: "ROLE-01", name: "Super Admin", description: "Full system administration and configuration access.", users: 2, permissions: ["All modules", "Manage users", "Manage roles", "System settings", "Audit logs"], systemRole: true },
  { id: "ROLE-02", name: "HR Admin", description: "Manage HR operations across approved modules.", users: 5, permissions: ["Employees", "Recruitment", "Faculty", "Attendance", "Contracts", "Performance", "Reports"], systemRole: true },
  { id: "ROLE-03", name: "Payroll Officer", description: "Process payroll and access compensation records.", users: 3, permissions: ["Payroll", "Employee read access", "Payroll reports"], systemRole: true },
  { id: "ROLE-04", name: "Department Head", description: "Review records and requests within assigned department.", users: 12, permissions: ["Department employees", "Leave approvals", "Performance reviews", "Department reports"], systemRole: false },
  { id: "ROLE-05", name: "Employee", description: "Access own profile, attendance, leave, and payslips.", users: 226, permissions: ["Own profile", "Own attendance", "Leave requests", "Own payslips"], systemRole: true }
];

export const notificationPreferences: NotificationPreference[] = [
  { id: "NTF-01", label: "Leave request updates", description: "When a leave request is submitted, approved, or rejected.", email: true, inApp: true },
  { id: "NTF-02", label: "Contract expiry reminders", description: "Upcoming contract end dates and renewal deadlines.", email: true, inApp: true },
  { id: "NTF-03", label: "Payroll processing alerts", description: "Payroll run status, exceptions, and approval requests.", email: true, inApp: true },
  { id: "NTF-04", label: "Performance review reminders", description: "Review cycle deadlines and pending assessments.", email: false, inApp: true },
  { id: "NTF-05", label: "Recruitment workflow updates", description: "Candidate stage changes, interview schedules, and offers.", email: false, inApp: true },
  { id: "NTF-06", label: "Security alerts", description: "Unusual login activity and important account security events.", email: true, inApp: true }
];

export const organizationSettings: OrganizationSettings = {
  institutionName: "Example University",
  shortName: "EU",
  timezone: "Asia/Karachi",
  currency: "PKR",
  dateFormat: "DD/MM/YYYY",
  fiscalYearStart: "07-01"
};
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

