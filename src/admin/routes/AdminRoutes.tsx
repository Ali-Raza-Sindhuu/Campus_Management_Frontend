import { lazy, Suspense } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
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
import { useParams } from 'react-router-dom';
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
import { AcademicDesignPage } from '@/admin/academic/AcademicDesignPage';
import { AcademicDesignCheckPage } from '@/admin/academic/AcademicDesignCheckPage';
import { AcademicResourcePage } from '@/admin/academic/AcademicResourcePage';

const AdmissionPlaceholderPage = lazy(() => import('@/admin/admissions/AdmissionPlaceholderPage').then((module) => ({ default: module.AdmissionPlaceholderPage })));
const SISPlaceholderPage = lazy(() => import('@/admin/sis/SISPlaceholderPage').then((module) => ({ default: module.SISPlaceholderPage })));

function AdmissionPlaceholderRoute() {
  return <Suspense fallback={<p className="p-6 text-sm text-ink-muted">Loading Admission workspace…</p>}><AdmissionPlaceholderPage /></Suspense>;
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
          { path: 'admissions', element: <Navigate to="/admin/admission" replace /> },
          { path: 'admission', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/cycles', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/program-seats', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/eligibility-rules', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/merit-formulas', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/document-checklists', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/fee-setup', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/applicants', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/applications', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/scrutiny', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/leads', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/tests', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/roll-slips', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/test-marks', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/interviews', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/merit-lists', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/offers', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/waitlist', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/payments', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/challans', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/enrollment', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/grievances', element: <AdmissionPlaceholderRoute /> },
          { path: 'admission/reports', element: <AdmissionPlaceholderRoute /> },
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
          { path: 'campus-erp/adm-workflow', element: <Navigate to="/admin/admission" replace /> },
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
