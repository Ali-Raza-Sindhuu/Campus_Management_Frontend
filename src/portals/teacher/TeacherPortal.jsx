import { lazy } from 'react';
import { useRoutes } from 'react-router-dom';
import { Award, Banknote, BookOpen, BriefcaseBusiness, CalendarCheck, CalendarDays, ClipboardCheck, DoorOpen, GraduationCap, LayoutDashboard, Library as LibraryIcon, Megaphone, Palmtree, UsersRound } from 'lucide-react';
import { PortalLogin, RequirePortal } from '@/portals/shared/PortalAuth';
import { PortalNotFound } from '@/portals/shared/NotFound';
import { PortalPasswordPage } from '@/portals/shared/PortalPasswordPage';
import { TeacherShell } from './TeacherShell';
import { useFeed } from '@/features/comms/api';
import { useTeacherDashboard } from '@/features/teaching/api';

const page = (loader, name) => { const Component = lazy(() => loader().then((module) => ({ default: module[name] }))); return <Component />; };
const Library = lazy(() => import('@/portals/shared/LibraryPage'));
const Announcements = lazy(() => import('@/portals/shared/AnnouncementsPage'));
const teaching = () => import('./pages/TeachingPages');
const people = () => import('./pages/AdvisingPages');
const own = () => import('./pages/MyWorkPages');

/** Teacher portal — docs/14 T-01…T-15. */
function Shell() {
  const { data } = useTeacherDashboard(); const { data: feed } = useFeed('teacher');
  const count = (...keys) => (data?.tasks ?? []).filter((task) => keys.includes(task.key)).reduce((sum, task) => sum + task.count, 0);
  // The untitled pages are the rail; a titled group is a flyout at its end.
  const sections = [
    { items: [
      { label: 'Today', to: '/teacher', end: true, icon: LayoutDashboard },
      { label: 'My sections', short: 'Sections', to: '/teacher/sections', icon: BookOpen },
      { label: 'Attendance', to: '/teacher/attendance', icon: ClipboardCheck, badge: count('attendance', 'leave') },
      { label: 'Results', to: '/teacher/results', icon: GraduationCap, badge: count('results') },
      { label: 'Timetable', to: '/teacher/timetable', icon: CalendarDays },
      { label: 'Advisees', to: '/teacher/advisees', icon: UsersRound, badge: count('advising') },
      { label: 'Announcements', short: 'News', to: '/teacher/announcements', icon: Megaphone, badge: feed?.unread ?? 0 },
    ] },
    { title: 'My work', icon: BriefcaseBusiness, items: [
      { label: 'Leave', to: '/teacher/leave', icon: Palmtree }, { label: 'My attendance', to: '/teacher/attendance-record', icon: CalendarCheck },
      { label: 'Payslips', to: '/teacher/payslips', icon: Banknote }, { label: 'Appraisal', to: '/teacher/appraisal', icon: Award }, { label: 'Room booking', to: '/teacher/room-booking', icon: DoorOpen },
      { label: 'Library', to: '/teacher/library', icon: LibraryIcon },
    ] },
  ];
  const courses = (data?.sections ?? []).map((row) => ({ id: `section-${row.id}`, label: row.courseTitle, group: `${row.courseCode}, ${row.batchCode ?? `section ${row.sectionCode}`}`, to: `/teacher/sections/${row.id}`, icon: BookOpen }));
  return <TeacherShell sections={sections} courses={courses} primary={['/teacher', '/teacher/sections', '/teacher/attendance', '/teacher/timetable']} identity={data?.employee?.designationTitle} />;
}

export default function TeacherPortal() {
  return useRoutes([
    { path: 'login', element: <PortalLogin portal="teacher" title="Teacher sign in" hint="Use your employee number or official email." identifierLabel="Employee number or email" image="/images/login-teacher.jpg" other={{ to: '/student/login', label: 'Student sign in' }} /> },
    { path: 'change-password', element: <PortalPasswordPage portal="teacher" image="/images/login-teacher.jpg" /> },
    {
      element: <RequirePortal portal="teacher"><Shell /></RequirePortal>,
      children: [
        { index: true, element: page(() => import('./pages/TeacherDashboardPage'), 'TeacherDashboardPage') },
        { path: 'timetable', element: page(teaching, 'TimetablePage') },
        { path: 'sections', element: page(teaching, 'SectionsPage') },
        { path: 'sections/:id', element: page(() => import('./pages/SectionWorkspacePage'), 'SectionWorkspacePage') },
        { path: 'attendance', element: page(() => import('./pages/AttendancePages'), 'AttendancePage') },
        { path: 'attendance/:id', element: page(() => import('./pages/AttendancePages'), 'MarkAttendancePage') },
        { path: 'results', element: page(teaching, 'ResultsPage') },
        { path: 'advisees', element: page(people, 'AdviseesPage') },
        { path: 'advisees/:id', element: page(people, 'AdviseePage') },
        { path: 'leave', element: page(own, 'LeavePage') },
        { path: 'attendance-record', element: page(own, 'AttendanceRecordPage') },
        { path: 'payslips', element: page(own, 'PayslipsPage') },
        { path: 'appraisal', element: page(() => import('./pages/AppraisalPage'), 'AppraisalPage') },
        { path: 'room-booking', element: page(own, 'RoomBookingPage') },
        { path: 'announcements', element: <Announcements portal="teacher" /> },
        { path: 'library', element: <Library portal="teacher" /> },
        { path: 'profile', element: page(own, 'ProfilePage') },
        { path: '*', element: <PortalNotFound to="/teacher" back="Back to the dashboard" /> },
      ],
    },
  ]);
}
