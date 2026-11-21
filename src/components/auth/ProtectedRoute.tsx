import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getCurrentAdmission, getCurrentStudent, getCurrentTeacher, getCurrentAdmin } from '@/services/authService';
import { paths } from '@/routes/paths';
import { isAdmissionApiEnabled, isDemoMode } from '@/lib/dataMode';
import { demoAuth } from '@/services/providers/demo/demoState';
import { isAccessControlApiEnabled } from '@/admin/access/adminAccessApi';

interface ProtectedRouteProps {
  children: ReactNode;
  role: 'ADMISSION' | 'STUDENT' | 'TEACHER' | 'ADMIN';
  loginPath?: string;
}

function usesDemoSession(role: ProtectedRouteProps['role']): boolean {
  if (role === 'ADMIN') return isDemoMode && !isAccessControlApiEnabled();
  if (role === 'ADMISSION') return false;
  if (role === 'STUDENT') return !isAdmissionApiEnabled;
  return isDemoMode;
}

export function ProtectedRoute({ children, role, loginPath }: ProtectedRouteProps) {
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthenticated'>(() => {
    if (usesDemoSession(role)) {
      return (role === 'ADMISSION' ? demoAuth.hasAdmissionSession() : demoAuth.getUser()?.role === role) ? 'authenticated' : 'unauthenticated';
    }
    return 'loading';
  });
  const location = useLocation();

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      if (usesDemoSession(role)) {
        if (active) {
          setStatus((role === 'ADMISSION' ? demoAuth.hasAdmissionSession() : demoAuth.getUser()?.role === role) ? 'authenticated' : 'unauthenticated');
        }
        return;
      }

      try {
        if (role === 'ADMISSION') {
          await getCurrentAdmission();
        } else if (role === 'ADMIN') {
          await getCurrentAdmin();
        } else if (role === 'TEACHER') {
          await getCurrentTeacher();
        } else {
          await getCurrentStudent();
        }
        if (active) setStatus('authenticated');
      } catch {
        if (active) setStatus('unauthenticated');
      }
    }

    checkAuth();
    return () => {
      active = false;
    };
  }, [role, location.pathname]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    const destination = loginPath ?? (
      role === 'ADMISSION'
        ? paths.admissionsLogin
        : role === 'ADMIN'
        ? paths.admin.login
        : role === 'TEACHER'
        ? paths.teacher.login
        : paths.student.login
    );

    return <Navigate to={destination} state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
