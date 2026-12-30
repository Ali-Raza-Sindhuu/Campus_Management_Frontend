import { Suspense } from 'react';
import { BrandLoader } from '@/shared/ui/Loader';
import { Navigate, useRoutes } from 'react-router-dom';
import { lazyPage } from '@/app/lazyPage';
import { AdminShell } from './components/AdminShell';
import { RequireAdmin } from './components/RequireAdmin';

const lazy = lazyPage;

const LoginPage = lazy(() => import('./pages/LoginPage'));
const ChangePasswordPage = lazy(() => import('./pages/ChangePasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AcademicOverviewPage = lazy(() => import('./pages/AcademicOverviewPage'));
const FacultiesPage = lazy(() => import('./pages/FacultiesPage'));
const StructureMapPage = lazy(() => import('./pages/StructureMapPage'));
const TermDetailPage = lazy(() => import('./pages/TermDetailPage'));
const DepartmentsPage = lazy(() => import('./pages/DepartmentsPage'));
const DepartmentDetailPage = lazy(() => import('./pages/DepartmentDetailPage'));
const ProgrammesPage = lazy(() => import('./pages/ProgrammesPage'));
const ProgrammeDetailPage = lazy(() => import('./pages/ProgrammeDetailPage'));
const CoursesPage = lazy(() => import('./pages/CoursesPage'));
const DegreeLevelsPage = lazy(() => import('./pages/DegreeLevelsPage'));
const CurriculaPage = lazy(() => import('./pages/CurriculaPage'));
const CurriculumBuilderPage = lazy(() => import('./pages/CurriculumBuilderPage'));
const GradingPoliciesPage = lazy(() => import('./pages/GradingPoliciesPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const AcademicCalendarAdminPage = lazy(() => import('./pages/AcademicCalendarAdminPage'));
const BatchesPage = lazy(() => import('./pages/BatchesPage'));
const BatchDetailPage = lazy(() => import('./pages/BatchDetailPage'));
const OfferingsPage = lazy(() => import('./pages/OfferingsPage'));
const ClassSectionsPage = lazy(() => import('./pages/ClassSectionsPage'));
const TimetablePage = lazy(() => import('./pages/TimetablePage'));
const WorkloadPage = lazy(() => import('./pages/WorkloadPage'));
const ModulePreviewPage = lazy(() => import('./pages/ModulePreviewPage'));
const SecurityCenterPage = lazy(() => import('./pages/SecurityCenterPage'));
const CampusBuildingsPage = lazy(() => import('./pages/CampusBuildingsPage'));
const CampusBuildingPage = lazy(() => import('./pages/CampusBuildingPage'));
const CampusRoomsPage = lazy(() => import('./pages/CampusRoomsPage'));
const CampusRoomPage = lazy(() => import('./pages/CampusRoomPage'));
const CampusBookingsPage = lazy(() => import('./pages/CampusBookingsPage'));
const CampusMaintenancePage = lazy(() => import('./pages/CampusMaintenancePage'));
const CampusAssetsPage = lazy(() => import('./pages/CampusAssetsPage'));
const WebsitePagesPage = lazy(() => import('./pages/WebsitePagesPage'));
const WebsitePagePage = lazy(() => import('./pages/WebsitePagePage'));
const WebsitePostsPage = lazy(() => import('./pages/WebsitePostsPage'));
const WebsitePostPage = lazy(() => import('./pages/WebsitePostPage'));
const WebsiteContentPage = lazy(() => import('./pages/WebsiteContentPage'));
const WebsiteMessagesPage = lazy(() => import('./pages/WebsiteMessagesPage'));
const SettingsInstitutionPage = lazy(() => import('./pages/SettingsInstitutionPage'));
const SettingsNumbersPage = lazy(() => import('./pages/SettingsNumbersPage'));
const SettingsDocumentsPage = lazy(() => import('./pages/SettingsDocumentsPage'));
const SettingsRulesPage = lazy(() => import('./pages/SettingsRulesPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const LibraryTitlePage = lazy(() => import('./pages/LibraryTitlePage'));
const LibraryDeskPage = lazy(() => import('./pages/LibraryDeskPage'));
const HostelsPage = lazy(() => import('./pages/HostelsPage'));
const HostelApplicationsPage = lazy(() => import('./pages/HostelApplicationsPage'));
const HostelPage = lazy(() => import('./pages/HostelPage'));
const TransportPage = lazy(() => import('./pages/TransportPage'));
const AnnouncementsPage = lazy(() => import('./pages/AnnouncementsPage'));
const SupportTicketsPage = lazy(() => import('./pages/SupportTicketsPage'));
const MyAnnouncementsPage = lazy(() => import('@/portals/shared/AnnouncementsPage'));
const AccessUsersPage = lazy(() => import('./pages/AccessUsersPage'));
const AccessUserPage = lazy(() => import('./pages/AccessUserPage'));
const AccessRolesPage = lazy(() => import('./pages/AccessRolesPage'));
const AccessRolePage = lazy(() => import('./pages/AccessRolePage'));
const AccessPermissionsPage = lazy(() => import('./pages/AccessPermissionsPage'));
const AccessSessionsPage = lazy(() => import('./pages/AccessSessionsPage'));
const AccessAuditPage = lazy(() => import('./pages/AccessAuditPage'));
const AdmissionsDashboardPage = lazy(() => import('./pages/AdmissionsDashboardPage'));
const AdmissionCyclesPage = lazy(() => import('./pages/AdmissionCyclesPage'));
const AdmissionCycleSeatsPage = lazy(() => import('./pages/AdmissionCycleSeatsPage'));
const AdmissionsSetupPage = lazy(() => import('./pages/AdmissionsSetupPage'));
const AdmissionsLeadsPage = lazy(() => import('./pages/AdmissionsLeadsPage'));
const AdmissionsApplicationsPage = lazy(() => import('./pages/AdmissionsApplicationsPage'));
const AdmissionApplicationDetailPage = lazy(() => import('./pages/AdmissionApplicationDetailPage'));
const AdmissionWalkInPage = lazy(() => import('./pages/AdmissionWalkInPage'));
const AdmissionsScrutinyPage = lazy(() => import('./pages/AdmissionsScrutinyPage'));
const AdmissionsTestsPage = lazy(() => import('./pages/AdmissionsTestsPage'));
const AdmissionsInterviewsPage = lazy(() => import('./pages/AdmissionsInterviewsPage'));
const AdmissionsMeritPage = lazy(() => import('./pages/AdmissionsMeritPage'));
const AdmissionsOffersPage = lazy(() => import('./pages/AdmissionsOffersPage'));
const AdmissionsGrievancesPage = lazy(() => import('./pages/AdmissionsGrievancesPage'));
const StudentsPage = lazy(() => import('./pages/StudentsPage'));
const StudentProjectsPage = lazy(() => import('./pages/StudentProjectsPage'));
const StudentLettersPage = lazy(() => import('./pages/StudentLettersPage'));
const StudentDetailPage = lazy(() => import('./pages/StudentDetailPage'));
const StudentRequestsPage = lazy(() => import('./pages/StudentRequestsPage'));
const StudentHoldsPage = lazy(() => import('./pages/StudentHoldsPage'));
const StudentDisciplinePage = lazy(() => import('./pages/StudentDisciplinePage'));
const StudentIdCardsPage = lazy(() => import('./pages/StudentIdCardsPage'));
const StudentClearancePage = lazy(() => import('./pages/StudentClearancePage'));
const StudentImportPage = lazy(() => import('./pages/StudentImportPage'));
const TermActivationPage = lazy(() => import('./pages/TermActivationPage'));
const RegistrationWindowsPage = lazy(() => import('./pages/RegistrationWindowsPage'));
const RegistrationEnrollmentsPage = lazy(() => import('./pages/RegistrationEnrollmentsPage'));
const RegistrationRequestsPage = lazy(() => import('./pages/RegistrationRequestsPage'));
const RegistrationAttendancePage = lazy(() => import('./pages/RegistrationAttendancePage'));
const ExamSchedulePage = lazy(() => import('./pages/ExamSchedulePage'));
const ExamEligibilityPage = lazy(() => import('./pages/ExamEligibilityPage'));
const ExamSeatingPage = lazy(() => import('./pages/ExamSeatingPage'));
const ExamResultsPage = lazy(() => import('./pages/ExamResultsPage'));
const ExamGradeChangesPage = lazy(() => import('./pages/ExamGradeChangesPage'));
const ExamTranscriptsPage = lazy(() => import('./pages/ExamTranscriptsPage'));
const ExamDegreeAuditPage = lazy(() => import('./pages/ExamDegreeAuditPage'));
const ExamConvocationPage = lazy(() => import('./pages/ExamConvocationPage'));
const HrDashboardPage = lazy(() => import('./pages/HrDashboardPage'));
const HrEmployeesPage = lazy(() => import('./pages/HrEmployeesPage'));
const HrEmployeeFormPage = lazy(() => import('./pages/HrEmployeeFormPage'));
const HrEmployeeProfilePage = lazy(() => import('./pages/HrEmployeeProfilePage'));
const HrLeavePage = lazy(() => import('./pages/HrLeavePage'));
const HrAttendancePage = lazy(() => import('./pages/HrAttendancePage'));
const HrRecruitmentPage = lazy(() => import('./pages/HrRecruitmentPage'));
const HrOnboardingPage = lazy(() => import('./pages/HrOnboardingPage'));
const HrContractsPage = lazy(() => import('./pages/HrContractsPage'));
const HrPayrollPage = lazy(() => import('./pages/HrPayrollPage'));
const FinanceOverviewPage = lazy(() => import('./pages/FinanceOverviewPage'));
const FinanceFeeSetupPage = lazy(() => import('./pages/FinanceFeeSetupPage'));
const FinanceVouchersPage = lazy(() => import('./pages/FinanceVouchersPage'));
const FinanceInvoicePage = lazy(() => import('./pages/FinanceInvoicePage'));
const FinancePaymentsPage = lazy(() => import('./pages/FinancePaymentsPage'));
const FinanceReconciliationPage = lazy(() => import('./pages/FinanceReconciliationPage'));
const FinanceStudentAccountsPage = lazy(() => import('./pages/FinanceStudentAccountsPage'));
const FinanceScholarshipsPage = lazy(() => import('./pages/FinanceScholarshipsPage'));
const FinanceFinesPage = lazy(() => import('./pages/FinanceFinesPage'));
const FinanceRefundsPage = lazy(() => import('./pages/FinanceRefundsPage'));
const FinanceAccountingPage = lazy(() => import('./pages/FinanceAccountingPage'));
const FinancePurchaseOrdersPage = lazy(() => import('./pages/FinancePurchaseOrdersPage'));
const FinancePayablesPage = lazy(() => import('./pages/FinancePayablesPage'));
const FinanceReportsPage = lazy(() => import('./pages/FinanceReportsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const ReportPage = lazy(() => import('./pages/ReportPage'));
const HrPayrollSetupPage = lazy(() => import('./pages/HrPayrollSetupPage'));
const HrGrowthPage = lazy(() => import('./pages/HrGrowthPage'));
const HrSeparationPage = lazy(() => import('./pages/HrSeparationPage'));
const HrSetupPage = lazy(() => import('./pages/HrSetupPage'));
const ManualFeaturesPage = lazy(() => import('./pages/ManualFeaturesPage'));
const ManualMapPage = lazy(() => import('./pages/ManualMapPage'));
const ManualProductionPage = lazy(() => import('./pages/ManualProductionPage'));
const ManualFlowsPage = lazy(() => import('./pages/ManualFlowsPage'));
const ManualDatabasePage = lazy(() => import('./pages/ManualDatabasePage'));
const ManualDetailsPage = lazy(() => import('./pages/ManualDetailsPage'));

const Loader = () => <BrandLoader className="min-h-screen bg-ink-50" label="Opening admin portal" />;

/** Admin portal — mounted at /admin/* (docs/13) and loaded as its own bundle. Never linked from the public website. */
export default function AdminPortal() {
  const element = useRoutes([
    { path: 'login', element: <LoginPage /> },
    { path: 'change-password', element: <ChangePasswordPage /> },
    {
      element: <RequireAdmin><AdminShell /></RequireAdmin>,
      children: [
        { index: true, element: <DashboardPage /> },
        { path: 'profile', element: <ProfilePage /> },
        { path: 'academic', element: <AcademicOverviewPage /> },
        { path: 'academic/structure', element: <StructureMapPage /> },
        { path: 'academic/faculties', element: <FacultiesPage /> },
        { path: 'academic/departments', element: <DepartmentsPage /> },
        { path: 'academic/departments/:code', element: <DepartmentDetailPage /> },
        { path: 'academic/degree-levels', element: <DegreeLevelsPage /> },
        { path: 'academic/programs', element: <ProgrammesPage /> },
        { path: 'academic/programs/:id', element: <ProgrammeDetailPage /> },
        { path: 'academic/courses', element: <CoursesPage /> },
        { path: 'academic/curricula', element: <CurriculaPage /> },
        { path: 'academic/curricula/:id', element: <CurriculumBuilderPage /> },
        { path: 'academic/grading', element: <GradingPoliciesPage /> },
        { path: 'academic/terms', element: <TermsPage /> },
        { path: 'academic/terms/:id', element: <TermDetailPage /> },
        { path: 'academic/calendar', element: <AcademicCalendarAdminPage /> },
        { path: 'academic/batches', element: <BatchesPage /> },
        { path: 'academic/batches/:id', element: <BatchDetailPage /> },
        { path: 'academic/offerings', element: <OfferingsPage /> },
        { path: 'academic/sections', element: <ClassSectionsPage /> },
        { path: 'academic/timetable', element: <TimetablePage /> },
        { path: 'academic/workload', element: <WorkloadPage /> },
        { path: 'admissions', element: <AdmissionsDashboardPage /> },
        { path: 'admissions/cycles', element: <AdmissionCyclesPage /> },
        { path: 'admissions/cycles/:id/seats', element: <AdmissionCycleSeatsPage /> },
        { path: 'admissions/setup', element: <AdmissionsSetupPage /> },
        { path: 'admissions/leads', element: <AdmissionsLeadsPage /> },
        { path: 'admissions/applications', element: <AdmissionsApplicationsPage /> },
        { path: 'admissions/applications/walk-in', element: <AdmissionWalkInPage /> },
        { path: 'admissions/applications/:id', element: <AdmissionApplicationDetailPage /> },
        { path: 'admissions/scrutiny', element: <AdmissionsScrutinyPage /> },
        { path: 'admissions/tests', element: <AdmissionsTestsPage /> },
        { path: 'admissions/interviews', element: <AdmissionsInterviewsPage /> },
        { path: 'admissions/merit-lists', element: <AdmissionsMeritPage /> },
        { path: 'admissions/offers', element: <AdmissionsOffersPage /> },
        { path: 'admissions/grievances', element: <AdmissionsGrievancesPage /> },
        { path: 'students', element: <StudentsPage /> }, // A-401
        { path: 'students/import', element: <StudentImportPage /> }, // A-411
        { path: 'students/term-activation', element: <TermActivationPage /> }, // A-412
        { path: 'students/status-requests', element: <StudentRequestsPage /> }, // A-404
        { path: 'students/transfers', element: <StudentRequestsPage /> }, // A-404 (Transfers tab)
        { path: 'students/holds', element: <StudentHoldsPage /> }, // A-406
        { path: 'students/discipline', element: <StudentDisciplinePage /> }, // A-407
        { path: 'students/id-cards', element: <StudentIdCardsPage /> }, // A-408
        { path: 'students/projects', element: <StudentProjectsPage /> }, // A-413
        { path: 'students/letters', element: <StudentLettersPage /> }, // A-410
        { path: 'students/clearance', element: <StudentClearancePage /> }, // A-409
        { path: 'students/:id', element: <StudentDetailPage /> }, // A-402
        // Modules with no overview page: a bare /admin/<module> URL opens the module's first page.
        { path: 'registration', element: <Navigate to="/admin/registration/windows" replace /> },
        { path: 'exams', element: <Navigate to="/admin/exams/schedule" replace /> },
        { path: 'access', element: <Navigate to="/admin/access/security" replace /> },
        { path: 'registration/windows', element: <RegistrationWindowsPage /> },
        { path: 'registration/enrollments', element: <RegistrationEnrollmentsPage /> },
        { path: 'registration/add-drop', element: <RegistrationRequestsPage /> },
        { path: 'registration/attendance', element: <RegistrationAttendancePage /> },
        { path: 'exams/schedule', element: <ExamSchedulePage /> }, // A-501
        { path: 'exams/eligibility', element: <ExamEligibilityPage /> }, // A-508
        { path: 'exams/seating', element: <ExamSeatingPage /> }, // A-502
        { path: 'exams/results', element: <ExamResultsPage /> }, // A-503
        { path: 'exams/grade-changes', element: <ExamGradeChangesPage /> }, // A-504
        { path: 'exams/transcripts', element: <ExamTranscriptsPage /> }, // A-505
        { path: 'exams/degree-audit', element: <ExamDegreeAuditPage /> }, // A-506
        { path: 'exams/convocation', element: <ExamConvocationPage /> }, // A-507
        { path: 'finance', element: <FinanceOverviewPage /> }, // A-601
        { path: 'finance/fee-setup', element: <FinanceFeeSetupPage /> }, // A-602
        { path: 'finance/invoices', element: <FinanceVouchersPage /> }, // A-603
        { path: 'finance/invoices/:id', element: <FinanceInvoicePage /> }, // A-603d
        { path: 'finance/payments', element: <FinancePaymentsPage /> }, // A-604
        { path: 'finance/reconciliation', element: <FinanceReconciliationPage /> }, // A-605
        { path: 'finance/accounts', element: <FinanceStudentAccountsPage /> }, // A-614
        { path: 'finance/scholarships', element: <FinanceScholarshipsPage /> }, // A-606
        { path: 'finance/fines', element: <FinanceFinesPage /> }, // A-607
        { path: 'finance/refunds', element: <FinanceRefundsPage /> }, // A-608
        { path: 'finance/accounting', element: <FinanceAccountingPage /> }, // A-609
        { path: 'finance/budgets', element: <FinancePayablesPage section="budgets" /> }, // A-610
        { path: 'finance/vendors', element: <FinancePayablesPage section="vendors" /> }, // A-611
        { path: 'finance/purchase-orders', element: <FinancePurchaseOrdersPage /> }, // A-615
        { path: 'finance/bills', element: <FinancePayablesPage section="bills" /> }, // A-613
        { path: 'finance/reports', element: <FinanceReportsPage /> }, // A-612
        { path: 'hr', element: <HrDashboardPage /> },
        { path: 'hr/employees', element: <HrEmployeesPage /> },
        { path: 'hr/employees/new', element: <HrEmployeeFormPage /> },
        { path: 'hr/employees/:id', element: <HrEmployeeProfilePage /> },
        { path: 'hr/employees/:id/edit', element: <HrEmployeeFormPage /> },
        { path: 'hr/recruitment', element: <HrRecruitmentPage /> },
        { path: 'hr/onboarding', element: <HrOnboardingPage /> },
        { path: 'hr/contracts', element: <HrContractsPage /> },
        { path: 'hr/leave', element: <HrLeavePage /> },
        { path: 'hr/attendance', element: <HrAttendancePage /> },
        { path: 'hr/payroll', element: <HrPayrollPage /> },
        { path: 'hr/payroll/runs/:runId', element: <HrPayrollPage /> },
        { path: 'hr/payroll/setup', element: <HrPayrollSetupPage /> },
        { path: 'hr/appraisals', element: <HrGrowthPage /> },
        { path: 'hr/training', element: <HrGrowthPage /> },
        { path: 'hr/separations', element: <HrSeparationPage /> },
        { path: 'hr/separations/:id', element: <HrSeparationPage /> },
        { path: 'hr/setup', element: <HrSetupPage /> },
        { path: 'access/security', element: <SecurityCenterPage /> },
        { path: 'campus/buildings', element: <CampusBuildingsPage /> }, // A-101
        { path: 'campus/buildings/:id', element: <CampusBuildingPage /> }, // A-103
        { path: 'campus/rooms', element: <CampusRoomsPage /> }, // A-105
        { path: 'campus/rooms/:id', element: <CampusRoomPage /> }, // A-107
        { path: 'campus/room-bookings', element: <CampusBookingsPage /> }, // A-108
        { path: 'campus/maintenance', element: <CampusMaintenancePage /> }, // A-109
        { path: 'campus/assets', element: <CampusAssetsPage /> }, // A-110
        { path: 'website/pages', element: <WebsitePagesPage /> }, // A-901
        { path: 'website/pages/:id', element: <WebsitePagePage /> }, // A-901
        { path: 'website/posts', element: <WebsitePostsPage /> }, // A-902
        { path: 'website/posts/:id', element: <WebsitePostPage /> }, // A-902
        { path: 'website/content', element: <WebsiteContentPage /> }, // A-903
        { path: 'website/messages', element: <WebsiteMessagesPage /> }, // A-904
        { path: 'settings', element: <SettingsInstitutionPage /> }, // A-951
        { path: 'settings/sequences', element: <SettingsNumbersPage /> }, // A-952
        { path: 'settings/templates', element: <SettingsDocumentsPage /> }, // A-953
        { path: 'settings/system', element: <SettingsRulesPage /> }, // A-954
        { path: 'library', element: <LibraryPage /> }, // A-801
        { path: 'library/titles/:id', element: <LibraryTitlePage /> }, // A-801
        { path: 'library/circulation', element: <LibraryDeskPage /> }, // A-802
        { path: 'hostel', element: <HostelsPage /> }, // A-811
        { path: 'hostel/applications', element: <HostelApplicationsPage /> }, // A-812
        { path: 'hostel/:id', element: <HostelPage /> }, // A-811
        { path: 'transport', element: <TransportPage /> }, // A-821
        { path: 'comms/announcements', element: <AnnouncementsPage /> }, // A-911
        { path: 'comms/tickets', element: <SupportTicketsPage /> }, // A-913
        { path: 'reports', element: <ReportsPage /> }, // A-921
        { path: 'reports/:key', element: <ReportPage /> }, // A-921
        { path: 'notifications', element: <MyAnnouncementsPage portal="admin" /> }, // A-003
        { path: 'access/users', element: <AccessUsersPage /> },
        { path: 'access/users/:id', element: <AccessUserPage /> },
        { path: 'access/roles', element: <AccessRolesPage /> },
        { path: 'access/roles/:id', element: <AccessRolePage /> },
        { path: 'access/permissions', element: <AccessPermissionsPage /> },
        { path: 'access/sessions', element: <AccessSessionsPage /> },
        { path: 'access/audit-log', element: <AccessAuditPage /> },
        { path: 'manual', element: <Navigate to="/admin/manual/software-features" replace /> },
        { path: 'manual/software-features', element: <ManualFeaturesPage /> }, // A-981
        { path: 'manual/system-flow', element: <ManualMapPage /> }, // A-982
        { path: 'manual/production-flow', element: <ManualProductionPage /> }, // A-986
        { path: 'manual/modules-flows', element: <ManualFlowsPage /> }, // A-983
        { path: 'manual/system-features-details', element: <ManualDetailsPage /> }, // A-984
        { path: 'manual/database', element: <ManualDatabasePage /> }, // A-985
        { path: '*', element: <ModulePreviewPage /> },
      ],
    },
  ]);
  return <Suspense fallback={<Loader />}>{element}</Suspense>;
}
