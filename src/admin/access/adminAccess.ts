import type { NavItem, NavSection } from '@/config/sidebarCatalog';
import { sidebarCatalog } from '@/config/sidebarCatalog';

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'ADMISSIONS_OFFICER'
  | 'ACADEMIC_MANAGER'
  | 'ACADEMIC_OFFICER'
  | 'FACULTY_DEAN'
  | 'FINANCE_OFFICER'
  | 'FINANCE_MANAGER'
  | 'TREASURER'
  | 'ACCOUNTS_OFFICER'
  | 'PROCUREMENT_OFFICER'
  | 'DEPARTMENT_HEAD'
  | 'HR_MANAGER'
  | 'FACULTY'
  | 'LIBRARIAN'
  | 'STUDENT_SERVICES'
  | 'FACILITIES_MANAGER'
  | 'HOSTEL_WARDEN'
  | 'TRANSPORT_MANAGER'
  | 'AUDITOR';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'export';
export type PagePermissions = Record<PermissionAction, boolean>;

export interface AdminPageDescriptor {
  id: string;
  label: string;
  path: string;
  module: string;
  section: string;
}

export const ADMIN_ROLES: Array<{ id: AdminRole; label: string; description: string }> = [
  { id: 'SUPER_ADMIN', label: 'Super Administrator', description: 'Full access to every administrative module and permission setting.' },
  { id: 'ADMIN', label: 'Administrator', description: 'Broad access to university operations.' },
  { id: 'ADMISSIONS_OFFICER', label: 'Admissions Officer', description: 'Admissions, applicant processing and admissions reports.' },
  { id: 'ACADEMIC_MANAGER', label: 'Academic Manager', description: 'Academic planning, curriculum and academic operations.' },
  { id: 'ACADEMIC_OFFICER', label: 'Academic Officer', description: 'Academic structure, curriculum, timetable, attendance and examinations.' },
  { id: 'FACULTY_DEAN', label: 'Faculty Dean', description: 'Faculty academic planning, programmes and academic oversight.' },
  { id: 'FINANCE_OFFICER', label: 'Finance Officer', description: 'Student billing, payment verification and daily finance operations.' },
  { id: 'FINANCE_MANAGER', label: 'Finance Manager', description: 'Finance operations, expense review and financial management.' },
  { id: 'TREASURER', label: 'Finance Director / Treasurer', description: 'Final financial approvals, oversight and financial reporting.' },
  { id: 'ACCOUNTS_OFFICER', label: 'Accounts Officer', description: 'Chart of accounts, journals, ledger and reconciliation.' },
  { id: 'PROCUREMENT_OFFICER', label: 'Procurement Officer', description: 'Vendor records, purchase requests and procurement processing.' },
  { id: 'DEPARTMENT_HEAD', label: 'Department Head', description: 'Departmental expense requests and first-stage approvals.' },
  { id: 'HR_MANAGER', label: 'HR Manager', description: 'HRMS, employees, faculty and people operations.' },
  { id: 'FACULTY', label: 'Faculty Member', description: 'Read-only academic and teaching workspace access.' },
  { id: 'LIBRARIAN', label: 'Librarian', description: 'Library operations and library reporting.' },
  { id: 'STUDENT_SERVICES', label: 'Student Services Officer', description: 'Student services, resident support and transport coordination.' },
  { id: 'FACILITIES_MANAGER', label: 'Facilities Manager', description: 'Campus buildings, rooms, assets, maintenance, security and utilities.' },
  { id: 'HOSTEL_WARDEN', label: 'Hostel Warden', description: 'Hostel buildings, room allocation, residents, complaints and hostel charges.' },
  { id: 'TRANSPORT_MANAGER', label: 'Transport Manager', description: 'University fleet, routes, student assignments, vehicle maintenance and fuel.' },
  { id: 'AUDITOR', label: 'Auditor', description: 'Read and export access without changing operational records.' },
];

const STORAGE_KEY = 'northbridge-admin-access-matrix-v1';
const ACTIVE_ROLE_KEY = 'northbridge-admin-active-role-v1';
const AUDIT_LOG_KEY = 'northbridge-admin-access-audit-v1';
const serverPermissionCache = new Map<AdminRole, Record<string, PagePermissions>>();
let serverUserPermissions: Record<string, PagePermissions> | null = null;

export function setServerRolePermissions(role: AdminRole, permissions: Record<string, PagePermissions>): void {
  serverPermissionCache.set(role, permissions);
}

export function setServerUserPermissions(permissions: Record<string, PagePermissions> | null): void {
  serverUserPermissions = permissions;
}

export interface AccessAuditEvent {
  id: string; actor: string; role: string; action: string; module: string; target: string; timestamp: string; result: 'Success' | 'Failed'; details?: string;
}

export function getAccessAuditEvents(): AccessAuditEvent[] {
  if (typeof window === 'undefined') return [];
  try { const value = JSON.parse(window.localStorage.getItem(AUDIT_LOG_KEY) ?? '[]'); return Array.isArray(value) ? value : []; } catch { return []; }
}

export function recordAccessAuditEvent(event: Omit<AccessAuditEvent, 'id' | 'timestamp'>): void {
  if (typeof window === 'undefined') return;
  const entry: AccessAuditEvent = { ...event, id: `ACL-${Date.now().toString(36).toUpperCase()}`, timestamp: new Date().toISOString() };
  const events = [entry, ...getAccessAuditEvents()].slice(0, 500);
  window.localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(events));
  window.dispatchEvent(new CustomEvent('northbridge-access-audit-updated'));
}

function flatten(items: NavItem[] = [], section: string): AdminPageDescriptor[] {
  return items.flatMap((item) => {
    if (item.kind === 'link') {
      if (!item.path.startsWith('/admin')) return [];
      return [{
        id: item.id,
        label: item.label,
        path: item.path,
        module: moduleForPath(item.path),
        section,
      }];
    }
    return flatten(item.children ?? [], section);
  });
}

function moduleForPath(path: string): string {
  if (path.startsWith('/admin/admission') || path.startsWith('/admin/admissions')) return 'Admissions';
  if (path.startsWith('/admin/campus-erp/adm')) return 'Admissions';
  if (path.startsWith('/admin/campus-erp/stu')) return 'Student Services';
  if (path.startsWith('/admin/finance')) return 'Finance';
  if (path.startsWith('/admin/administration')) return 'Campus Administration';
  if (path.startsWith('/admin/library')) return 'Library';
  if (path.startsWith('/admin/hostel')) return 'Hostel';
  if (path.startsWith('/admin/transport')) return 'Transport';
  if (path.startsWith('/admin/campus-erp')) return 'Academic Management';
  if (path.startsWith('/admin/hrms')) return 'HRMS';
  if (path.startsWith('/admin/sis')) return 'SIS';
  if (path.startsWith('/admin/reports')) return 'Reports';
  if (path.startsWith('/admin/access-control')) return 'System';
  return 'Workspace';
}

const extraPages: AdminPageDescriptor[] = [
  { id: 'access-control-pages', label: 'Access Control Pages', path: '/admin/access-control/pages', module: 'System', section: 'SECURITY & GOVERNANCE' },
  { id: 'access-control-audit-log', label: 'Access Control Audit Log', path: '/admin/access-control/audit-log', module: 'System', section: 'SECURITY & GOVERNANCE' },
  { id: 'access-control-users', label: 'Users & Group Assignment', path: '/admin/access-control/users', module: 'System', section: 'SECURITY & GOVERNANCE' },
  { id: 'campus-dashboard', label: 'Academic Management Dashboard', path: '/admin/campus-erp', module: 'Academic Management', section: 'CAMPUS ERP' },
  { id: 'campus-institution-profile', label: 'Institution Profile', path: '/admin/campus-erp/setup-institution', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-faculties-departments', label: 'Faculties & Departments', path: '/admin/campus-erp/setup-org', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-program-master', label: 'Program Master', path: '/admin/campus-erp/setup-program-master', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-academic-sessions', label: 'Academic Sessions', path: '/admin/campus-erp/setup-sessions', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-batches', label: 'Batches', path: '/admin/campus-erp/setup-batches', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-sections', label: 'Sections', path: '/admin/campus-erp/setup-sections', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-degree-master', label: 'Degree Master', path: '/admin/campus-erp/setup-degree', module: 'Academic Management', section: 'INSTITUTIONAL SETUP' },
  { id: 'campus-course-catalog', label: 'Course Catalog & Prerequisites', path: '/admin/campus-erp/setup-cat', module: 'Academic Management', section: 'ACADEMICS' },
  { id: 'campus-curriculum-calendar', label: 'Curriculum & Academic Calendar', path: '/admin/campus-erp/setup-acad', module: 'Academic Management', section: 'ACADEMICS' },
  { id: 'campus-grading-policies', label: 'Grading & Academic Policies', path: '/admin/campus-erp/setup-grading', module: 'Academic Management', section: 'ACADEMICS' },
  { id: 'campus-timetable-scheduling', label: 'Timetable & Scheduling', path: '/admin/campus-erp/setup-timetable', module: 'Academic Management', section: 'ACADEMICS' },
];

const basePages = sidebarCatalog.flatMap((section) =>
  flatten(section.items ?? [], section.groupLabel ?? section.key ?? 'ADMIN'),
);
const sisPages: AdminPageDescriptor[] = [
  { id: 'sis-dashboard', label: 'SIS Dashboard', path: '/admin/sis', module: 'SIS', section: 'SIS' },
  { id: 'sis-student-records', label: 'Student Records', path: '/admin/sis/student-records', module: 'SIS', section: 'SIS' },
  { id: 'sis-enrollment', label: 'Course Registration', path: '/admin/sis/enrollment', module: 'SIS', section: 'SIS' },
  { id: 'sis-academic-records', label: 'Academic Records', path: '/admin/sis/academic-records', module: 'SIS', section: 'SIS' },
  { id: 'sis-progression', label: 'Student Progression', path: '/admin/sis/student-progression', module: 'SIS', section: 'SIS' },
  { id: 'sis-attendance', label: 'Student Attendance', path: '/admin/sis/attendance', module: 'SIS', section: 'SIS' },
  { id: 'sis-documents', label: 'Documents & Verification', path: '/admin/sis/documents', module: 'SIS', section: 'SIS' },
  { id: 'sis-discipline', label: 'Discipline & Conduct', path: '/admin/sis/discipline', module: 'SIS', section: 'SIS' },
  { id: 'sis-graduation', label: 'Graduation & Clearance', path: '/admin/sis/graduation', module: 'SIS', section: 'SIS' },
  { id: 'sis-reports-settings', label: 'Reports & Settings', path: '/admin/sis/reports-settings', module: 'SIS', section: 'SIS' },
];

const hrmsPages: AdminPageDescriptor[] = [
  { id: 'hrms-home', label: 'HRMS Dashboard', path: '/admin/hrms', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-add-employee', label: 'Add Employee Page', path: '/admin/hrms/employees/add-employee', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-designations-positions', label: 'Designations Positions Page', path: '/admin/hrms/employees/designations-positions', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-edit-employee', label: 'Edit Employee Page', path: '/admin/hrms/employees/edit-employee', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-employee-directory', label: 'Employee Directory Page', path: '/admin/hrms/employees/employee-directory', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-employee-documents', label: 'Employee Documents Page', path: '/admin/hrms/employees/employee-documents', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-employee-profile', label: 'Employee Profile Page', path: '/admin/hrms/employees/employee-profile', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-employee-status', label: 'Employee Status Page', path: '/admin/hrms/employees/employee-status', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-employees-reporting-hierarchy', label: 'Reporting Hierarchy Page', path: '/admin/hrms/employees/reporting-hierarchy', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-attendance-dashboard-page', label: 'Attendance Dashboard', path: '/admin/hrms/attendance/attendance-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-attendance-leave-reports-page', label: 'Attendance Leave Reports', path: '/admin/hrms/attendance/attendance-leave-reports', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-attendance-records-page', label: 'Attendance Records', path: '/admin/hrms/attendance/attendance-records', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-attendance-regularization-page', label: 'Attendance Regularization', path: '/admin/hrms/attendance/attendance-regularization', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-daily-attendance-page', label: 'Daily Attendance', path: '/admin/hrms/attendance/daily-attendance', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-leave-application-details-page', label: 'Leave Application Details', path: '/admin/hrms/attendance/leave-application-details', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-leave-applications-page', label: 'Leave Applications', path: '/admin/hrms/attendance/leave-applications', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-leave-balances-page', label: 'Leave Balances', path: '/admin/hrms/attendance/leave-balances', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-leave-policies-page', label: 'Leave Policies', path: '/admin/hrms/attendance/leave-policies', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-attendance-shift-management-page', label: 'Shift Management', path: '/admin/hrms/attendance/shift-management', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contract-details-page', label: 'Contract Details', path: '/admin/hrms/contracts/contract-details', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contract-documents-page', label: 'Contract Documents', path: '/admin/hrms/contracts/contract-documents', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contract-renewals-page', label: 'Contract Renewals', path: '/admin/hrms/contracts/contract-renewals', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contract-reports-page', label: 'Contract Reports', path: '/admin/hrms/contracts/contract-reports', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contract-templates-page', label: 'Contract Templates', path: '/admin/hrms/contracts/contract-templates', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contracts-dashboard-page', label: 'Contracts Dashboard', path: '/admin/hrms/contracts/contracts-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-contracts-list-page', label: 'Contracts List', path: '/admin/hrms/contracts/contracts-list', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-create-contract-page', label: 'Create Contract', path: '/admin/hrms/contracts/create-contract', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-probation-reviews-page', label: 'Probation Reviews', path: '/admin/hrms/contracts/probation-reviews', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-contracts-service-history-page', label: 'Service History', path: '/admin/hrms/contracts/service-history', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-academic-qualifications-page', label: 'Academic Qualifications', path: '/admin/hrms/faculty/academic-qualifications', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-faculty-directory-page', label: 'Faculty Directory', path: '/admin/hrms/faculty/faculty-directory', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-faculty-form-page', label: 'Faculty Form', path: '/admin/hrms/faculty/faculty-form', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-faculty-profile-page', label: 'Faculty Profile', path: '/admin/hrms/faculty/faculty-profile', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-faculty-promotions-page', label: 'Faculty Promotions', path: '/admin/hrms/faculty/faculty-promotions', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-faculty-workload-page', label: 'Faculty Workload', path: '/admin/hrms/faculty/faculty-workload', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-publications-research-page', label: 'Publications Research', path: '/admin/hrms/faculty/publications-research', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-research-interests-page', label: 'Research Interests', path: '/admin/hrms/faculty/research-interests', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-faculty-teaching-assignments-page', label: 'Teaching Assignments', path: '/admin/hrms/faculty/teaching-assignments', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-create-payroll-run-page', label: 'Create Payroll Run', path: '/admin/hrms/payroll/create-payroll-run', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-employee-compensation-page', label: 'Employee Compensation', path: '/admin/hrms/payroll/employee-compensation', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-payroll-components-page', label: 'Payroll Components', path: '/admin/hrms/payroll/payroll-components', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-payroll-dashboard-page', label: 'Payroll Dashboard', path: '/admin/hrms/payroll/payroll-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-payroll-reports-page', label: 'Payroll Reports', path: '/admin/hrms/payroll/payroll-reports', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-payroll-run-details-page', label: 'Payroll Run Details', path: '/admin/hrms/payroll/payroll-run-details', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-payroll-runs-page', label: 'Payroll Runs', path: '/admin/hrms/payroll/payroll-runs', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-payslips-page', label: 'Payslips', path: '/admin/hrms/payroll/payslips', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-salary-structures-page', label: 'Salary Structures', path: '/admin/hrms/payroll/salary-structures', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-payroll-tax-statutory-page', label: 'Tax Statutory', path: '/admin/hrms/payroll/tax-statutory', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-competencies-page', label: 'Competencies', path: '/admin/hrms/performance/competencies', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-create-performance-cycle-page', label: 'Create Performance Cycle', path: '/admin/hrms/performance/create-performance-cycle', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-development-plans-page', label: 'Development Plans', path: '/admin/hrms/performance/development-plans', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-feedback360-page', label: 'Feedback360', path: '/admin/hrms/performance/feedback360', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-goals-management-page', label: 'Goals Management', path: '/admin/hrms/performance/goals-management', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-performance-cycles-page', label: 'Performance Cycles', path: '/admin/hrms/performance/performance-cycles', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-performance-dashboard-page', label: 'Performance Dashboard', path: '/admin/hrms/performance/performance-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-performance-reports-page', label: 'Performance Reports', path: '/admin/hrms/performance/performance-reports', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-performance-review-details-page', label: 'Performance Review Details', path: '/admin/hrms/performance/performance-review-details', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-performance-performance-reviews-page', label: 'Performance Reviews', path: '/admin/hrms/performance/performance-reviews', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-candidate-shortlisting-page', label: 'Candidate Shortlisting', path: '/admin/hrms/recruitment/candidate-shortlisting', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-staffing-requisitions-page', label: 'Staffing Requisitions', path: '/admin/hrms/recruitment/staffing-requisitions', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-approval-inbox-page', label: 'HR Approval Inbox', path: '/admin/hrms/recruitment/approval-inbox', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-vacancy-publishing-page', label: 'Vacancy Publishing', path: '/admin/hrms/recruitment/vacancy-publishing', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-create-job-offer-page', label: 'Create Job Offer', path: '/admin/hrms/recruitment/create-job-offer', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-eligibility-screening-page', label: 'Eligibility Screening', path: '/admin/hrms/recruitment/eligibility-screening', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-employee-onboarding-page', label: 'Employee Onboarding', path: '/admin/hrms/recruitment/employee-onboarding', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-interview-dashboard-page', label: 'Interview Dashboard', path: '/admin/hrms/recruitment/interview-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-interview-evaluation-page', label: 'Interview Evaluation', path: '/admin/hrms/recruitment/interview-evaluation', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-job-offer-details-page', label: 'Job Offer Details', path: '/admin/hrms/recruitment/job-offer-details', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-job-offers-page', label: 'Job Offers', path: '/admin/hrms/recruitment/job-offers', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-research-seminar-evaluation-page', label: 'Research Seminar Evaluation', path: '/admin/hrms/recruitment/research-seminar-evaluation', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-schedule-interview-page', label: 'Schedule Interview', path: '/admin/hrms/recruitment/schedule-interview', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-selection-board-page', label: 'Selection Board', path: '/admin/hrms/recruitment/selection-board', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-recruitment-teaching-demonstration-evaluation-page', label: 'Teaching Demonstration Evaluation', path: '/admin/hrms/recruitment/teaching-demonstration-evaluation', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-audit-logs-page', label: 'Audit Logs', path: '/admin/hrms/reports-settings/audit-logs', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-hr-qa-dashboard-page', label: 'HR QA Dashboard', path: '/admin/hrms/reports-settings/hr-qa-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-notification-settings-page', label: 'Notification Settings', path: '/admin/hrms/reports-settings/notification-settings', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-organization-settings-page', label: 'Organization Settings', path: '/admin/hrms/reports-settings/organization-settings', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-report-builder-page', label: 'Report Builder', path: '/admin/hrms/reports-settings/report-builder', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-report-catalog-page', label: 'Report Catalog', path: '/admin/hrms/reports-settings/report-catalog', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-reports-dashboard-page', label: 'Reports Dashboard', path: '/admin/hrms/reports-settings/reports-dashboard', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-roles-permissions-page', label: 'Roles Permissions', path: '/admin/hrms/reports-settings/roles-permissions', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-scheduled-reports-page', label: 'Scheduled Reports', path: '/admin/hrms/reports-settings/scheduled-reports', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-system-preferences-page', label: 'System Preferences', path: '/admin/hrms/reports-settings/system-preferences', module: 'HRMS', section: 'HRMS' },
  { id: 'hrms-reports-settings-workflow-settings-page', label: 'Workflow Settings', path: '/admin/hrms/reports-settings/workflow-settings', module: 'HRMS', section: 'HRMS' }
];

export const ADMIN_PAGE_REGISTRY: AdminPageDescriptor[] = [...basePages, ...extraPages, ...hrmsPages, ...sisPages]
  .filter((page, index, all) => all.findIndex((candidate) => candidate.path === page.path) === index)
  .sort((a, b) => a.module.localeCompare(b.module) || a.label.localeCompare(b.label));

const allAllowed = (): PagePermissions => ({ view: true, create: true, edit: true, delete: true, export: true });
const readOnly = (): PagePermissions => ({ view: true, create: false, edit: false, delete: false, export: true });
const noAccess = (): PagePermissions => ({ view: false, create: false, edit: false, delete: false, export: false });

function defaultPermission(role: AdminRole, page: AdminPageDescriptor): PagePermissions {
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return allAllowed();
  if (page.path === '/admin/dashboard') return readOnly();
  if (role === 'AUDITOR') return readOnly();
  const module = page.module;
  if (module === 'Finance') {
    if (role === 'FINANCE_OFFICER') return { view: true, create: true, edit: true, delete: false, export: true };
    if (role === 'FINANCE_MANAGER' || role === 'TREASURER') return { view: true, create: true, edit: true, delete: false, export: true };
    if (role === 'ACCOUNTS_OFFICER') return page.path === '/admin/finance' ? readOnly() : /chart-of-accounts|general-ledger|journal-entries|bank-accounts|financial-periods|reports|audit-trail/.test(page.path)
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
    if (role === 'PROCUREMENT_OFFICER') return page.path === '/admin/finance' ? readOnly() : /expenses|vendors/.test(page.path)
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
    if (role === 'DEPARTMENT_HEAD') return page.path === '/admin/finance' ? readOnly() : /expenses/.test(page.path)
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  if (module === 'SIS') {
    return ['ACADEMIC_OFFICER', 'STUDENT_SERVICES'].includes(role)
      ? { view: true, create: true, edit: true, delete: false, export: true }
      : noAccess();
  }
  if (module === 'Academic Management') {
    if (['ACADEMIC_MANAGER', 'ACADEMIC_OFFICER', 'FACULTY_DEAN', 'DEPARTMENT_HEAD'].includes(role)) {
      return { view: true, create: true, edit: true, delete: false, export: true };
    }
    return role === 'FACULTY' ? readOnly() : noAccess();
  }
  if (module === 'Student Services') {
    return role === 'STUDENT_SERVICES' ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  const path = page.path;
  if (module === 'Library') return role === 'LIBRARIAN' ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  if (module === 'Campus Administration') return ['STUDENT_SERVICES', 'FACILITIES_MANAGER'].includes(role) ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  if (module === 'Hostel') return ['STUDENT_SERVICES', 'HOSTEL_WARDEN'].includes(role) ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  if (module === 'Transport') return ['STUDENT_SERVICES', 'TRANSPORT_MANAGER'].includes(role) ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  if (role === 'ADMISSIONS_OFFICER') {
    return module === 'Admissions' || module === 'Reports' ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  if (role === 'ACADEMIC_OFFICER') {
    return ['Academic', 'Academic Operations', 'People', 'Reports'].includes(module)
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  if (role === 'FINANCE_OFFICER') {
    return module === 'Finance' || (module === 'Admissions' && /payments|fees|scholarships/.test(path)) || module === 'Reports'
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  if (role === 'HR_MANAGER') {
    return module === 'HRMS' || (module === 'People' && !path.includes('/students')) || module === 'Reports'
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  if (role === 'FACULTY') {
    return module === 'Academic' || module === 'Academic Operations' || (module === 'HRMS' && /faculty|performance/.test(path))
      ? readOnly() : noAccess();
  }
  if (role === 'LIBRARIAN') {
    return module === 'Library' || module === 'Reports' ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  if (role === 'STUDENT_SERVICES') {
    return (module === 'People' && path.includes('/students'))
      || module === 'Campus Operations'
      || module === 'Communications'
      || module === 'Reports'
      ? { view: true, create: true, edit: true, delete: false, export: true } : noAccess();
  }
  return noAccess();
}

type StoredMatrix = Partial<Record<AdminRole, Record<string, Partial<PagePermissions>>>>;

function readMatrix(): StoredMatrix {
  if (typeof window === 'undefined') return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? parsed as StoredMatrix : {};
  } catch {
    return {};
  }
}

export function getRolePermissions(role: AdminRole): Record<string, PagePermissions> {
  const userPermissions = serverUserPermissions;
  if (userPermissions) {
    return Object.fromEntries(ADMIN_PAGE_REGISTRY.map((page) => [
      page.path,
      { ...noAccess(), ...userPermissions[page.path] },
    ]));
  }
  const serverPermissions = serverPermissionCache.get(role);
  if (serverPermissions) {
    return Object.fromEntries(ADMIN_PAGE_REGISTRY.map((page) => [
      page.path,
      { ...noAccess(), ...serverPermissions[page.path] },
    ]));
  }
  const saved = readMatrix()[role] ?? {};
  return Object.fromEntries(ADMIN_PAGE_REGISTRY.map((page) => {
    const defaults = defaultPermission(role, page);
    const override = saved[page.path] ?? {};
    return [page.path, { ...defaults, ...override }];
  }));
}

function matchesPattern(pattern: string, pathname: string): boolean {
  if (pattern === pathname) return true;
  const pParts = pattern.split('/').filter(Boolean);
  const aParts = pathname.split('/').filter(Boolean);
  if (pParts.length !== aParts.length) return false;
  return pParts.every((part, i) => part.startsWith(':') || part === aParts[i]);
}

export function resetRolePermissions(role: AdminRole): Record<string, PagePermissions> {
  if (typeof window !== 'undefined') {
    const matrix = readMatrix();
    delete matrix[role];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(matrix));
    recordAccessAuditEvent({ actor: 'Current Administrator', role, action: 'Permissions reset', module: 'Access Control', target: role, result: 'Success', details: 'Role permissions restored to defaults.' });
    window.dispatchEvent(new CustomEvent('northbridge-permissions-changed', { detail: { role } }));
  }
  return Object.fromEntries(ADMIN_PAGE_REGISTRY.map((page) => [page.path, defaultPermission(role, page)]));
}

export function saveRolePermissions(role: AdminRole, permissions: Record<string, PagePermissions>): void {
  if (typeof window === 'undefined') return;
  const matrix = readMatrix();
  matrix[role] = permissions;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(matrix));
  recordAccessAuditEvent({ actor: 'Current Administrator', role, action: 'Permissions saved', module: 'Access Control', target: role, result: 'Success', details: 'Role permission matrix updated.' });
  window.dispatchEvent(new CustomEvent('northbridge-permissions-changed', { detail: { role } }));
}

export function getActiveAdminRole(): AdminRole {
  if (typeof window === 'undefined') return 'SUPER_ADMIN';
  const value = window.localStorage.getItem(ACTIVE_ROLE_KEY) as AdminRole | null;
  return ADMIN_ROLES.some((role) => role.id === value) ? value as AdminRole : 'SUPER_ADMIN';
}

export function setActiveAdminRole(role: AdminRole): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ACTIVE_ROLE_KEY, role);
    window.dispatchEvent(new CustomEvent('northbridge-permissions-changed', { detail: { role } }));
  }
}

export function canAccessAdminPath(pathname: string, action: PermissionAction = 'view', role = getActiveAdminRole()): boolean {
  if (role === 'SUPER_ADMIN') return true;
  if (pathname.split('#')[0].startsWith('/admin/access-control') && role !== 'ADMIN') return false;

  const routePath = pathname.split('#')[0];
  const exact = ADMIN_PAGE_REGISTRY.find((page) => page.path === pathname);
  if (exact) return getRolePermissions(role)[exact.path]?.[action] ?? false;

  const patternMatch = ADMIN_PAGE_REGISTRY.find((page) => {
    const registeredPath = page.path.split('#')[0];
    return !page.path.includes('#') && registeredPath.includes(':') && matchesPattern(registeredPath, routePath);
  });
  if (patternMatch) return getRolePermissions(role)[patternMatch.path]?.[action] ?? false;

  const parentMatch = ADMIN_PAGE_REGISTRY
    .filter((page) => !page.path.includes('#') && !page.path.includes(':') && (routePath === page.path || routePath.startsWith(`${page.path}/`)))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (parentMatch) return getRolePermissions(role)[parentMatch.path]?.[action] ?? false;

  return role === 'ADMIN';
}

export function canPerformAdminAction(pathname: string, action: Exclude<PermissionAction, 'view'>, role = getActiveAdminRole()): boolean {
  return canAccessAdminPath(pathname, action, role);
}

export function filterAdminNav(sections: NavSection[], role: AdminRole): NavSection[] {
  const filterItems = (items: NavItem[]): NavItem[] => items.flatMap<NavItem>((item) => {
    if (item.kind === 'link') return canAccessAdminPath(item.path, 'view', role) ? [item] : [];
    const children = filterItems(item.children ?? []);
    return children.length ? [{ ...item, children }] : [];
  });
  return (sections ?? []).map((section) => ({ ...section, items: filterItems(section.items ?? []) })).filter((section) => section.items.length > 0);
}
