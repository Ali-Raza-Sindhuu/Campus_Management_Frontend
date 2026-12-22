import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, ClipboardList, Lock, Wallet } from 'lucide-react';
import { useStudentDashboard } from '@/features/students/queries';
import { StandingBadge } from '@/features/students/components/StudentUi';
import { useStudentTerms, useStudentTimetable } from '@/features/registration/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Card, ErrorState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { formatMoney, humanize } from '@/shared/lib/format';

/** S-01 Student dashboard — docs/14: identity from the SIS, holds first, today’s classes. Requests live on S-18. */
export default function StudentDashboardPage() {
  useDocumentTitle('Student dashboard');
  const query = useStudentDashboard();
  const terms = useStudentTerms();
  const timetable = useStudentTimetable(terms.data?.[0]?.id);
  if (query.isLoading) return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-32" /></div>;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const { student, kpis, term } = query.data;
  const weekday = new Date().getDay() || 7;
  const today = (timetable.data ?? []).filter((slot) => Number(slot.dayOfWeek) === weekday);
  const tiles = [
    [BookOpen, 'CGPA', Number(kpis.cgpa).toFixed(2), <StandingBadge key="s" standing={student.academicStanding} />],
    [ClipboardList, 'Credits earned', kpis.earnedCredits, `Semester ${student.currentSemester || '—'}`],
    [CalendarDays, 'Registered courses', kpis.registeredCourses, term?.code ?? 'No active term'],
    [Wallet, 'Fees outstanding', formatMoney(kpis.outstanding), <Link key="f" to="/student/fees" className="text-brand-700 hover:underline">View fees</Link>],
  ];
  return (
    <div>
      <PageHeader title={`Welcome, ${student.fullName.split(' ')[0]}`} description={`${student.registrationNo} · ${student.programCode} ${student.programName} · ${student.batchCode ?? 'Batch pending'}`}
        actions={<StatusBadge status={student.status} />} />
      {student.holds.length > 0 && (
        <div role="alert" className="mt-5 rounded-xl border border-danger-200 bg-danger-50 p-4">
          <p className="flex items-center gap-2 font-semibold text-danger-700"><Lock className="size-4" aria-hidden="true" />{student.holds.length === 1 ? 'A hold is on your record' : `${student.holds.length} holds are on your record`}</p>
          {student.holds.map((hold) => <p key={hold.id} className="mt-1 text-sm text-danger-700">{humanize(hold.holdType.toLowerCase())}: {hold.reason} — blocks {hold.blocks.join(', ')}.</p>)}
          <p className="mt-2 text-[13px] text-danger-700">Contact the office that placed it. Fee holds lift automatically once the voucher is paid.</p>
        </div>
      )}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([Icon, label, value, foot]) => (
          <Card key={label} className="p-4">
            <Icon className="size-5 text-brand-600" aria-hidden="true" />
            <p className="mt-3 text-sm text-ink-500">{label}</p>
            <p className="font-display text-[22px] font-semibold tabular-nums">{value}</p>
            <div className="mt-1 text-[12.5px] text-ink-500">{foot}</div>
          </Card>
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Today’s classes</h2>
          <p className="mt-1 text-sm text-ink-500">{terms.data?.[0]?.code ?? 'Current term'}</p>
          {timetable.isLoading ? <Skeleton className="mt-3 h-16" /> : today.length ? (
            <div className="mt-3 space-y-2">
              {today.map((slot, index) => (
                <div key={`${slot.classSectionId}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink-50 p-3">
                  <span className="font-semibold">{slot.courseCode} · {slot.courseTitle}</span>
                  <span className="text-sm text-ink-600">{slot.startTime}–{slot.endTime} · {slot.roomCode ?? 'Room TBA'}</span>
                </div>
              ))}
            </div>
          ) : <p className="mt-3 text-sm text-ink-500">No classes are scheduled for today.</p>}
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">Requests</h2>
          <p className="mt-1 text-sm text-ink-500">Freeze a semester, withdraw, ask for readmission or a programme transfer, and start clearance.</p>
          <Link to="/student/requests" className="mt-4 inline-flex text-sm font-semibold text-brand-700 hover:underline">Go to my requests →</Link>
          <Link to="/student/profile" className="mt-2 block text-sm font-semibold text-brand-700 hover:underline">Update my contact details →</Link>
        </Card>
      </div>
    </div>
  );
}
