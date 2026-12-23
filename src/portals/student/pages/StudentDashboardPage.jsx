import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useStudentDashboard } from '@/features/students/queries';
import { useStudentAttendance, useStudentTimetable } from '@/features/registration/queries';
import { useStudentSlip, useStudentTranscript } from '@/features/exams/queries';
import { roomText, useCoursePosts } from '@/features/teaching/studentApi';
import { paperTime, paperDay } from '@/features/exams/components/ExamUi';
import { StandingBadge } from '@/features/students/components/StudentUi';
import { Section } from '@/features/hr/components/HrUi';
import { DayLine, Ring, attendanceTone, dayLong, nowInPakistan } from '@/portals/shared/kit';
import { Button, ErrorState, StatusBadge } from '@/shared/ui';
import { PageSkeleton } from '@/shared/ui/Loader';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { daysUntil, formatMoney } from '@/shared/lib/format';
import { NewsLines } from '@/features/comms/NewsLines';
import { HoldNotice, PostList, useCurrentTerm } from '../components';

/** S-01 — today first, then the numbers a student checks, then what needs care and what teachers posted. */
export default function StudentDashboardPage() {
  useDocumentTitle('Student dashboard');
  const query = useStudentDashboard();
  const { termId, term } = useCurrentTerm();
  const timetable = useStudentTimetable(termId);
  const attendance = useStudentAttendance(termId);
  const slip = useStudentSlip();
  const transcript = useStudentTranscript();
  const posts = useCoursePosts();
  const now = nowInPakistan();
  if (query.isLoading) return <PageSkeleton variant="dashboard" />;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const { student, kpis } = query.data;
  const min = attendance.data?.rules?.minPercent ?? 75;
  const rows = attendance.data?.rows ?? [];
  const held = rows.filter((row) => row.attendancePercent !== null);
  const average = held.length ? Math.round(held.reduce((sum, row) => sum + Number(row.attendancePercent), 0) / held.length) : null;
  const inClasses = term && now.date >= String(term.startsOn).slice(0, 10) && now.date <= String(term.endsOn).slice(0, 10);
  const today = inClasses ? (timetable.data ?? []).filter((slot) => Number(slot.dayOfWeek) === now.weekday).sort((a, b) => a.startTime.localeCompare(b.startTime)) : [];
  const care = rows.filter((row) => row.attendancePercent !== null && Number(row.attendancePercent) < min + 5);
  const papers = (slip.data?.courses ?? []).flatMap((course) => [course.midterm, course.final].filter(Boolean).map((paper) => ({ ...paper, course }))).filter((paper) => new Date(paper.startsAt) > new Date()).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  const required = transcript.data?.totals?.requiredCredits;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-semibold tracking-tight">{dayLong(now.date)}</h1><p className="mt-1 text-[14px] text-ink-600">{student.fullName}, {student.programName}, semester {student.currentSemester || '—'}</p></div>
        <span className="flex items-center gap-2">{student.status !== 'active' && <StatusBadge status={student.status} />}{student.academicStanding !== 'good' && <StandingBadge standing={student.academicStanding} />}</span>
      </header>
      <HoldNotice holds={student.holds} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Section title="Today's classes" action={<Link to="/student/timetable" className="text-[13px] font-medium text-brand-700 hover:underline">Full week</Link>}>
            {timetable.isLoading ? <div className="h-24" /> : <DayLine slots={today.map((slot) => ({ ...slot, to: `/student/courses/${slot.classSectionId}` }))} empty="No classes today." />}
          </Section>
          {care.length > 0 && (
            <Section title="Attendance to watch" bodyClassName="p-0"><ul className="divide-y divide-ink-100">{care.map((row) => (
              <li key={row.classSectionId}><Link to={`/student/courses/${row.classSectionId}?tab=attendance`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-ink-25"><AlertTriangle className={`size-5 shrink-0 ${Number(row.attendancePercent) < min ? 'text-danger-700' : 'text-warning-700'}`} /><span className="min-w-0 flex-1"><span className="block font-medium text-ink-900">{row.courseTitle}</span><span className="text-[13px] text-ink-600">{roomText(row, min)}</span></span><span className={`font-display text-[18px] font-semibold tabular-nums ${Number(row.attendancePercent) < min ? 'text-danger-700' : 'text-warning-700'}`}>{Number(row.attendancePercent)}%</span></Link></li>
            ))}</ul></Section>
          )}
          <Section title="From the university" action={<Link to="/student/notices" className="text-[13px] font-medium text-brand-700 hover:underline">All announcements</Link>}><NewsLines portal="student" to="/student/notices" /></Section>
          <Section title="From your teachers" action={<Link to="/student/notices?from=courses" className="text-[13px] font-medium text-brand-700 hover:underline">All notices</Link>}>
            {posts.data?.length ? <PostList posts={posts.data.slice(0, 4)} showCourse /> : <p className="text-ink-500">Notices and materials from your courses appear here.</p>}
          </Section>
        </div>
        <div className="space-y-6">
          <Section bodyClassName="p-5">
            <div className="flex items-center gap-5">
              <Ring value={kpis.cgpa} max={4} size={116} stroke={10} tone={Number(kpis.cgpa) < 2 ? 'danger' : 'brand'} label={`CGPA ${Number(kpis.cgpa).toFixed(2)} of 4`}><span className="font-display text-[26px] font-semibold tabular-nums text-ink-900">{Number(kpis.cgpa).toFixed(2)}</span><span className="text-[12px] text-ink-500">CGPA</span></Ring>
              <div className="flex-1 space-y-4">
                <Meter label="Credits earned" value={kpis.earnedCredits} max={required} text={required ? `${kpis.earnedCredits} of ${required}` : kpis.earnedCredits} />
                <Meter label="Attendance" value={average} max={100} text={average === null ? 'Not yet' : `${average}%`} tone={attendanceTone(average, min)} />
              </div>
            </div>
            <Link to="/student/results" className="mt-4 inline-block text-[13px] font-medium text-brand-700 hover:underline">See results</Link>
          </Section>
          <Section title="Next paper" bodyClassName="px-5 py-4">
            {papers.length ? <><p className="font-display text-[20px] font-semibold text-ink-900">{paperDay(papers[0].startsAt)}</p><p className="text-[13.5px] text-ink-700">{papers[0].course.courseTitle}</p><p className="mt-1 text-[13px] text-ink-500">{paperTime(papers[0].startsAt, papers[0].durationMin)}{papers[0].roomCode && `, room ${papers[0].roomCode}, seat ${papers[0].seatNo}`}</p><p className="mt-1 text-[13px] text-ink-500">in {daysUntil(papers[0].startsAt)} days{papers.length > 1 && `, ${papers.length - 1} more after it`}</p><Button asChild variant="secondary" className="mt-3"><Link to="/student/exams">Exam slip</Link></Button></> : <p className="text-ink-500">No exam is scheduled.</p>}
          </Section>
          <Section title="Fees" bodyClassName="px-5 py-4"><p className="flex items-baseline justify-between gap-3"><span className="text-ink-600">{Number(kpis.outstanding) > 0 ? 'Left to pay' : 'Nothing to pay'}</span><span className={`font-display text-[20px] font-semibold tabular-nums ${Number(kpis.outstanding) > 0 ? 'text-danger-700' : 'text-ink-900'}`}>{formatMoney(kpis.outstanding)}</span></p><Link to="/student/fees" className="mt-2 inline-block text-[13px] font-medium text-brand-700 hover:underline">{Number(kpis.outstanding) > 0 ? 'View and print vouchers' : 'Fee record'}</Link></Section>
        </div>
      </div>
    </div>
  );
}

const TONE = { brand: 'bg-brand-600', success: 'bg-success-700', warning: 'bg-warning-700', danger: 'bg-danger-700' };
function Meter({ label, value, max, text, tone = 'brand' }) {
  return <div><p className="flex justify-between gap-2 text-[13px]"><span className="text-ink-600">{label}</span><span className="font-semibold tabular-nums text-ink-900">{text}</span></p><span className="mt-1.5 block h-2 rounded-full bg-ink-100"><span className={`block h-2 rounded-full ${TONE[tone]}`} style={{ width: `${max ? Math.min(100, (100 * Number(value ?? 0)) / max) : 0}%` }} /></span></div>;
}
