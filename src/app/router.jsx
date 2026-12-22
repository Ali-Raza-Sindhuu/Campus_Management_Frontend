import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { publicRoutes } from '@/portals/public/routes';
import { RouteError } from './RouteError';

// The admin portal is its own bundle: public visitors never download admin code.
const AdminPortal = lazy(() => import('@/portals/admin/AdminPortal'));
const StudentPortal = lazy(() => import('@/portals/student/StudentPortal'));
const TeacherPortal = lazy(() => import('@/portals/teacher/TeacherPortal'));
// Printable fee documents (vouchers, receipts, statements) — no shell, docs/13 §10.0 F20.
const PrintPortal = lazy(() => import('@/portals/print/PrintPortal'));

/** One router for the whole app — docs/11 §1. Each portal owns its route tree; the public site never links to a portal. */
export const router = createBrowserRouter([
  { path: '/admin/*', errorElement: <RouteError />, element: <AdminPortal /> },
  { path: '/student/*', errorElement: <RouteError />, element: <StudentPortal /> },
  { path: '/teacher/*', errorElement: <RouteError />, element: <TeacherPortal /> },
  { path: '/print/*', errorElement: <RouteError />, element: <PrintPortal /> },
  { path: '/', errorElement: <RouteError />, ...publicRoutes },
], { future: { v7_startTransition: true } });
