import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useRoutes } from 'react-router-dom';
import { adminRoutes } from '@/admin/routes/AdminRoutes';
import { teacherRoutes } from './teacherRoutes';
import { studentRoutes } from './studentRoutes';
import { publicRoutes } from './publicRoutes';
import { setUnauthorizedHandler } from '@/shared/api/httpClient';

/** Composes the application areas. Public goes last because it owns the catch-all 404. */
export function AppRoutes() {
  const routes = useRoutes([...adminRoutes, ...teacherRoutes, ...studentRoutes, ...publicRoutes]);
  return <><UnauthorizedRedirector />{routes}</>;
}

function getLoginPath(pathname: string): string | null {
  if (pathname === '/admin') return '/admin/login';
  if (pathname === '/teacher') return '/teacher/login';
  if (pathname === '/student') return '/student/login';
  if (pathname.startsWith('/admin/') && pathname !== '/admin/login') return '/admin/login';
  if (pathname.startsWith('/teacher/') && pathname !== '/teacher/login') return '/teacher/login';
  if (pathname.startsWith('/student/applications') || pathname.startsWith('/student/international-application')) return '/admission/login';
  if (
    pathname.startsWith('/student/')
    && !['/student/login', '/student/register', '/student/activate-account'].includes(pathname)
  ) return '/student/login';
  if (pathname.startsWith('/admission/') && pathname !== '/admission/login') return '/admission/login';
  return null;
}

function UnauthorizedRedirector() {
  const location = useLocation();
  const navigate = useNavigate();
  const locationRef = useRef(location.pathname);
  const navigateRef = useRef(navigate);

  locationRef.current = location.pathname;
  navigateRef.current = navigate;

  useEffect(() => {
    setUnauthorizedHandler(() => {
      const loginPath = getLoginPath(locationRef.current);
      if (loginPath && loginPath !== locationRef.current) navigateRef.current(loginPath, { replace: true });
    });
    return () => setUnauthorizedHandler(undefined);
  }, []);

  return null;
}
