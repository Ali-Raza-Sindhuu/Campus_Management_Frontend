export type ReportCategory = "HR Overview" | "Employees" | "Attendance" | "Payroll" | "Recruitment" | "Performance" | "Contracts";
export type ReportFormat = "CSV" | "Excel" | "PDF";
export type ReportStatus = "Ready" | "Generating" | "Failed";
export interface ReportDefinition {
  id: string;
  name: string;
  category: ReportCategory;
  description: string;
  lastGenerated: string;
  owner: string;
  format: ReportFormat;
  status: ReportStatus;
}
export interface ScheduledReport {
  id: string;
  reportName: string;
  frequency: "Daily" | "Weekly" | "Monthly" | "Quarterly";
  nextRun: string;
  recipients: string[];
  format: ReportFormat;
  enabled: boolean;
}
export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  module: string;
  target: string;
  timestamp: string;
  ipAddress: string;
  result: "Success" | "Failed";
}
export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  users: number;
  permissions: string[];
  systemRole: boolean;
}
export interface NotificationPreference {
  id: string;
  label: string;
  description: string;
  email: boolean;
  inApp: boolean;
}
export interface OrganizationSettings {
  institutionName: string;
  shortName: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  fiscalYearStart: string;
}
