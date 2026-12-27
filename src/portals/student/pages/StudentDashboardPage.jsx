import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Award, CalendarCheck, GraduationCap } from 'lucide-react';
import { NewsLines } from '@/features/comms/NewsLines';
import { paperDay, paperTime } from '@/features/exams/components/ExamUi';
import { useStudentGpaTrend, useStudentSlip } from '@/features/exams/queries';
import { sourceLabel } from '@/features/finance/components/FinanceUi';
import { useMyAccount } from '@/features/finance/queries';
import { Section } from '@/features/hr/components/HrUi';
import { useStudentAttendance, useStudentTimetable } from '@/features/registration/queries';
import { StandingBadge } from '@/features/students/components/StudentUi';
import { useStudentDashboard } from '@/features/students/queries';
import { roomText } from '@/features/teaching/studentApi';
import { CardTable, DaySchedule, FigureCard, MoreLink, changeFrom } from '@/portals/shared/HomeParts';
import { dayLong, nowInPakistan } from '@/portals/shared/kit';
import { ErrorState, SegmentedControl, Skeleton, StatusBadge } from '@/shared/ui';
import { PageSkeleton } from '@/shared/ui/Loader';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { daysUntil, formatDate, formatMoney, humanize } from '@/shared/lib/format';
import { firstName } from '@/shared/lib/names';
import { StudentCard } from '../StudentCard';
import { HoldNotice, useCurrentTerm } from '../components';

const TrendChart = lazy(() => import('@/portals/shared/TrendChart'));
const gpa = (value) => (value === null || value === undefined ? '—' : Number(value).toFixed(2));
const INVOICE = { issued: 'To pay', partially_paid: 'Part paid' };

/** S-01 — three figures, the GPA over time, the fee record, and the day beside them. */
export default function StudentDashboardPage() {
  useDocumentTitle('Student dashboard');
  const query = useStudentDashboard();
  const { termId, term } = useCurrentTerm();
  const timetable = useStudentTimetable(termId);
  const attendance = useStudentAttendance(termId);
  const trend = useStudentGpaTrend();
  if (query.isLoading) return <PageSkeleton variant="dashboard" />;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const { student, kpis } = query.data;
  const finished = trend.data ?? [];
  const last = finished.at(-1); const before = finished.at(-2);
  // A course of the running term can be published early; attendance is compared with an earlier term only.
  const earlier = finished.filter((row) => Number(row.termId) !== Number(termId)).at(-1)?.attendancePercent ?? null;
  const min = attendance.data?.rules?.minPercent ?? 75;
  const rows = attendance.data?.rows ?? [];
  const marked = rows.filter((row) => row.attendancePercent !== null);
  const average = marked.length ? Math.round(marked.reduce((sum, row) => sum + Number(row.attendancePercent), 0) / marked.length) : null;
  const care = marked.filter((row) => Number(row.attendancePercent) < min + 5);
  const held = kpis.resultsHeld; // TR16: a results hold hides the CGPA too.
  const noResult = held || (trend.isSuccess && !finished.length);
  const compare = 'since last semester';
  const standing = held || !student.academicStanding ? null : student.academicStanding === 'deans_list' ? 'Dean’s list' : humanize(student.academicStanding);
  return (
    <div className="relative">
      {/* The campus runs edge to edge behind the greeting and the upper half of the card. */}
      <div className="absolute -top-5 left-1/2 h-[204px] w-screen -translate-x-1/2 overflow-hidden bg-night-900 short:lg:-top-4 short:lg:h-[180px]" aria-hidden="true">
        <img src="/images/portal/student.jpg" alt="" className="size-full object-cover" />
        <span className="absolute inset-0 bg-night-950/50" />
      </div>
      <div className="relative grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <header className="flex min-h-[128px] flex-col justify-center text-night-0 short:lg:min-h-[112px] lg:col-start-1">
        <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight text-night-0">Welcome back, {firstName(student.fullName)}</h1>
        <p className="mt-1.5 text-[14.5px]">{dayLong(nowInPakistan().date)}</p>
      </header>
      <aside className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-4">
        <StudentCard student={student} standing={standing} />
        <Section title="Class schedule" action={<MoreLink to="/student/timetable">Full week</MoreLink>}>
          {timetable.isLoading ? <Skeleton className="h-40 rounded-xl" /> : <DaySchedule todayNote={classesNote(term)} slots={(timetable.data ?? []).map((slot) => ({ ...slot, detail: [slot.instructorName, slot.credits && `${slot.credits} credits`].filter(Boolean).join(', '), to: `/student/courses/${slot.classSectionId}` }))} />}
        </Section>
        <NextPaper />
      </aside>
      <div className="min-w-0 space-y-4 lg:col-start-1 lg:pt-6">
      <HoldNotice holds={student.holds} />
      {student.status !== 'active' && <p className="flex items-center gap-3 rounded-2xl bg-white p-5 text-[14px] text-ink-700 ring-1 ring-ink-200">Your student status is <StatusBadge status={student.status} /></p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <FigureCard icon={Award} label="Credits earned" to="/student/results" value={kpis.earnedCredits} total={kpis.requiredCredits} change={last && changeFrom(last.earnedCredits, 0)} note={last ? compare : kpis.earnedCredits ? 'From your published results' : 'Added after your first results'} />
        <FigureCard icon={GraduationCap} label="CGPA" to="/student/results" value={noResult ? '—' : gpa(kpis.cgpa)} total={noResult ? null : '4.00'} badge={!noResult && student.academicStanding !== 'good' && <StandingBadge standing={student.academicStanding} />}
          change={before && changeFrom(last.cgpa, before.cgpa, { digits: 2 })} note={held ? 'Hidden while your results are on hold' : noResult ? 'Shown after your first results' : before ? compare : 'From your published results'} />
        <FigureCard icon={CalendarCheck} label="Attendance" to="/student/attendance" value={average === null ? '—' : `${average}%`} change={changeFrom(average, earlier, { unit: '%' })}
          note={average === null ? 'No class recorded yet' : earlier !== null ? compare : `Minimum ${min}%`} />
      </div>
          <GpaPanel trend={trend} />
          <FeePanel outstanding={kpis.outstanding} />
          {care.length > 0 && (
            <Section title="Attendance to watch" action={<MoreLink to="/student/attendance">All courses</MoreLink>} bodyClassName="p-0"><ul className="divide-y divide-ink-100">{care.map((row) => (
              <li key={row.classSectionId}><Link to={`/student/courses/${row.classSectionId}?tab=attendance`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-ink-25"><AlertTriangle className={`size-5 shrink-0 ${Number(row.attendancePercent) < min ? 'text-danger-700' : 'text-warning-700'}`} aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-medium text-ink-900">{row.courseTitle}</span><span className="text-[13px] text-ink-600">{roomText(row, min)}</span></span><span className={`font-display text-[18px] font-semibold tabular-nums ${Number(row.attendancePercent) < min ? 'text-danger-700' : 'text-warning-700'}`}>{Number(row.attendancePercent)}%</span></Link></li>
            ))}</ul></Section>
          )}
          <Section title="University news" action={<MoreLink to="/student/notices">All news</MoreLink>}><NewsLines portal="student" to="/student/notices" /></Section>
      </div>
      </div>
    </div>
  );
}

/** Said instead of today's classes when the term is not teaching today. */
function classesNote(term) {
  if (!term) return null;
  const { date } = nowInPakistan(); const [from, to] = [term.classesStartOn, term.classesEndOn].map((value) => String(value).slice(0, 10));
  if (date < from) return `Classes of ${term.name} start on ${formatDate(from)}.`;
  return date > to ? `Classes of ${term.name} ended on ${formatDate(to)}.` : null;
}

function GpaPanel({ trend }) {
  const [view, setView] = useState('semester');
  const [own, other] = view === 'semester' ? ['sgpa', 'classSgpa'] : ['cgpa', 'classCgpa'];
  const rows = (trend.data ?? []).map((row) => ({ label: row.termCode, title: row.termName, own: row[own], other: row[other] }));
  return (
    <Section title="Your GPA and the class average">
      {trend.isLoading ? <Skeleton className="h-72 rounded-xl" />
        : trend.error ? <p className="py-6 text-center text-[13.5px] text-ink-500">{trend.error.status === 423 ? 'Your results are on hold. The notice above says which office to contact.' : trend.error.message}</p>
        : rows.length ? <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}><TrendChart data={rows} ownLabel="You" otherLabel="Class average" ticks={[0, 1, 2, 3, 4]} format={gpa}
          control={<SegmentedControl size="sm" label="GPA shown" value={view} onChange={setView} items={[{ value: 'semester', label: 'Each semester' }, { value: 'overall', label: 'CGPA' }]} />} /></Suspense>
        : <p className="py-6 text-center text-[13.5px] text-ink-500">Your GPA appears here after your first results.</p>}
    </Section>
  );
}

function FeePanel({ outstanding }) {
  const account = useMyAccount();
  const invoices = [...(account.data?.invoices ?? [])].reverse().slice(0, 5);
  return (
    <Section title="Payments and fees" description={Number(outstanding) > 0 ? `${formatMoney(outstanding)} left to pay` : undefined} action={<MoreLink to="/student/fees">{Number(outstanding) > 0 ? 'Print voucher' : 'All fees'}</MoreLink>} bodyClassName={invoices.length ? 'p-0' : undefined}>
      {account.isLoading ? <Skeleton className="h-32 rounded-xl" /> : account.error ? <p className="text-ink-500">{account.error.message}</p> : invoices.length ? (
        <CardTable>
          <thead><tr><th className="hidden text-left sm:table-cell">Number</th><th className="text-left max-sm:pl-5">For</th><th className="hidden text-left sm:table-cell">Due date</th><th className="text-right">Amount</th><th className="text-left">Status</th></tr></thead>
          <tbody>{invoices.map((row) => <tr key={row.id}><td className="hidden font-mono text-[12.5px] sm:table-cell">{row.invoiceNo}</td><td className="font-medium max-sm:pl-5">{sourceLabel(row.sourceType)}{row.termCode ? `, ${row.termCode}` : ''}<span className="block text-[12.5px] font-normal text-ink-500 sm:hidden">{formatDate(row.dueDate)}</span></td><td className="hidden whitespace-nowrap sm:table-cell">{formatDate(row.dueDate)}</td><td className="whitespace-nowrap text-right tabular-nums">{formatMoney(row.total)}</td><td><StatusBadge status={row.status} label={INVOICE[row.status]} /></td></tr>)}</tbody>
        </CardTable>
      ) : <p className="py-2 text-[13.5px] text-ink-500">No fee has been charged yet. Invoices appear here when Finance issues them.</p>}
    </Section>
  );
}

function NextPaper() {
  const slip = useStudentSlip();
  const papers = (slip.data?.courses ?? []).flatMap((course) => [course.midterm, course.final].filter(Boolean).map((paper) => ({ ...paper, course }))).filter((paper) => new Date(paper.startsAt) > new Date()).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  const [paper] = papers;
  if (!paper) return null;
  const days = daysUntil(paper.startsAt);
  return (
    <Section title="Next exam" action={<MoreLink to="/student/exams">Exam slip</MoreLink>}>
      <p className="font-display text-[19px] font-semibold text-ink-900">{paperDay(paper.startsAt)}</p>
      <p className="mt-0.5 text-[14px] text-ink-700">{paper.course.courseTitle}</p>
      <p className="mt-1 text-[13px] text-ink-500">{paperTime(paper.startsAt, paper.durationMin)}{paper.roomCode && `, room ${paper.roomCode}, seat ${paper.seatNo}`}</p>
      <p className="mt-1 text-[13px] text-ink-500">{days <= 1 ? 'Within a day' : `In ${days} days`}{papers.length > 1 && `, ${papers.length - 1} more after it`}</p>
    </Section>
  );
}
