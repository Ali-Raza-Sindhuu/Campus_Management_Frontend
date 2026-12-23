import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Award, BookOpen, CalendarDays, GraduationCap, LockKeyhole, Printer, ScrollText } from 'lucide-react';
import { useStudentEnrollments, useStudentTerms } from '@/features/registration/queries';
import { defaultTerm } from '@/features/registration/components/RegistrationUi';
import { useStudentAssessments, useStudentResults, useStudentSlip, useStudentTranscript } from '@/features/exams/queries';
import { GradeBadge, MARKS, paperDay, paperTime } from '@/features/exams/components/ExamUi';
import { Section, StandingBadge, Tile } from '@/features/students/components/StudentUi';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { GpaTrend } from '@/portals/shared/GpaTrend';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize } from '@/shared/lib/format';

/** S-06 Assessments, S-07 Results & transcript, S-19 Exam slip — docs/14, rules docs/13 §9.0. */
export default function StudentExamPages() {
  const path = useLocation().pathname;
  if (path.endsWith('/exams')) return <SlipPage />;
  return path.endsWith('/results') ? <ResultsPage /> : <AssessmentsPage />;
}

/** A hold (423) is not an error to retry: say what it blocks and where to clear it. */
function Blocked({ error, onRetry }) {
  if (error.status !== 423) return <ErrorState error={error} onRetry={onRetry} />;
  return <Card className="flex items-start gap-3 bg-warning-50 p-5 text-[13.5px] text-warning-700"><LockKeyhole className="mt-0.5 size-5 shrink-0" /><p>{error.message}</p></Card>;
}
const PrintLink = ({ to, children }) => <Button variant="secondary" asChild><a href={to} target="_blank" rel="noreferrer"><Printer className="size-4" />{children}</a></Button>;

function SlipPage() {
  useDocumentTitle('Exam slip');
  const slip = useStudentSlip();
  const d = slip.data;
  const barred = (d?.courses ?? []).filter((course) => !course.allowed).length;
  const next = (d?.courses ?? []).flatMap((course) => [course.midterm, course.final]).filter((paper) => paper && new Date(paper.startsAt) > new Date()).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))[0];
  return (
    <div>
      <PageHeader title="Exam slip" description="Your papers, rooms and seats. Print the slip and bring it with your student ID card to every paper." actions={d?.published && <PrintLink to="/print/slip">Print slip</PrintLink>} />
      {slip.isLoading && <Skeleton className="mt-6 h-72" />}
      {slip.error && <div className="mt-6"><Blocked error={slip.error} onRetry={slip.refetch} /></div>}
      {d && !d.courses.length && <div className="mt-6"><EmptyState icon={CalendarDays} title="No registered courses" description="Your papers appear here once you are registered in a term." /></div>}
      {d?.courses.length > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Tile label="Term" value={d.term.code} foot={d.published ? 'Final date sheet published' : 'Final date sheet not published yet'} icon={CalendarDays} />
            <Tile label="Next paper" value={next ? formatDate(next.startsAt) : '—'} foot={next ? paperTime(next.startsAt, next.durationMin) : 'Nothing coming up'} icon={ScrollText} />
            <Tile label="Barred papers" value={barred} foot={barred ? 'The reason is shown below' : 'You may sit every paper'} icon={LockKeyhole} tone={barred ? 'warn' : 'default'} />
          </div>
          <Card className="mt-6 overflow-hidden"><ul className="divide-y divide-ink-100">
            {d.courses.map((course) => (
              <li key={course.enrollmentId} className="flex flex-wrap items-start gap-x-6 gap-y-2 px-5 py-4 text-[13px]">
                <div className="min-w-56 flex-1"><p><span className="font-mono font-semibold">{course.courseCode}</span> {course.courseTitle}</p><p className="text-[12px] text-ink-500">Attendance {course.attendancePercent === null ? 'not marked' : `${course.attendancePercent}%`}</p></div>
                {['midterm', 'final'].map((type) => course[type] && <div key={type} className="w-52"><p className="text-[12px] text-ink-500">{humanize(type)}</p><p className="font-medium">{paperDay(course[type].startsAt)}</p><p className="text-ink-600">{paperTime(course[type].startsAt, course[type].durationMin)}</p><p className="text-ink-600">{course[type].roomCode ? <>Room <b>{course[type].roomCode}</b> · seat <b>{course[type].seatNo}</b></> : 'Room announced later'}</p></div>)}
                {!course.final && <p className="w-52 text-ink-500">Final not scheduled yet</p>}
                <div className="w-44">{course.allowed ? <Badge intent="success" dot>Allowed</Badge> : <><Badge intent="danger" dot>Barred from the final</Badge><p className="mt-1 text-[12px] text-danger-700">{course.reasons.join('; ')}</p></>}</div>
              </li>
            ))}
          </ul></Card>
        </>
      )}
    </div>
  );
}

function AssessmentsPage() {
  useDocumentTitle('Assessments');
  const terms = useStudentTerms();
  const enrollments = useStudentEnrollments(defaultTerm(terms.data ?? [], 'current'));
  const courses = (enrollments.data ?? []).filter((row) => !['dropped', 'withdrawn'].includes(row.status));
  const [picked, setPicked] = useState(null);
  const course = courses.find((row) => row.classSectionId === picked) ?? courses[0];
  return (
    <>
      <PageHeader title="Assessments" description="Your marks in each course, as soon as they are published." />
      {(terms.isLoading || enrollments.isLoading) && <Skeleton className="h-64 rounded-2xl" />}
      {enrollments.data && !courses.length && <EmptyState icon={BookOpen} title="No registered courses" description="Marks appear here for the courses you are registered in." />}
      {course && (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <ul className="grid gap-1 rounded-2xl bg-white p-2 shadow-xs ring-1 ring-ink-200">{courses.map((row) => <li key={row.classSectionId}><button type="button" aria-pressed={row === course} onClick={() => setPicked(row.classSectionId)} className={cn('w-full rounded-lg px-3 py-2.5 text-left', row === course ? 'bg-brand-50' : 'hover:bg-ink-50')}><span className={cn('block text-[14px] font-medium', row === course ? 'text-brand-800' : 'text-ink-900')}>{row.courseTitle}</span><span className="font-mono text-[12px] text-ink-500">{row.courseCode}</span></button></li>)}</ul>
          <MarksTable sectionId={course.classSectionId} courseCode={course.courseCode} />
        </div>
      )}
    </>
  );
}

/** Marks of one course: each component's share of the final mark is a bar, filled by what was earned. Also a tab of the course page. */
export function MarksTable({ sectionId, courseCode }) {
  const { data: rows, error, refetch, isLoading } = useStudentAssessments(sectionId);
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-64 rounded-2xl" />;
  if (!rows?.length) return <EmptyState icon={ScrollText} title="Nothing published yet" description={`Your teacher has not set up the assessments of ${courseCode ?? 'this course'} yet.`} />;
  const weighted = (row) => (row.isAbsent ? 0 : (Number(row.obtainedMarks ?? 0) / Number(row.totalMarks)) * Number(row.weightPercent));
  const published = rows.filter((row) => row.isPublished);
  const earned = published.reduce((sum, row) => sum + weighted(row), 0);
  const outOf = published.reduce((sum, row) => sum + Number(row.weightPercent), 0);
  return (
    <section className="rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
      <div className="px-5 pt-5">
        <p className="flex flex-wrap items-baseline justify-between gap-2"><span><span className="font-display text-[28px] font-semibold tabular-nums text-ink-900">{earned.toFixed(1)}</span><span className="text-[14px] text-ink-600"> of {outOf} marks so far</span></span><span className="text-[13px] text-ink-500">{outOf < 100 ? `${Math.round(100 - outOf)}% still to come` : 'All marks are published'}</span></p>
        <div className="mt-3 flex gap-1" aria-hidden="true">{rows.map((row) => <span key={row.id} title={`${row.name}: ${row.weightPercent}%`} className={cn('h-3 overflow-hidden rounded-sm', row.isPublished ? 'bg-brand-100' : 'bg-ink-100')} style={{ flexGrow: Number(row.weightPercent), flexBasis: 0 }}>{row.isPublished && <span className="block h-full bg-brand-600" style={{ width: `${(100 * weighted(row)) / Number(row.weightPercent || 1)}%` }} />}</span>)}</div>
      </div>
      <div className="mt-4 overflow-x-auto"><table><caption className="sr-only">{courseCode} marks</caption>
        <thead><tr><th scope="col">Assessment</th><th scope="col">Weight</th><th scope="col">Marks</th><th scope="col" className="text-right">Adds to total</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}><td><span className="font-medium text-ink-900">{row.name}</span>{row.dueOn && <span className="block text-[12px] text-ink-500">Due {formatDate(row.dueOn)}</span>}{row.remarks && <span className="block text-[12px] text-ink-500">{row.remarks}</span>}</td><td className="tabular-nums">{row.weightPercent}%</td><td className="tabular-nums">{!row.isPublished ? <span className="text-ink-500">Pending</span> : row.isAbsent ? <span className="text-danger-700">Absent</span> : `${row.obtainedMarks} / ${row.totalMarks}`}</td><td className="text-right font-medium tabular-nums text-ink-900">{row.isPublished ? weighted(row).toFixed(1) : '—'}</td></tr>)}</tbody>
      </table></div>
    </section>
  );
}

const gp = (value) => Number(value ?? 0).toFixed(2);
function ResultsPage() {
  useDocumentTitle('Results & transcript');
  const results = useStudentResults();
  const transcript = useStudentTranscript();
  const terms = useMemo(() => {
    const map = new Map();
    for (const row of results.data ?? []) { if (!map.has(row.termId)) map.set(row.termId, { ...row, courses: [] }); map.get(row.termId).courses.push(row); }
    return [...map.values()];
  }, [results.data]);
  const totals = transcript.data?.totals;
  // Until every course of the latest term is published its SGPA covers only some of the credits.
  const latest = useStudentEnrollments(terms[0]?.termId);
  const registered = (latest.data ?? []).filter((row) => ['registered', 'completed'].includes(row.status)).length;
  const provisional = terms.length > 0 && registered > terms[0].courses.length ? `Provisional: ${terms[0].courses.length} of ${registered} courses published` : null;
  const history = [...terms].reverse();
  return (
    <div>
      <PageHeader title="Results & transcript" description="Published results by term. A repeated course counts once, with the best attempt." actions={terms.length > 0 && transcript.data && <PrintLink to="/print/my-transcript">Unofficial transcript</PrintLink>} />
      {results.isLoading && <Skeleton className="mt-6 h-72" />}
      {results.error && <div className="mt-6"><Blocked error={results.error} onRetry={results.refetch} /></div>}
      {results.data && !terms.length && <div className="mt-6"><EmptyState icon={GraduationCap} title="No published results" description="Your grades appear here after the Controller of Examinations publishes them." /></div>}
      {terms.length > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Tile label="CGPA" value={gp(terms[0].cgpa)} foot={`After ${terms[0].termName}`} icon={GraduationCap} />
            <Tile label="Last SGPA" value={gp(terms[0].sgpa)} foot={provisional ?? terms[0].termCode} icon={Award} />
            <Tile label="Credits earned" value={totals ? `${totals.earnedCredits}${totals.requiredCredits ? ` of ${totals.requiredCredits}` : ''}` : '—'} foot="Towards the degree" icon={BookOpen} />
          </div>
          {history.length > 1 && <Section className="mt-6" title="GPA by term"><GpaTrend terms={history} /></Section>}
          <div className="mt-6 space-y-4">{terms.map((term) => (
            <Section key={term.termId} title={term.termName} description={`${term.attemptedCredits} credits attempted · ${term.earnedCredits} earned`} bodyClassName="p-0 overflow-x-auto"
              action={<div className="flex items-center gap-3 text-[13px]">{term.standing && term.standing !== 'good' && <StandingBadge standing={term.standing} />}<span>SGPA <b className="tabular-nums">{gp(term.sgpa)}</b></span><span>CGPA <b className="tabular-nums">{gp(term.cgpa)}</b></span></div>}>
              <table className="w-full min-w-[520px] text-[13px]"><caption className="sr-only">{term.termName} grades</caption>
                <thead className="bg-ink-25 text-left text-[12px] text-ink-500"><tr><th scope="col" className="px-5 py-2.5">Course</th><th scope="col">Credits</th><th scope="col">Total</th><th scope="col">Grade</th><th scope="col" className="px-5 text-right">Points</th></tr></thead>
                <tbody className="divide-y divide-ink-100">{term.courses.map((row) => { const mark = row.remark ?? (Number(row.inGpa) ? null : 'R'); const w = row.letterGrade === 'W'; return <tr key={row.resultId}><td className="px-5 py-2.5"><span className="font-mono font-semibold">{row.courseCode}</span> {row.courseTitle}{row.resultStatus === 'changed' && <span className="ml-2 text-[12px] text-ink-500">grade corrected</span>}</td><td className="tabular-nums">{row.creditHours}</td><td className="tabular-nums">{w ? '—' : `${Number(row.totalPercent).toFixed(1)}%`}</td><td><GradeBadge letter={row.letterGrade} mark={mark} /></td><td className="px-5 text-right tabular-nums">{w ? '—' : gp(row.gradePoint)}</td></tr>; })}</tbody></table>
            </Section>
          ))}</div>
          <p className="mt-4 text-[12.5px] text-ink-500">{Object.entries(MARKS).map(([key, text]) => `${key}: ${text}.`).join(' ')}</p>
          {transcript.error && <div className="mt-4"><Blocked error={transcript.error} onRetry={transcript.refetch} /></div>}
          {transcript.data?.issued?.length > 0 && <Section className="mt-6" title="Transcripts issued to you"><ul className="space-y-2 text-[13px]">{transcript.data.issued.map((row) => <li key={row.transcriptNo} className="flex justify-between gap-3"><span className="font-mono">{row.transcriptNo}</span><span>{humanize(row.transcriptType)} · {formatDate(row.issuedOn)}</span></li>)}</ul></Section>}
        </>
      )}
    </div>
  );
}
