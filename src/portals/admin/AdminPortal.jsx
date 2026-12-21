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
const RegistrationPage = lazy(() => import('./pages/RegistrationPage'));
const ExamAdminPage = lazy(() => import('./pages/ExamAdminPage'));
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
const FinancePage = lazy(() => import('./pages/FinancePage'));
const HrPayrollSetupPage = lazy(() => import('./pages/HrPayrollSetupPage'));
const HrGrowthPage = lazy(() => import('./pages/HrGrowthPage'));
const HrSeparationPage = lazy(() => import('./pages/HrSeparationPage'));
const HrSetupPage = lazy(() => import('./pages/HrSetupPage'));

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
        { path: 'students', element: <StudentsPage /> },
        { path: 'students/:id', element: <StudentsPage /> },
        { path: 'students/status-requests', element: <StudentsPage /> },
        { path: 'students/transfers', element: <StudentsPage /> },
        { path: 'students/holds', element: <StudentsPage /> },
        { path: 'students/discipline', element: <StudentsPage /> },
        { path: 'students/id-cards', element: <StudentsPage /> },
        { path: 'students/clearance', element: <StudentsPage /> },
        // Modules with no overview page: a bare /admin/<module> URL opens the module's first page.
        { path: 'registration', element: <Navigate to="/admin/registration/windows" replace /> },
        { path: 'exams', element: <Navigate to="/admin/exams/schedule" replace /> },
        { path: 'access', element: <Navigate to="/admin/access/security" replace /> },
        { path: 'registration/windows', element: <RegistrationPage /> },
        { path: 'registration/enrollments', element: <RegistrationPage /> },
        { path: 'registration/add-drop', element: <RegistrationPage /> },
        { path: 'registration/attendance', element: <RegistrationPage /> },
        { path: 'exams/schedule', element: <ExamAdminPage /> },
        { path: 'exams/seating', element: <ExamAdminPage /> },
        { path: 'exams/results', element: <ExamAdminPage /> },
        { path: 'exams/grade-changes', element: <ExamAdminPage /> },
        { path: 'exams/transcripts', element: <ExamAdminPage /> },
        { path: 'exams/degree-audit', element: <ExamAdminPage /> },
        { path: 'exams/convocation', element: <ExamAdminPage /> },
        { path: 'finance', element: <FinancePage /> },
        { path: 'finance/fee-setup', element: <FinancePage section="fee-setup" /> },
        { path: 'finance/invoices', element: <FinancePage section="invoices" /> },
        { path: 'finance/payments', element: <FinancePage section="payments" /> },
        { path: 'finance/accounting', element: <FinancePage section="accounting" /> },
        { path: 'finance/reconciliation', element: <FinancePage section="reconciliation" /> },
        { path: 'finance/scholarships', element: <FinancePage section="scholarships" /> },
        { path: 'finance/refunds', element: <FinancePage section="refunds" /> },
        { path: 'finance/fines', element: <FinancePage section="fines" /> },
        { path: 'finance/budgets', element: <FinancePage section="budgets" /> },
        { path: 'finance/vendors', element: <FinancePage section="vendors" /> },
        { path: 'finance/bills', element: <FinancePage section="bills" /> },
        { path: 'finance/reports', element: <FinancePage section="reports" /> },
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
        { path: '*', element: <ModulePreviewPage /> },
      ],
    },
  ]);
  return <Suspense fallback={<Loader />}>{element}</Suspense>;
}
