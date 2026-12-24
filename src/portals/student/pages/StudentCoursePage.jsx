import { useParams, useSearchParams } from 'react-router-dom';
import { useStudentAttendance, useStudentAttendanceDetail, useStudentEnrollments, useStudentTimetable } from '@/features/registration/queries';
import { EligibilityBadge } from '@/features/registration/components/RegistrationUi';
import { roomText, useCoursePosts } from '@/features/teaching/studentApi';
import { Section } from '@/features/hr/components/HrUi';
import { AttendanceDots, AttendanceKey, DAYS, Fact, Ring, attendanceTone, clock, dayShort } from '@/portals/shared/kit';
import { Badge, EmptyState, PageHeader, Skeleton, Tabs } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PortalNotFound } from '@/portals/shared/NotFound';
import { PostList, useCurrentTerm } from '../components';
import { MarksTable } from './StudentExamPages';

const STATUS = { present: ['Present', 'success'], late: ['Late', 'warning'], absent: ['Absent', 'danger'], leave: ['On leave', 'info'] };

/** S-02 detail — notices and materials, attendance class by class, and marks of one course. */
export default function StudentCoursePage() {
  const { sectionId } = useParams();
  const [params, setParams] = useSearchParams();
  const current = useCurrentTerm();
  // A course of an earlier term is opened with ?term=, so its record is read from that term.
  const termId = params.get('term') ?? current.termId;
  const all = useStudentEnrollments(termId);
  const row = all.data?.find((item) => String(item.classSectionId) === sectionId);
  const attendance = useStudentAttendance(termId);
  const timetable = useStudentTimetable(termId);
  const sessions = useStudentAttendanceDetail(Number(sectionId));
  const posts = useCoursePosts(sectionId);
  useDocumentTitle(row ? row.courseTitle : 'Course');
  if (all.isLoading || !termId) return <Skeleton className="h-96 rounded-2xl" />;
  const summary = attendance.data?.rows?.find((item) => String(item.classSectionId) === sectionId);
  const course = row ?? summary ?? posts.data?.[0];
  if (!course && !attendance.isLoading && !posts.isLoading) return <PortalNotFound title="This course is not one of yours" description="Only the courses you are registered in open here." to="/student/courses" back="My courses" />;
  const min = attendance.data?.rules?.minPercent ?? 75;
  const slots = (timetable.data ?? []).filter((slot) => String(slot.classSectionId) === sectionId);
  const held = (sessions.data ?? []).filter((item) => item.attendanceStatus);
  return (
    <>
      <PageHeader title={course?.courseTitle ?? 'Course'} breadcrumbs={[{ label: 'My courses', to: '/student/courses' }, { label: course?.courseCode ?? '' }]} description={row ? `${row.courseCode}, section ${row.sectionCode}, ${row.instructorName ?? 'teacher to be announced'}` : undefined} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Tabs label="Course" value={params.get('tab') ?? 'notices'} onValueChange={(tab) => setParams((before) => { before.set('tab', tab); return before; }, { replace: true })} tabs={[
          { value: 'notices', label: 'Notices and materials', count: posts.data?.length, content: posts.data?.length ? <Section><PostList posts={posts.data} /></Section> : <EmptyState title="Nothing shared yet" description="Your teacher's notices and materials appear here." /> },
          { value: 'attendance', label: 'Attendance', content: held.length ? (
            <Section bodyClassName="p-0"><ul className="divide-y divide-ink-100">{held.map((item) => <li key={item.id} className="grid grid-cols-[104px_1fr_auto] items-center gap-4 px-5 py-3"><span className="text-[13px] font-medium text-ink-900">{dayShort(item.sessionDate)}<span className="block text-[12px] font-normal text-ink-500">{clock(item.startTime)}</span></span><span className="min-w-0 truncate text-ink-700">{item.topic || <span className="text-ink-500">No topic written</span>}</span><Badge intent={STATUS[item.attendanceStatus]?.[1]}>{STATUS[item.attendanceStatus]?.[0]}</Badge></li>)}</ul></Section>
          ) : <EmptyState title="No class recorded yet" description="Classes appear here once your teacher submits attendance." /> },
          { value: 'marks', label: 'Marks', content: <MarksTable sectionId={sectionId} courseCode={course?.courseCode} /> },
        ]} />
        <div className="space-y-6">
          {summary && <Section><div className="flex items-center gap-4"><Ring value={summary.attendancePercent} size={92} stroke={9} tone={attendanceTone(summary.attendancePercent, min)} label="Attendance"><span className="font-display text-[20px] font-semibold tabular-nums">{summary.attendancePercent === null ? '—' : `${Math.round(summary.attendancePercent)}%`}</span></Ring><div><EligibilityBadge value={summary.eligibility} /><p className="mt-2 text-[13px] text-ink-700">{roomText(summary, min)}</p></div></div>
            {held.length > 0 && <div className="mt-5 space-y-3"><AttendanceDots marks={[...held].reverse().map((item) => ({ date: item.sessionDate, status: item.attendanceStatus }))} /><AttendanceKey /></div>}</Section>}
          <Section title="Details" bodyClassName="px-5 py-2"><dl className="divide-y divide-ink-100"><Fact label="Teacher">{row?.instructorName}</Fact><Fact label="Credit hours">{row?.credits}</Fact>{slots.map((slot) => <Fact key={slot.dayOfWeek + slot.startTime} label={DAYS[slot.dayOfWeek - 1]}>{clock(slot.startTime)}, {slot.roomCode ?? 'room TBA'}</Fact>)}</dl></Section>
        </div>
      </div>
    </>
  );
}
