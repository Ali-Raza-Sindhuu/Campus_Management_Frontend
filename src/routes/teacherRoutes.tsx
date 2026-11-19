import type { RouteObject } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { TeacherLoginPage } from '@/pages/teacher/TeacherLoginPage';
import { TeacherPortalWorkspace } from '@/apps/teacher-portal/TeacherPortalWorkspace';

export const teacherRoutes: RouteObject[] = [
  { path: '/teacher/login', element: <TeacherLoginPage /> },
  {
    path: '/teacher/*',
    element: (
      <ProtectedRoute role="TEACHER">
        <TeacherPortalWorkspace />
      </ProtectedRoute>
    ),
  },
];
