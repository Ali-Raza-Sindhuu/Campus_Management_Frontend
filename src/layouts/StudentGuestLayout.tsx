import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { getCurrentStudent } from '@/services/authService';
import { paths } from '@/routes/paths';
import { isAdmissionDemoMode } from '@/lib/dataMode';
import { demoAuth } from '@/services/providers/demo/demoState';

export function StudentGuestLayout() {
  const location = useLocation();
  const [checking, setChecking] = useState(() => !isAdmissionDemoMode);
  const [authenticated, setAuthenticated] = useState(() =>
    isAdmissionDemoMode ? demoAuth.getUser()?.role === 'STUDENT' : false
  );

  useEffect(() => {
    let active = true;
    if (!isAdmissionDemoMode) {
      setChecking(true);
      getCurrentStudent()
        .then(() => {
          if (active) setAuthenticated(true);
        })
        .catch(() => {
          if (active) setAuthenticated(false);
        })
        .finally(() => {
          if (active) setChecking(false);
        });
    }

    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (checking) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-white text-slate-600 font-sans">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Loading portal…</span>
        </div>
      </main>
    );
  }

  if (authenticated) {
    return <Navigate to={paths.student.dashboard} replace />;
  }

  return <AuthLayout tone="student" />;
}
