import { lazy, Suspense } from 'react';
import { Navigate, useLocation, useParams, type RouteObject } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store as campusStore } from '@/apps/campus-erp/store';
import { AuthLayout } from '@/layouts/AuthLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AdminLayout } from '@/admin/layouts/AdminLayout';
import { AdminLoginPage } from '@/admin/auth/pages/AdminLoginPage';
import { AdminDashboardPage } from '@/admin/dashboard/pages/AdminDashboardPage';
import { AdminProfilePage } from '@/admin/profile/AdminProfilePage';
import { HRMSDashboardPage } from '@/admin/hrms/HRMSDashboardPage';
import { HRMSModulePage } from '@/admin/hrms/HRMSModulePage';
import { SISDashboardPage } from '@/admin/sis/SISDashboardPage';
import { SISModulePage } from '@/admin/sis/SISModulePage';
import { SISStudentRecordsPage } from '@/admin/sis/SISStudentRecordsPage';
import { SISEnrollmentPage } from '@/admin/sis/SISEnrollmentPage';
import { AdminRegistrationPage } from '@/admin/sis/AdminRegistrationPage';
import { SISAcademicRecordsPage } from '@/admin/sis/SISAcademicRecordsPage';
import { SISStudentProgressionPage } from '@/admin/sis/SISStudentProgressionPage';
import { SISAttendancePage } from '@/admin/sis/SISAttendancePage';
import { SISDocumentsPage } from '@/admin/sis/SISDocumentsPage';
import { SISDisciplinePage } from '@/admin/sis/SISDisciplinePage';
import { SISGraduationPage } from '@/admin/sis/SISGraduationPage';
import { SISReportsSettingsPage } from '@/admin/sis/SISReportsSettingsPage';
import { AdminReportsPage } from '@/admin/reports/pages/AdminReportsPage';
import { AdminAccessControlPage } from '@/admin/access/AdminAccessControlPage';
import { AdminAccessPagesPage } from '@/admin/access/AdminAccessPagesPage';
import { AdminAccessAuditLogPage } from '@/admin/access/AdminAccessAuditLogPage';
import { AdminAccessUsersPage } from '@/admin/access/AdminAccessUsersPage';
import { CampusERPWorkspace } from '@/apps/campus-erp/CampusERPWorkspace';
import { PortalManagementPage } from '@/admin/portals/PortalManagementPage';
import { FinanceDashboardPage } from '@/admin/finance/FinanceDashboardPage';
import { FinanceModulePage } from '@/admin/finance/FinanceModulePage';
import { OperationalWorkspacePage } from '@/admin/operations/OperationalWorkspacePage';
import { AdminAdmissionWorkspacePage } from '@/admin/admissions/AdminAdmissionWorkspacePage';
import { AdminScholarshipsPage } from '@/admin/admissions/AdminScholarshipsPage';
import { ModuleWorkspaceSync } from '@/apps/campus-erp/ModuleWorkspaceSync';
import { AdmissionAdvertisementsPage } from '@/admin/admissions/AdmissionAdvertisementsPage';
import { AdmissionCycleProvider } from '@/admin/admissions/components/cycleContext';
import { AcademicDesignPage } from '@/admin/academic/AcademicDesignPage';
import { AcademicDesignCheckPage } from '@/admin/academic/AcademicDesignCheckPage';
import { AcademicResourcePage } from '@/admin/academic/AcademicResourcePage';

const AdmissionCyclesPage = lazy(() => import('@/admin/admissions/pages/AdmissionCyclesPage').then((m) => ({ default: m.AdmissionCyclesPage })));
const AdmissionApplicationsPage = lazy(() => import('@/admin/admissions/pages/AdmissionApplicationsPage').then((m) => ({ default: m.AdmissionApplicationsPage })));
const DocumentScrutinyPage = lazy(() => import('@/admin/admissions/pages/DocumentScrutinyPage').then((m) => ({ default: m.DocumentScrutinyPage })));
const SpecialApplicantsPage = lazy(() => import('@/admin/admissions/pages/SpecialApplicantsPage').then((m) => ({ default: m.SpecialApplicantsPage })));
const LeadsOutreachPage = lazy(() => import('@/admin/admissions/pages/LeadsOutreachPage').then((m) => ({ default: m.LeadsOutreachPage })));
const EntryTestPage = lazy(() => import('@/admin/admissions/pages/EntryTestPage').then((m) => ({ default: m.EntryTestPage })));
const InterviewsReviewsPage = lazy(() => import('@/admin/admissions/pages/InterviewsReviewsPage').then((m) => ({ default: m.InterviewsReviewsPage })));
const MeritListsPage = lazy(() => import('@/admin/admissions/pages/MeritListsPage').then((m) => ({ default: m.MeritListsPage })));
const OffersWaitlistPage = lazy(() => import('@/admin/admissions/pages/OffersWaitlistPage').then((m) => ({ default: m.OffersWaitlistPage })));
const PaymentsPage = lazy(() => import('@/admin/admissions/pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const EnrollmentPage = lazy(() => import('@/admin/admissions/pages/EnrollmentPage').then((m) => ({ default: m.EnrollmentPage })));
const ScholarshipsAidPage = lazy(() => import('@/admin/admissions/pages/ScholarshipsAidPage').then((m) => ({ default: m.ScholarshipsAidPage })));
const GrievancesReportsPage = lazy(() => import('@/admin/admissions/pages/GrievancesReportsPage').then((m) => ({ default: m.GrievancesReportsPage })));
const SISPlaceholderPage = lazy(() => import('@/admin/sis/SISPlaceholderPage').then((module) => ({ default: module.SISPlaceholderPage })));

function AdmissionPageRoute({ children }: { children: React.ReactNode }) {
  return (
    <AdmissionCycleProvider>
      <Suspense fallback={<p className="p-6 text-sm text-ink-muted">Loading Admission workspace…</p>}>
        {children}
      </Suspense>
    </AdmissionCycleProvider>
  );
}

function AdmissionRedirect({ to, tab }: { to: string; tab?: string }) {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (tab && !params.has('tab')) {
    params.set('tab', tab);
  }
  const query = params.toString();
  return <Navigate to={query ? `${to}?${query}` : to} replace />;
}

function SISPlaceholderRoute() {
  return <Suspense fallback={<p className="p-6 text-sm text-ink-muted">Loading SIS workspace…</p>}><SISPlaceholderPage /></Suspense>;
}


function SISRoute({ module }: { module?: boolean }) {
  const params = useParams();
  return (
    <Provider store={campusStore}>
      <ProtectedRoute role="ADMIN">
        <ModuleWorkspaceSync workspace="sis">
          {module ? (params.module === 'student-records' ? <SISStudentRecordsPage /> : params.module === 'enrollment' ? <SISEnrollmentPage /> : params.module === 'academic-records' ? <SISAcademicRecordsPage /> : params.module === 'student-progression' ? <SISStudentProgressionPage /> : params.module === 'attendance' ? <SISAttendancePage /> : params.module === 'documents' ? <SISDocumentsPage /> : params.module === 'discipline' ? <SISDisciplinePage /> : params.module === 'graduation' ? <SISGraduationPage /> : params.module === 'reports-settings' ? <SISReportsSettingsPage /> : <SISModulePage />) : <SISDashboardPage />}
        </ModuleWorkspaceSync>
      </ProtectedRoute>
    </Provider>
  );
}

function CampusERPRoute() {
  return (
    <ProtectedRoute role="ADMIN">
      <CampusERPWorkspace />
    </ProtectedRoute>
  );
}

export const adminRoutes: RouteObject[] = [
  {
    path: 'admin',
    children: [
      { element: <AuthLayout tone="admin" />, children: [{ path: 'login', element: <AdminLoginPage /> }] },
      {
        element: (
          <ProtectedRoute role="ADMIN">
            <AdminLayout />
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'profile', element: <AdminProfilePage /> },
          { path: 'admissions', element: <AdmissionRedirect to="/admin/admission/cycles" /> },
          { path: 'admission', element: <AdmissionRedirect to="/admin/admission/cycles" /> },
          { path: 'admission/cycles', element: <AdmissionPageRoute><AdmissionCyclesPage /></AdmissionPageRoute> },
          { path: 'admission/program-seats', element: <AdmissionRedirect to="/admin/admission/cycles" tab="seats" /> },
          { path: 'admission/eligibility-rules', element: <AdmissionRedirect to="/admin/admission/cycles" tab="eligibility" /> },
          { path: 'admission/merit-formulas', element: <AdmissionRedirect to="/admin/admission/cycles" tab="merit-formula" /> },
          { path: 'admission/document-checklists', element: <AdmissionRedirect to="/admin/admission/cycles" tab="documents" /> },
          { path: 'admission/fee-setup', element: <AdmissionRedirect to="/admin/admission/cycles" tab="fees" /> },
          { path: 'admission/applicants', element: <AdmissionRedirect to="/admin/admission/applications" tab="applicants" /> },
          { path: 'admission/applications', element: <AdmissionPageRoute><AdmissionApplicationsPage /></AdmissionPageRoute> },
          { path: 'admission/scrutiny', element: <AdmissionPageRoute><DocumentScrutinyPage /></AdmissionPageRoute> },
          { path: 'admission/special-applicants', element: <AdmissionPageRoute><SpecialApplicantsPage /></AdmissionPageRoute> },
          { path: 'admission/transfer-credits', element: <AdmissionRedirect to="/admin/admission/special-applicants" tab="transfer" /> },
          { path: 'admission/leads', element: <AdmissionPageRoute><LeadsOutreachPage /></AdmissionPageRoute> },
          { path: 'admission/communications', element: <AdmissionRedirect to="/admin/admission/leads" tab="communications" /> },
          { path: 'admission/tests', element: <AdmissionPageRoute><EntryTestPage /></AdmissionPageRoute> },
          { path: 'admission/roll-slips', element: <AdmissionRedirect to="/admin/admission/tests" tab="slips" /> },
          { path: 'admission/test-marks', element: <AdmissionRedirect to="/admin/admission/tests" tab="marks" /> },
          { path: 'admission/interviews', element: <AdmissionPageRoute><InterviewsReviewsPage /></AdmissionPageRoute> },
          { path: 'admission/committee-reviews', element: <AdmissionRedirect to="/admin/admission/interviews" tab="committee" /> },
          { path: 'admission/merit-lists', element: <AdmissionPageRoute><MeritListsPage /></AdmissionPageRoute> },
          { path: 'admission/offers', element: <AdmissionPageRoute><OffersWaitlistPage /></AdmissionPageRoute> },
          { path: 'admission/waitlist', element: <AdmissionRedirect to="/admin/admission/offers" tab="waitlist" /> },
          { path: 'admission/payments', element: <AdmissionPageRoute><PaymentsPage /></AdmissionPageRoute> },
          { path: 'admission/challans', element: <AdmissionRedirect to="/admin/admission/payments" tab="challans" /> },
          { path: 'admission/enrollment', element: <AdmissionPageRoute><EnrollmentPage /></AdmissionPageRoute> },
          { path: 'admission/scholarships', element: <AdmissionPageRoute><ScholarshipsAidPage /></AdmissionPageRoute> },
          { path: 'admission/scholarship-schemes', element: <AdmissionRedirect to="/admin/admission/scholarships" tab="schemes" /> },
          { path: 'admission/scholarship-applications', element: <AdmissionRedirect to="/admin/admission/scholarships" tab="applications" /> },
          { path: 'admission/scholarship-awards', element: <AdmissionRedirect to="/admin/admission/scholarships" tab="awards" /> },
          { path: 'admission/support', element: <AdmissionPageRoute><GrievancesReportsPage /></AdmissionPageRoute> },
          { path: 'admission/grievances', element: <AdmissionRedirect to="/admin/admission/support" tab="grievances" /> },
          { path: 'admission/reports', element: <AdmissionRedirect to="/admin/admission/support" tab="reports" /> },
          { path: 'admission/advertisements', element: <AdmissionAdvertisementsPage /> },
          { path: 'admission/:module', element: <AdminAdmissionWorkspacePage /> },
          { path: 'admission/:module/:id', element: <AdminAdmissionWorkspacePage /> },
          { path: 'scholarships', element: <AdminScholarshipsPage /> },
          { path: 'hrms', element: <HRMSDashboardPage /> },
          { path: 'finance', element: <Provider store={campusStore}><FinanceDashboardPage /></Provider> },
          { path: 'finance/:module', element: <Provider store={campusStore}><FinanceModulePage /></Provider> },
          { path: 'administration', element: <OperationalWorkspacePage workspace="administration" /> },
          { path: 'administration/:module', element: <OperationalWorkspacePage workspace="administration" /> },
          { path: 'library', element: <OperationalWorkspacePage workspace="library" /> },
          { path: 'library/:module', element: <OperationalWorkspacePage workspace="library" /> },
          { path: 'hostel', element: <OperationalWorkspacePage workspace="hostel" /> },
          { path: 'hostel/:module', element: <OperationalWorkspacePage workspace="hostel" /> },
          { path: 'transport', element: <OperationalWorkspacePage workspace="transport" /> },
          { path: 'transport/:module', element: <OperationalWorkspacePage workspace="transport" />},
          { path: 'hrms/:module/:page', element: <HRMSModulePage /> },
          { path: 'hrms/:module/:page/:id', element: <HRMSModulePage /> },
          { path: 'sis', element: <SISPlaceholderRoute /> },
          { path: 'sis/students', element: <SISPlaceholderRoute /> },
          { path: 'sis/guardians', element: <SISPlaceholderRoute /> },
          { path: 'sis/documents', element: <SISPlaceholderRoute /> },
          { path: 'sis/corrections', element: <SISPlaceholderRoute /> },
          { path: 'sis/number-rules', element: <SISPlaceholderRoute /> },
          { path: 'sis/allocation', element: <SISPlaceholderRoute /> },
          { path: 'sis/imports', element: <SISPlaceholderRoute /> },
          { path: 'sis/status-changes', element: <SISPlaceholderRoute /> },
          { path: 'sis/transfers', element: <SISPlaceholderRoute /> },
          { path: 'sis/standing', element: <SISPlaceholderRoute /> },
          { path: 'sis/clearance', element: <SISPlaceholderRoute /> },
          { path: 'sis/holds', element: <SISPlaceholderRoute /> },
          { path: 'sis/id-cards', element: <SISPlaceholderRoute /> },
          { path: 'sis/medical', element: <SISPlaceholderRoute /> },
          { path: 'sis/discipline', element: <SISPlaceholderRoute /> },
          { path: 'sis/scholarships', element: <SISPlaceholderRoute /> },
          { path: 'sis/guardian-access', element: <SISPlaceholderRoute /> },
          { path: 'sis/reports', element: <SISPlaceholderRoute /> },
          { path: 'sis/access-log', element: <SISPlaceholderRoute /> },
          { path: 'sis/enrollment', element: <AdminRegistrationPage /> },
          { path: 'sis/:module', element: <SISRoute module /> },
          { path: 'student-lms', element: <PortalManagementPage kind="student" /> },
          { path: 'student-lms/:module', element: <PortalManagementPage kind="student" /> },
          { path: 'teacher-lms', element: <PortalManagementPage kind="teacher" /> },
          { path: 'teacher-lms/:module', element: <PortalManagementPage kind="teacher" /> },
          { path: 'campus-erp/fin', element: <Navigate to="/admin/finance" replace /> },
          { path: 'campus-erp/lib', element: <Navigate to="/admin/library" replace /> },
          { path: 'campus-erp/facilities-rooms', element: <Navigate to="/admin/administration/rooms" replace /> },
          { path: 'campus-erp/hr', element: <Navigate to="/admin/hrms" replace /> },
          { path: 'campus-erp/hr-directory', element: <Navigate to="/admin/hrms/employees/employee-directory" replace /> },
          { path: 'campus-erp/adm-workflow', element: <AdmissionRedirect to="/admin/admission/cycles" /> },
          { path: 'campus-erp/adm-desk', element: <Navigate to="/admin/admission/manual-applications" replace /> },
          { path: 'campus-erp/stu', element: <Navigate to="/admin/sis/student-records" replace /> },
          { path: 'campus-erp', element: <CampusERPRoute /> },
          { path: 'campus-erp/:page', element: <CampusERPRoute /> },
          { path: 'reports', element: <AdminReportsPage /> },
          { path: 'access-control', element: <AdminAccessControlPage /> },
          { path: 'access-control/pages', element: <AdminAccessPagesPage /> },
          { path: 'access-control/audit-log', element: <AdminAccessAuditLogPage /> },
          { path: 'access-control/users', element: <AdminAccessUsersPage /> },
          { path: 'academic/dashboard', element: <AcademicDesignPage /> },
          { path: 'academic/design-check', element: <AcademicDesignCheckPage /> },
          { path: 'academic/faculties', element: <AcademicResourcePage resourceOverride="faculties" /> },
          { path: 'academic/departments', element: <AcademicResourcePage resourceOverride="departments" /> },
          { path: 'academic/programs', element: <AcademicResourcePage resourceOverride="programs" /> },
          { path: 'academic/specializations', element: <AcademicResourcePage resourceOverride="specializations" /> },
          { path: 'academic/:resource', element: <AcademicResourcePage /> },
        ],
      },
    ],
  },
];
