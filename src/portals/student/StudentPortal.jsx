import { useMemo } from 'react';
import { useRoutes } from 'react-router-dom';
import { BedDouble, BookOpen, Bus, CalendarDays, CalendarCheck, ClipboardList, FileText, GraduationCap, IdCard, LayoutDashboard, Library as LibraryIcon, LifeBuoy, ListPlus, Megaphone, ScrollText, Wallet } from 'lucide-react';
import { lazyPage } from '@/app/lazyPage';
import { useFeed } from '@/features/comms/api';
import { useStudentEnrollments } from '@/features/registration/queries';
import { ownPhotoUrl } from '@/features/students/api';
import { useStudentDashboard } from '@/features/students/queries';
import { PortalLogin, RequirePortal } from '@/portals/shared/PortalAuth';
import { PortalNotFound } from '@/portals/shared/NotFound';
import { PortalPasswordPage } from '@/portals/shared/PortalPasswordPage';
import { PersonPhoto } from '@/portals/shared/kit';
import { StudentShell } from './StudentShell';
import { useCurrentTerm } from './components';

const Dashboard = lazyPage(() => import('./pages/StudentDashboardPage'));
const Courses = lazyPage(() => import('./pages/StudentCoursesPage'));
const Course = lazyPage(() => import('./pages/StudentCoursePage'));
const Timetable = lazyPage(() => import('./pages/StudentTimetablePage'));
const Attendance = lazyPage(() => import('./pages/StudentAttendancePage'));
const Notices = lazyPage(() => import('./pages/StudentNoticesPage'));
const Profile = lazyPage(() => import('./pages/StudentProfilePage'));
const Requests = lazyPage(() => import('./pages/StudentRequestsPage'));
const Registration = lazyPage(() => import('./pages/StudentRegistrationPage'));
const Exams = lazyPage(() => import('./pages/StudentExamPages'));
const Library = lazyPage(() => import('@/portals/shared/LibraryPage'));
const services = (name) => lazyPage(() => import('./pages/StudentServicesPages').then((module) => ({ default: module[name] })));
const Hostel = services('StudentHostelPage'); const Transport = services('StudentTransportPage');
const Letters = lazyPage(() => import('./pages/StudentLettersPage'));
const Support = lazyPage(() => import('./pages/StudentSupportPage'));
const Ticket = lazyPage(() => import('./pages/StudentSupportPage').then((module) => ({ default: module.StudentTicketPage })));
const Finance = lazyPage(() => import('./pages/StudentFinancePage'));

/** The untitled pages stand in the top bar, the titled groups are its menus. `unread`: new announcements, shown next to Notices. */
const sectionsWith = (unread) => [
  { items: [
    { label: 'Dashboard', short: 'Home', to: '/student', end: true, icon: LayoutDashboard }, { label: 'My courses', short: 'Courses', to: '/student/courses', icon: BookOpen },
    { label: 'Timetable', to: '/student/timetable', icon: CalendarDays }, { label: 'Attendance', to: '/student/attendance', icon: CalendarCheck },
  ] },
  { title: 'Exams', items: [{ label: 'Assessments', to: '/student/assessments', icon: ScrollText }, { label: 'Exam slip', to: '/student/exams', icon: IdCard }, { label: 'Results', to: '/student/results', icon: GraduationCap }] },
  { title: 'Campus', items: [
    { label: 'Notices', to: '/student/notices', icon: Megaphone, badge: unread }, { label: 'Library', to: '/student/library', icon: LibraryIcon },
    { label: 'Hostel', to: '/student/hostel', icon: BedDouble }, { label: 'Transport', to: '/student/transport', icon: Bus },
  ] },
  { title: 'Office', items: [
    { label: 'Course registration', short: 'Registration', to: '/student/registration', icon: ListPlus }, { label: 'Fees', to: '/student/fees', icon: Wallet }, { label: 'My requests', short: 'Requests', to: '/student/requests', icon: ClipboardList },
    { label: 'Letters', to: '/student/letters', icon: FileText }, { label: 'Support', to: '/student/support', icon: LifeBuoy },
  ] },
];

/** Student portal — docs/14 S-01…S-20. */
function Shell() {
  const { data } = useStudentDashboard();
  const { data: feed } = useFeed('student');
  const { termId } = useCurrentTerm();
  const { data: enrolled } = useStudentEnrollments(termId);
  const student = data?.student;
  const unread = feed?.unread ?? 0;
  const sections = useMemo(() => sectionsWith(unread), [unread]);
  const courses = useMemo(() => (enrolled ?? []).map((row) => ({ id: `course-${row.classSectionId}`, label: row.courseTitle, group: `${row.courseCode}, my courses`, to: `/student/courses/${row.classSectionId}`, icon: BookOpen })), [enrolled]);
  return <StudentShell sections={sections} courses={courses} primary={['/student', '/student/courses', '/student/timetable', '/student/attendance']} identity={student?.registrationNo}
    photo={student?.hasPhoto ? <PersonPhoto name={student.fullName} src={ownPhotoUrl(student.photoVersion)} /> : undefined} />;
}

export default function StudentPortal() {
  return useRoutes([
    { path: 'login', element: <PortalLogin portal="student" title="Student sign in" hint="Use your registration number or university email." identifierLabel="Registration number or email" image="/images/login-student.jpg" other={{ to: '/teacher/login', label: 'Teacher sign in' }} /> },
    { path: 'change-password', element: <PortalPasswordPage portal="student" image="/images/login-student.jpg" /> },
    {
      element: <RequirePortal portal="student"><Shell /></RequirePortal>,
      children: [
        { index: true, element: <Dashboard /> },
        { path: 'courses', element: <Courses /> }, { path: 'courses/:sectionId', element: <Course /> },
        { path: 'timetable', element: <Timetable /> }, { path: 'attendance', element: <Attendance /> }, { path: 'notices', element: <Notices /> },
        { path: 'registration', element: <Registration /> }, { path: 'assessments', element: <Exams /> }, { path: 'exams', element: <Exams /> }, { path: 'results', element: <Exams /> },
        { path: 'fees', element: <Finance /> }, { path: 'requests', element: <Requests /> }, { path: 'letters', element: <Letters /> }, { path: 'support', element: <Support /> }, { path: 'support/:id', element: <Ticket /> }, { path: 'hostel', element: <Hostel /> }, { path: 'transport', element: <Transport /> }, { path: 'library', element: <Library portal="student" /> }, { path: 'profile', element: <Profile /> },
        { path: '*', element: <PortalNotFound to="/student" back="Back to the dashboard" /> },
      ],
    },
  ]);
}
