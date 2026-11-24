import type { ComponentType } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness } from 'lucide-react';
import HRMS_attendance_AttendanceDashboardPage from './modules/attendance/pages/AttendanceDashboardPage';
import HRMS_attendance_AttendanceLeaveReportsPage from './modules/attendance/pages/AttendanceLeaveReportsPage';
import HRMS_attendance_AttendanceRecordsPage from './modules/attendance/pages/AttendanceRecordsPage';
import HRMS_attendance_AttendanceRegularizationPage from './modules/attendance/pages/AttendanceRegularizationPage';
import HRMS_attendance_DailyAttendancePage from './modules/attendance/pages/DailyAttendancePage';
import HRMS_attendance_LeaveApplicationDetailsPage from './modules/attendance/pages/LeaveApplicationDetailsPage';
import HRMS_attendance_LeaveApplicationsPage from './modules/attendance/pages/LeaveApplicationsPage';
import HRMS_attendance_LeaveBalancesPage from './modules/attendance/pages/LeaveBalancesPage';
import HRMS_attendance_LeavePoliciesPage from './modules/attendance/pages/LeavePoliciesPage';
import HRMS_attendance_ShiftManagementPage from './modules/attendance/pages/ShiftManagementPage';
import HRMS_contracts_ContractDetailsPage from './modules/contracts/pages/ContractDetailsPage';
import HRMS_contracts_ContractDocumentsPage from './modules/contracts/pages/ContractDocumentsPage';
import HRMS_contracts_ContractRenewalsPage from './modules/contracts/pages/ContractRenewalsPage';
import HRMS_contracts_ContractReportsPage from './modules/contracts/pages/ContractReportsPage';
import HRMS_contracts_ContractTemplatesPage from './modules/contracts/pages/ContractTemplatesPage';
import HRMS_contracts_ContractsDashboardPage from './modules/contracts/pages/ContractsDashboardPage';
import HRMS_contracts_ContractsListPage from './modules/contracts/pages/ContractsListPage';
import HRMS_contracts_CreateContractPage from './modules/contracts/pages/CreateContractPage';
import HRMS_contracts_ProbationReviewsPage from './modules/contracts/pages/ProbationReviewsPage';
import HRMS_contracts_ServiceHistoryPage from './modules/contracts/pages/ServiceHistoryPage';
import HRMS_faculty_AcademicQualificationsPage from './modules/faculty/pages/AcademicQualificationsPage';
import HRMS_faculty_FacultyDirectoryPage from './modules/faculty/pages/FacultyDirectoryPage';
import HRMS_faculty_FacultyFormPage from './modules/faculty/pages/FacultyFormPage';
import HRMS_faculty_FacultyProfilePage from './modules/faculty/pages/FacultyProfilePage';
import HRMS_faculty_FacultyPromotionsPage from './modules/faculty/pages/FacultyPromotionsPage';
import HRMS_faculty_FacultyWorkloadPage from './modules/faculty/pages/FacultyWorkloadPage';
import HRMS_faculty_PublicationsResearchPage from './modules/faculty/pages/PublicationsResearchPage';
import HRMS_faculty_ResearchInterestsPage from './modules/faculty/pages/ResearchInterestsPage';
import HRMS_faculty_TeachingAssignmentsPage from './modules/faculty/pages/TeachingAssignmentsPage';
import HRMS_payroll_CreatePayrollRunPage from './modules/payroll/pages/CreatePayrollRunPage';
import HRMS_payroll_EmployeeCompensationPage from './modules/payroll/pages/EmployeeCompensationPage';
import HRMS_payroll_PayrollComponentsPage from './modules/payroll/pages/PayrollComponentsPage';
import HRMS_payroll_PayrollDashboardPage from './modules/payroll/pages/PayrollDashboardPage';
import HRMS_payroll_PayrollReportsPage from './modules/payroll/pages/PayrollReportsPage';
import HRMS_payroll_PayrollRunDetailsPage from './modules/payroll/pages/PayrollRunDetailsPage';
import HRMS_payroll_PayrollRunsPage from './modules/payroll/pages/PayrollRunsPage';
import HRMS_payroll_PayslipsPage from './modules/payroll/pages/PayslipsPage';
import HRMS_payroll_SalaryStructuresPage from './modules/payroll/pages/SalaryStructuresPage';
import HRMS_payroll_TaxStatutoryPage from './modules/payroll/pages/TaxStatutoryPage';
import HRMS_performance_CompetenciesPage from './modules/performance/pages/CompetenciesPage';
import HRMS_performance_CreatePerformanceCyclePage from './modules/performance/pages/CreatePerformanceCyclePage';
import HRMS_performance_DevelopmentPlansPage from './modules/performance/pages/DevelopmentPlansPage';
import HRMS_performance_Feedback360Page from './modules/performance/pages/Feedback360Page';
import HRMS_performance_GoalsManagementPage from './modules/performance/pages/GoalsManagementPage';
import HRMS_performance_PerformanceCyclesPage from './modules/performance/pages/PerformanceCyclesPage';
import HRMS_performance_PerformanceDashboardPage from './modules/performance/pages/PerformanceDashboardPage';
import HRMS_performance_PerformanceReportsPage from './modules/performance/pages/PerformanceReportsPage';
import HRMS_performance_PerformanceReviewDetailsPage from './modules/performance/pages/PerformanceReviewDetailsPage';
import HRMS_performance_PerformanceReviewsPage from './modules/performance/pages/PerformanceReviewsPage';
import HRMS_recruitment_CandidateShortlistingPage from './modules/recruitment/pages/CandidateShortlistingPage';
import HRMS_recruitment_CreateJobOfferPage from './modules/recruitment/pages/CreateJobOfferPage';
import HRMS_recruitment_EligibilityScreeningPage from './modules/recruitment/pages/EligibilityScreeningPage';
import HRMS_recruitment_EmployeeOnboardingPage from './modules/recruitment/pages/EmployeeOnboardingPage';
import HRMS_recruitment_InterviewDashboardPage from './modules/recruitment/pages/InterviewDashboardPage';
import HRMS_recruitment_InterviewEvaluationPage from './modules/recruitment/pages/InterviewEvaluationPage';
import HRMS_recruitment_JobOfferDetailsPage from './modules/recruitment/pages/JobOfferDetailsPage';
import HRMS_recruitment_JobOffersPage from './modules/recruitment/pages/JobOffersPage';
import HRMS_recruitment_ResearchSeminarEvaluationPage from './modules/recruitment/pages/ResearchSeminarEvaluationPage';
import HRMS_recruitment_ScheduleInterviewPage from './modules/recruitment/pages/ScheduleInterviewPage';
import HRMS_recruitment_SelectionBoardPage from './modules/recruitment/pages/SelectionBoardPage';
import HRMS_recruitment_TeachingDemonstrationEvaluationPage from './modules/recruitment/pages/TeachingDemonstrationEvaluationPage';
import StaffingRequisitionPage from './modules/recruitment/pages/StaffingRequisitionPage';
import ApprovalInboxPage from './modules/recruitment/pages/ApprovalInboxPage';
import VacancyPublishingPage from './modules/recruitment/pages/VacancyPublishingPage';
import HrQaDashboardPage from './modules/reports-settings/pages/HrQaDashboardPage';
import HRMS_reports_settings_AuditLogsPage from './modules/reports-settings/pages/AuditLogsPage';
import HRMS_reports_settings_NotificationSettingsPage from './modules/reports-settings/pages/NotificationSettingsPage';
import HRMS_reports_settings_OrganizationSettingsPage from './modules/reports-settings/pages/OrganizationSettingsPage';
import HRMS_reports_settings_ReportBuilderPage from './modules/reports-settings/pages/ReportBuilderPage';
import HRMS_reports_settings_ReportCatalogPage from './modules/reports-settings/pages/ReportCatalogPage';
import HRMS_reports_settings_ReportsDashboardPage from './modules/reports-settings/pages/ReportsDashboardPage';
import HRMS_reports_settings_RolesPermissionsPage from './modules/reports-settings/pages/RolesPermissionsPage';
import HRMS_reports_settings_ScheduledReportsPage from './modules/reports-settings/pages/ScheduledReportsPage';
import HRMS_reports_settings_SystemPreferencesPage from './modules/reports-settings/pages/SystemPreferencesPage';
import HRMS_reports_settings_WorkflowSettingsPage from './modules/reports-settings/pages/WorkflowSettingsPage';

import HRMS_employees_AddEmployeePage from './modules/employees/pages/AddEmployeePage';
import HRMS_employees_DesignationsPositionsPage from './modules/employees/pages/DesignationsPositionsPage';
import HRMS_employees_EditEmployeePage from './modules/employees/pages/EditEmployeePage';
import HRMS_employees_EmployeeDirectoryPage from './modules/employees/pages/EmployeeDirectoryPage';
import HRMS_employees_EmployeeDocumentsPage from './modules/employees/pages/EmployeeDocumentsPage';
import HRMS_employees_EmployeeProfilePage from './modules/employees/pages/EmployeeProfilePage';
import HRMS_employees_EmployeeStatusPage from './modules/employees/pages/EmployeeStatusPage';
import HRMS_employees_ReportingHierarchyPage from './modules/employees/pages/ReportingHierarchyPage';
import { isHrmsApiEnabled } from '@/lib/dataMode';
import { HrmsApiWorkspacePage } from './HrmsApiWorkspacePage';
import { HrmsRolePermissionsPage } from './modules/reports-settings/HrmsRolePermissionsPage';

const pages: Record<string, ComponentType> = {
  'attendance/attendance-dashboard': HRMS_attendance_AttendanceDashboardPage,
  'attendance/attendance-leave-reports': HRMS_attendance_AttendanceLeaveReportsPage,
  'attendance/attendance-records': HRMS_attendance_AttendanceRecordsPage,
  'attendance/attendance-regularization': HRMS_attendance_AttendanceRegularizationPage,
  'attendance/daily-attendance': HRMS_attendance_DailyAttendancePage,
  'attendance/leave-application-details': HRMS_attendance_LeaveApplicationDetailsPage,
  'attendance/leave-applications': HRMS_attendance_LeaveApplicationsPage,
  'attendance/leave-balances': HRMS_attendance_LeaveBalancesPage,
  'attendance/leave-policies': HRMS_attendance_LeavePoliciesPage,
  'attendance/shift-management': HRMS_attendance_ShiftManagementPage,
  'contracts/contract-details': HRMS_contracts_ContractDetailsPage,
  'contracts/contract-documents': HRMS_contracts_ContractDocumentsPage,
  'contracts/contract-renewals': HRMS_contracts_ContractRenewalsPage,
  'contracts/contract-reports': HRMS_contracts_ContractReportsPage,
  'contracts/contract-templates': HRMS_contracts_ContractTemplatesPage,
  'contracts/contracts-dashboard': HRMS_contracts_ContractsDashboardPage,
  'contracts/contracts-list': HRMS_contracts_ContractsListPage,
  'contracts/create-contract': HRMS_contracts_CreateContractPage,
  'contracts/probation-reviews': HRMS_contracts_ProbationReviewsPage,
  'contracts/service-history': HRMS_contracts_ServiceHistoryPage,
  'faculty/academic-qualifications': HRMS_faculty_AcademicQualificationsPage,
  'faculty/faculty-directory': HRMS_faculty_FacultyDirectoryPage,
  'faculty/faculty-form': HRMS_faculty_FacultyFormPage,
  'faculty/faculty-profile': HRMS_faculty_FacultyProfilePage,
  'faculty/faculty-promotions': HRMS_faculty_FacultyPromotionsPage,
  'faculty/faculty-workload': HRMS_faculty_FacultyWorkloadPage,
  'faculty/publications-research': HRMS_faculty_PublicationsResearchPage,
  'faculty/research-interests': HRMS_faculty_ResearchInterestsPage,
  'faculty/teaching-assignments': HRMS_faculty_TeachingAssignmentsPage,
  'payroll/create-payroll-run': HRMS_payroll_CreatePayrollRunPage,
  'payroll/employee-compensation': HRMS_payroll_EmployeeCompensationPage,
  'payroll/payroll-components': HRMS_payroll_PayrollComponentsPage,
  'payroll/payroll-dashboard': HRMS_payroll_PayrollDashboardPage,
  'payroll/payroll-reports': HRMS_payroll_PayrollReportsPage,
  'payroll/payroll-run-details': HRMS_payroll_PayrollRunDetailsPage,
  'payroll/payroll-runs': HRMS_payroll_PayrollRunsPage,
  'payroll/payslips': HRMS_payroll_PayslipsPage,
  'payroll/salary-structures': HRMS_payroll_SalaryStructuresPage,
  'payroll/tax-statutory': HRMS_payroll_TaxStatutoryPage,
  'performance/competencies': HRMS_performance_CompetenciesPage,
  'performance/create-performance-cycle': HRMS_performance_CreatePerformanceCyclePage,
  'performance/development-plans': HRMS_performance_DevelopmentPlansPage,
  'performance/feedback360': HRMS_performance_Feedback360Page,
  'performance/goals-management': HRMS_performance_GoalsManagementPage,
  'performance/performance-cycles': HRMS_performance_PerformanceCyclesPage,
  'performance/performance-dashboard': HRMS_performance_PerformanceDashboardPage,
  'performance/performance-reports': HRMS_performance_PerformanceReportsPage,
  'performance/performance-review-details': HRMS_performance_PerformanceReviewDetailsPage,
  'performance/performance-reviews': HRMS_performance_PerformanceReviewsPage,
  'recruitment/candidate-shortlisting': HRMS_recruitment_CandidateShortlistingPage,
  'recruitment/create-job-offer': HRMS_recruitment_CreateJobOfferPage,
  'recruitment/eligibility-screening': HRMS_recruitment_EligibilityScreeningPage,
  'recruitment/employee-onboarding': HRMS_recruitment_EmployeeOnboardingPage,
  'recruitment/interview-dashboard': HRMS_recruitment_InterviewDashboardPage,
  'recruitment/interview-evaluation': HRMS_recruitment_InterviewEvaluationPage,
  'recruitment/job-offer-details': HRMS_recruitment_JobOfferDetailsPage,
  'recruitment/job-offers': HRMS_recruitment_JobOffersPage,
  'recruitment/research-seminar-evaluation': HRMS_recruitment_ResearchSeminarEvaluationPage,
  'recruitment/schedule-interview': HRMS_recruitment_ScheduleInterviewPage,
  'recruitment/selection-board': HRMS_recruitment_SelectionBoardPage,
  'recruitment/teaching-demonstration-evaluation': HRMS_recruitment_TeachingDemonstrationEvaluationPage,
  'recruitment/staffing-requisitions': StaffingRequisitionPage,
  'recruitment/approval-inbox': ApprovalInboxPage,
  'recruitment/vacancy-publishing': VacancyPublishingPage,
  'recruitment/requisition-details': StaffingRequisitionPage,
  'reports-settings/hr-qa-dashboard': HrQaDashboardPage,
  'reports-settings/audit-logs': HRMS_reports_settings_AuditLogsPage,
  'reports-settings/notification-settings': HRMS_reports_settings_NotificationSettingsPage,
  'reports-settings/organization-settings': HRMS_reports_settings_OrganizationSettingsPage,
  'reports-settings/report-builder': HRMS_reports_settings_ReportBuilderPage,
  'reports-settings/report-catalog': HRMS_reports_settings_ReportCatalogPage,
  'reports-settings/reports-dashboard': HRMS_reports_settings_ReportsDashboardPage,
  'reports-settings/roles-permissions': HRMS_reports_settings_RolesPermissionsPage,
  'reports-settings/scheduled-reports': HRMS_reports_settings_ScheduledReportsPage,
  'reports-settings/system-preferences': HRMS_reports_settings_SystemPreferencesPage,
  'reports-settings/workflow-settings': HRMS_reports_settings_WorkflowSettingsPage,
  'employees/add-employee': HRMS_employees_AddEmployeePage,
  'employees/designations-positions': HRMS_employees_DesignationsPositionsPage,
  'employees/edit-employee': HRMS_employees_EditEmployeePage,
  'employees/employee-directory': HRMS_employees_EmployeeDirectoryPage,
  'employees/employee-documents': HRMS_employees_EmployeeDocumentsPage,
  'employees/employee-profile': HRMS_employees_EmployeeProfilePage,
  'employees/employee-status': HRMS_employees_EmployeeStatusPage,
  'employees/reporting-hierarchy': HRMS_employees_ReportingHierarchyPage,
};

export function HRMSModulePage() {
  const { module = '', page = '' } = useParams();
  const Page = pages[`${module}/${page}`];

  const usesDedicatedEmployeeApi = module === 'employees'
    && ['add-employee', 'edit-employee', 'employee-directory', 'employee-documents', 'employee-profile'].includes(page);
  const usesDedicatedRecruitmentPage = module === 'recruitment'
    && ['staffing-requisitions', 'requisition-details', 'approval-inbox', 'vacancy-publishing', 'candidate-shortlisting', 'eligibility-screening', 'interview-dashboard', 'schedule-interview', 'interview-evaluation', 'research-seminar-evaluation', 'teaching-demonstration-evaluation', 'selection-board', 'job-offers', 'job-offer-details', 'create-job-offer', 'employee-onboarding'].includes(page);
  const usesDedicatedQaPage = module === 'reports-settings' && page === 'hr-qa-dashboard';
  if (isHrmsApiEnabled && module === 'reports-settings' && page === 'roles-permissions') return <HrmsRolePermissionsPage />;
  if (isHrmsApiEnabled && Page && !usesDedicatedEmployeeApi && !usesDedicatedRecruitmentPage && !usesDedicatedQaPage) return <HrmsApiWorkspacePage />;

  if (!Page) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <BriefcaseBusiness className="mx-auto size-8 text-sky-700" />
        <h1 className="mt-3 text-lg font-semibold text-slate-900">HRMS page not found</h1>
        <p className="mt-1 text-sm text-slate-500">This HRMS screen is not registered in the standalone workspace.</p>
        <Link to="/admin/hrms" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white"><ArrowLeft className="size-4" />Back to HRMS</Link>
      </div>
    );
  }

  return <Page />;
}
