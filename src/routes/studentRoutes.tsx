import { Navigate, type RouteObject } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store as campusStore } from '@/apps/campus-erp/store';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { StudentGuestLayout } from '@/layouts/StudentGuestLayout';
import { AdmissionGuestLayout } from '@/layouts/AdmissionGuestLayout';
import { AdmissionLayout } from '@/layouts/AdmissionLayout';
import { StudentLoginPage } from '@/pages/student/StudentLoginPage';
import { StudentPortalLoginPage } from '@/pages/student/StudentPortalLoginPage';
import { StudentAccountActivationPage } from '@/pages/student/StudentAccountActivationPage';
import { StudentRegisterPage } from '@/pages/student/StudentRegisterPage';
import { AdmissionWizard } from '@/pages/student/admission/AdmissionWizard';
import { AdmissionBankPaymentPage } from '@/pages/student/admission/AdmissionBankPaymentPage';
import { StudentApplicationDetailsPage } from '@/pages/student/StudentApplicationDetailsPage';
import { InternationalApplicationPage } from '@/pages/student/InternationalApplicationPage';
import { StudentPortalWorkspace } from '@/apps/student-portal/StudentPortalWorkspace';
import { paths } from './paths';

export const studentRoutes: RouteObject[] = [
  {
    element: (
      <ProtectedRoute role="ADMISSION" loginPath={paths.admissionsLogin}>
        <AdmissionLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'student/applications', element: <Navigate to="/student/applications/new/1" replace /> },
      { path: 'student/applications/new/:step', element: <AdmissionWizard /> },
      { path: 'student/applications/checkout', element: <AdmissionBankPaymentPage /> },
      { path: 'student/applications/:id', element: <StudentApplicationDetailsPage /> },
      { path: 'student/international-application', element: <InternationalApplicationPage /> },
    ],
  },
  {
    element: <AdmissionGuestLayout />,
    children: [
      { path: 'admission/login', element: <StudentLoginPage experience="applicant" /> },
      { path: 'admissions/apply', element: <StudentRegisterPage /> },
      { path: 'student/register', element: <StudentRegisterPage /> },
    ],
  },
  { element: <StudentGuestLayout />, children: [
    { path: 'student/login', element: <StudentPortalLoginPage /> },
    { path: 'student/activate-account', element: <StudentAccountActivationPage /> },
  ] },
  {
    path: 'student/*',
    element: (
      <ProtectedRoute role="STUDENT" loginPath={paths.student.portalLogin}>
        <Provider store={campusStore}><StudentPortalWorkspace /></Provider>
      </ProtectedRoute>
    ),
  },
];
