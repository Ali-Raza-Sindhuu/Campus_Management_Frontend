import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStudentAttendance, useStudentEnrollments, useStudentTimetable } from '@/features/registration/queries';
import { TermSelect, TypeBadge } from '@/features/registration/components/RegistrationUi';
import { DAYS, Ring, attendanceTone, clock } from '@/portals/shared/kit';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useCurrentTerm } from '../components';
import { useOwnProject } from '@/features/students/queries';

/** S-02 — one card per registered course; the course page holds the rest. */
export default function StudentCoursesPage() {
  useDocumentTitle('My courses');
  const current = useCurrentTerm();
  const [picked, setPicked] = useState('');
  const termId = picked || current.termId;
  const courses = useStudentEnrollments(termId);
  const attendance = useStudentAttendance(termId);
  const timetable = useStudentTimetable(termId);
  const { data: project } = useOwnProject();
  const rows = (courses.data ?? []).filter((row) => ['registered', 'completed'].includes(row.status));
  const percent = (id) => attendance.data?.rows?.find((row) => row.classSectionId === id)?.attendancePercent ?? null;
  const times = (id) => (timetable.data ?? []).filter((slot) => slot.classSectionId === id).map((slot) => `${DAYS[slot.dayOfWeek - 1].slice(0, 3)} ${clock(slot.startTime)}`).join(', ');
  return (
    <>
      <PageHeader title="My courses" description={rows.length ? `${rows.length} courses, ${rows.reduce((sum, row) => sum + Number(row.credits), 0)} credit hours` : undefined} actions={<TermSelect terms={current.terms.data ?? []} value={termId} onChange={setPicked} />} />
      {courses.error && <ErrorState error={courses.error} onRetry={courses.refetch} />}
      {courses.isLoading && <Skeleton className="h-64 rounded-2xl" />}
      {courses.data && !rows.length && <EmptyState title="No courses in this term" description="Register in your courses while the registration window is open." action={<Button asChild><Link to="/student/registration">Course registration</Link></Button>} />}
      {project && (
        <section aria-label="Final project" className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200">
          <span className="min-w-0"><span className="block text-[13px] text-ink-500">Final project</span><span className="mt-0.5 block text-[17px] font-semibold leading-snug text-ink-900">{project.title}</span>
            <span className="mt-1 block text-[13px] text-ink-600">{project.supervisorEmail ? <a className="font-medium text-brand-700 hover:underline" href={`mailto:${project.supervisorEmail}`}>{project.supervisorName}</a> : project.supervisorName}{project.coSupervisorName && ` and ${project.coSupervisorName}`}</span></span>
          <StatusBadge status={project.status} />
        </section>
      )}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => (
          <Link key={row.id} to={`/student/courses/${row.classSectionId}${termId === current.termId ? '' : `?term=${termId}`}`} className="group flex flex-col rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200 transition hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none">
            <span className="flex items-start justify-between gap-4">
              <span className="min-w-0"><span className="font-mono text-[12.5px] font-semibold text-brand-700">{row.courseCode}</span><span className="mt-1 block text-balance text-[17px] font-semibold leading-snug text-ink-900 group-hover:text-brand-700">{row.courseTitle}</span></span>
              <Ring value={percent(row.classSectionId)} size={64} stroke={6} tone={attendanceTone(percent(row.classSectionId), attendance.data?.rules?.minPercent)} label="Attendance"><span className="text-[14px] font-semibold tabular-nums">{percent(row.classSectionId) === null ? '—' : `${Math.round(percent(row.classSectionId))}%`}</span></Ring>
            </span>
            <span className="mt-3 text-[13px] text-ink-600">{row.instructorName ?? 'Teacher to be announced'}</span>
            <span className="mt-0.5 text-[13px] text-ink-500">{times(row.classSectionId) || 'No weekly slot'}</span>
            <span className="mt-4 flex items-center justify-between border-t border-ink-100 pt-4 text-[13px] text-ink-600"><span>{row.credits} credit hours, section {row.sectionCode}</span>{row.enrollmentType !== 'regular' && <TypeBadge type={row.enrollmentType} />}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
