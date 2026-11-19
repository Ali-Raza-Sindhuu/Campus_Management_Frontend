import { useRoutes } from 'react-router-dom';
import { adminRoutes } from '@/admin/routes/AdminRoutes';
import { teacherRoutes } from './teacherRoutes';
import { studentRoutes } from './studentRoutes';
import { publicRoutes } from './publicRoutes';

/** Composes the application areas. Public goes last because it owns the catch-all 404. */
export function AppRoutes() {
  return useRoutes([...adminRoutes, ...teacherRoutes, ...studentRoutes, ...publicRoutes]);
}
