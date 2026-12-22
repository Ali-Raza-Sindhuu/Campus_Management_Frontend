import { PageSkeleton } from '@/shared/ui/Loader';
import { Suspense, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate, useRoutes, useSearchParams } from 'react-router-dom';
import { lazyPage } from '@/app/lazyPage';
import { useLogin, useLogout, useMe } from '@/features/identity/queries';
import { Button, ErrorState, Field, Input } from '@/shared/ui';
import { Link, NavLink } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileChartColumn,
  GraduationCap,
  LogOut,
  ScrollText,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = lazyPage(() => import('./pages/StudentDashboardPage'));
const Profile = lazyPage(() => import('./pages/StudentProfilePage'));
const Requests = lazyPage(() => import('./pages/StudentRequestsPage'));
const AcademicPages = lazyPage(() => import('./pages/StudentAcademicPages'));
const RegistrationPage = lazyPage(() => import('./pages/StudentRegistrationPage'));
const ExamPages = lazyPage(() => import('./pages/StudentExamPages'));
const FinancePage = lazyPage(() => import('./pages/StudentFinancePage'));
function RequireStudent({ children }) {
  const query = useMe();
  const location = useLocation();
  if (query.isPending) return <div className="p-12 text-center">Loading student portal…</div>;
  if (query.isError) {
    if (query.error.status === 401)
      return <Navigate to={`/student/login?next=${encodeURIComponent(location.pathname)}`} replace />;
    return (
      <div className="p-8">
        <ErrorState error={query.error} onRetry={query.refetch} />
      </div>
    );
  }
  if (!query.data.portals.includes('student')) return <Navigate to="/student/login?denied=1" replace />;
  if (query.data.user.mustChangePassword) return <Navigate to="/admin/change-password" replace />;
  return children;
}
function Shell() {
  const logout = useLogout();
  const nav = [
    ['Dashboard', '/student', GraduationCap],
    ['My courses', '/student/courses', BookOpen],
    ['Timetable', '/student/timetable', CalendarDays],
    ['Course registration', '/student/registration', ClipboardCheck],
    ['Attendance', '/student/attendance', CalendarDays],
    ['Assessments', '/student/assessments', ScrollText],
    ['Results & transcript', '/student/results', FileChartColumn],
    ['Fees', '/student/fees', FileChartColumn],
    ['My requests', '/student/requests', ClipboardCheck],
    ['Profile', '/student/profile', UserRound],
  ];
  return (
    <div className="min-h-screen bg-ink-50 md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-b border-ink-200 bg-ink-950 p-4 text-white md:min-h-screen md:border-b-0 md:p-5">
        <Link to="/student" className="font-display text-lg font-semibold">
          Northbridge · Student
        </Link>
        <nav className="mt-6 flex gap-2 overflow-auto md:flex-col">
          {nav.map(([label, to, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/student'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-white/15 text-white' : 'text-ink-300 hover:bg-white/10'}`
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Button variant="ghost" className="mt-6 text-white" onClick={() => logout.mutate()}>
          <LogOut className="size-4" />
          Sign out
        </Button>
      </aside>
      <main className="portal-main p-4 text-sm sm:p-7 lg:p-10">
        <Suspense fallback={<PageSkeleton variant="dashboard" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
export default function StudentPortal() {
  return useRoutes([
    { path: 'login', element: <StudentLogin /> },
    {
      element: (
        <RequireStudent>
          <Shell />
        </RequireStudent>
      ),
      children: [
        { index: true, element: <Dashboard /> },
        { path: 'profile', element: <Profile /> },
        { path: 'requests', element: <Requests /> },
        { path: 'courses', element: <AcademicPages /> },
        { path: 'timetable', element: <AcademicPages /> },
        { path: 'registration', element: <RegistrationPage /> },
        { path: 'attendance', element: <AcademicPages /> },
        { path: 'assessments', element: <ExamPages /> },
        { path: 'results', element: <ExamPages /> },
        { path: 'fees', element: <FinancePage /> },
        { path: '*', element: <Dashboard /> },
      ],
    },
  ]);
}

function StudentLogin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const login = useLogin();
  const me = useMe();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const next = params.get('next')?.startsWith('/student') ? params.get('next') : '/student';
  if (me.data?.portals?.includes('student')) return <Navigate to={next} replace />;
  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = await login.mutateAsync({ identifier, password, portal: 'student' });
      navigate(result.user.mustChangePassword ? '/admin/change-password' : next, { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-5">
      <div className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-7">
        <h1 className="font-display text-[22px] font-semibold">Student sign in</h1>
        <p className="mt-2 text-sm text-ink-500">Use your registration number or university email.</p>
        {params.get('denied') && (
          <p className="mt-4 text-sm text-danger-700">This account does not have student portal access.</p>
        )}
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <Field label="Registration number or email">
            {(field) => (
              <Input
                id={field.id}
                aria-describedby={field.describedBy}
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            )}
          </Field>
          <Field label="Password">
            {(field) => (
              <Input
                id={field.id}
                aria-describedby={field.describedBy}
                autoComplete="current-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
          <Button type="submit" className="w-full" loading={login.isPending}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
