import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Mail, UsersRound } from 'lucide-react';
import { recommendRequest, teacherPhotoUrl, useAdvisee, useAdvisees, useAdvisingRequests, useSupervisions, useTeacherMutation } from '@/features/teaching/api';
import { StandingBadge } from '@/features/students/components/StudentUi';
import { Section } from '@/features/hr/components/HrUi';
import { Fact, PersonPhoto, Ring, attendanceTone } from '@/portals/shared/kit';
import { GpaTrend } from '@/portals/shared/GpaTrend';
import { Badge, Button, EmptyState, ErrorState, PageHeader, SearchInput, SegmentedControl, Skeleton, StatusBadge, usePrompt } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate, humanize } from '@/shared/lib/format';

const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);
const gpa = (value) => (value === null || value === undefined ? '—' : Number(value).toFixed(2));
/** Who needs the advisor first: holds, probation, low attendance. */
const concerns = (row) => [row.holds > 0 && `${row.holds} ${row.holds === 1 ? 'hold' : 'holds'}`, ['probation', 'dismissal_recommended'].includes(row.academicStanding) && humanize(row.academicStanding), row.lowAttendance > 0 && `Low attendance in ${row.lowAttendance}`].filter(Boolean);

/** T-07, T-08, T-09 — advisees, their course change requests and supervised theses. */
export function AdviseesPage() {
  useDocumentTitle('Advisees');
  const [params, setParams] = useSearchParams();
  const view = ['requests', 'projects'].includes(params.get('view')) ? params.get('view') : 'students';
  const requests = useAdvisingRequests();
  const waiting = (requests.data ?? []).filter((row) => row.status === 'pending' && row.advisorStatus === 'pending').length;
  return (
    <>
      <PageHeader title="Advisees"
        actions={<SegmentedControl label="View" value={view} onChange={(value) => setParams(value === 'students' ? {} : { view: value }, { replace: true })} items={[{ value: 'students', label: 'Students' }, { value: 'requests', label: `Course requests${waiting ? ` (${waiting})` : ''}` }, { value: 'projects', label: 'Final projects' }]} />} />
      {view === 'students' && <Students />}{view === 'requests' && <Requests query={requests} />}{view === 'projects' && <Projects />}
    </>
  );
}

function Students() {
  const { data, error, refetch, isLoading } = useAdvisees();
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-64 rounded-2xl" />;
  if (!data.length) return <EmptyState icon={UsersRound} title="No advisees" description="The academic office assigns an advisor to each batch section. Students appear here when yours is set." />;
  const rows = data.filter((row) => `${row.fullName} ${row.registrationNo}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => concerns(b).length - concerns(a).length || a.registrationNo.localeCompare(b.registrationNo));
  return (
    <>
      <SearchInput value={search} onChange={setSearch} placeholder="Name or registration number" className="mb-4 w-full sm:w-72" />
      <div className="overflow-x-auto rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
        <table className="stack-rows"><thead><tr><th scope="col">Student</th><th scope="col">Batch</th><th scope="col">Semester</th><th scope="col">CGPA</th><th scope="col">Credits earned</th><th scope="col">Needs attention</th></tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.id} className="cursor-pointer" onClick={() => navigate(`/teacher/advisees/${row.id}`)}>
              <td><span className="flex items-center gap-3"><PersonPhoto name={row.fullName} src={teacherPhotoUrl(row.id, row.photoVersion)} /><span><Link to={`/teacher/advisees/${row.id}`} onClick={(event) => event.stopPropagation()} className="block font-medium text-ink-900 hover:text-brand-700">{row.fullName}</Link><span className="font-mono text-[12px] text-ink-500">{row.registrationNo}</span></span></span></td>
              <td data-label="Batch">{row.batchCode} {row.batchSection}</td><td data-label="Semester">{row.currentSemester}</td><td data-label="CGPA" className={cn('font-semibold tabular-nums', row.cgpa !== null && row.cgpa < 2 ? 'text-danger-700' : 'text-ink-900')}>{gpa(row.cgpa)}</td><td data-label="Credits earned" className="tabular-nums">{row.earnedCredits}</td>
              <td data-label="Needs attention">{concerns(row).length ? <span className="flex flex-wrap gap-1.5">{concerns(row).map((text) => <Badge key={text} intent="danger">{text}</Badge>)}</span> : row.academicStanding === 'deans_list' ? <StandingBadge standing="deans_list" /> : <span className="text-ink-500">None</span>}</td>
            </tr>
          ))}</tbody></table>
      </div>
    </>
  );
}

const ACTIONS = { add: 'Add', drop: 'Drop', swap: 'Change section' };
const ADVICE = { recommended: ['Recommended', 'success'], not_recommended: ['Not recommended', 'danger'], approved: ['Recommended', 'success'], rejected: ['Not recommended', 'danger'] };
function Requests({ query }) {
  const recommend = useTeacherMutation(recommendRequest);
  const [ask, dialog] = usePrompt();
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (query.isLoading) return <Skeleton className="h-64 rounded-2xl" />;
  if (!query.data.length) return <EmptyState title="No course change requests" description="When an advisee asks to add or drop a course, it comes here for your recommendation." />;
  const answer = async (row, decision) => {
    const no = decision === 'not_recommended';
    const values = await ask({ title: no ? `Do not recommend this request?` : `Recommend this request?`, description: `${row.fullName}: ${ACTIONS[row.action] ?? humanize(row.action)} ${row.courseCode} ${row.courseTitle}. The Registrar sees your answer.`, submitLabel: no ? 'Do not recommend' : 'Recommend', fields: [{ name: 'note', label: no ? 'Reason' : 'Note (optional)', type: 'textarea', required: no }] });
    if (values) recommend.mutate({ id: row.id, decision, note: values.note?.trim() || undefined }, { onSuccess: () => toast.success('Sent to the Registrar'), onError: fail });
  };
  return (
    <ul className="space-y-3">
      {query.data.map((row) => (
        <li key={row.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200">
          <div className="min-w-0 basis-80 flex-1">
            <p className="text-[15px] font-semibold text-ink-900">{ACTIONS[row.action] ?? humanize(row.action)} {row.courseCode} {row.courseTitle}{row.toSectionCode && <span className="inline-flex items-center gap-1 pl-1 font-normal text-ink-600"><ArrowRight className="size-3.5" />{row.toCourseCode} section {row.toSectionCode}</span>}</p>
            <p className="mt-0.5 text-[13px] text-ink-600"><Link className="font-medium text-ink-900 hover:text-brand-700" to={`/teacher/advisees/${row.studentId}`}>{row.fullName}</Link> · {row.registrationNo} · CGPA {gpa(row.cgpa)} · {row.registeredCredits} credits registered in {row.termCode}</p>
            {row.reason && <p className="mt-2 max-w-prose text-[14px] text-ink-800">{row.reason}</p>}
            {row.advisorNote && <p className="mt-1.5 text-[13px] text-ink-500">Your note: {row.advisorNote}</p>}
            <p className="mt-2 text-[12.5px] text-ink-500">Sent {formatDate(row.createdAt)}</p>
          </div>
          {row.status === 'pending' && row.advisorStatus === 'pending'
            ? <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => answer(row, 'not_recommended')}>Do not recommend</Button><Button size="sm" onClick={() => answer(row, 'recommended')}>Recommend</Button></div>
            : <div className="flex flex-col items-end gap-1.5">{ADVICE[row.advisorStatus] && <Badge intent={ADVICE[row.advisorStatus][1]}>{ADVICE[row.advisorStatus][0]}</Badge>}<span className="text-[12.5px] text-ink-500">Registrar: {humanize(row.status)}</span></div>}
        </li>
      ))}
      {dialog}
    </ul>
  );
}

function Projects() {
  const { data, error, refetch, isLoading } = useSupervisions();
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-40 rounded-2xl" />;
  if (!data.length) return <EmptyState title="No project students" description="The academic office records who supervises a project." />;
  return <ul className="space-y-3">{data.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200"><span><span className="block text-[15px] font-semibold text-ink-900">{row.title}</span><span className="text-[13px] text-ink-600">{row.fullName} · {row.registrationNo} · {Number(row.isMain) ? 'Main supervisor' : 'Second supervisor'}</span></span><StatusBadge status={row.status} /></li>)}</ul>;
}

/** Advisee profile: record so far, this term's courses and what is blocking them. */
export function AdviseePage() {
  const { id } = useParams();
  const { data: d, error, refetch, isLoading } = useAdvisee(id);
  useDocumentTitle(d?.fullName ?? 'Advisee');
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <>
      <PageHeader title={d.fullName} breadcrumbs={[{ label: 'Advisees', to: '/teacher/advisees' }, { label: d.registrationNo }]} badge={<StandingBadge standing={d.academicStanding} />} description={`${d.registrationNo} · ${d.programCode} · ${d.batchCode} section ${d.batchSection} · semester ${d.currentSemester}`}
        actions={d.email && <Button asChild variant="secondary"><a href={`mailto:${d.email}`}><Mail />Email</a></Button>} />
      {d.activeHolds.map((hold) => <p key={hold.holdType + hold.placedAt} className="mb-3 rounded-xl bg-danger-50 px-4 py-3 text-[13.5px] text-danger-700"><b>{humanize(hold.holdType.toLowerCase())} hold</b> since {formatDate(hold.placedAt)}: {hold.reason}</p>)}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Section title="GPA by term">{d.terms.length ? <GpaTrend terms={d.terms} /> : <p className="text-ink-500">No published result yet.</p>}</Section>
          <Section title="Courses this term" bodyClassName="p-0"><ul className="divide-y divide-ink-100">{d.courses.map((row) => <li key={row.id} className="flex items-center gap-4 px-5 py-3"><Ring value={row.attendancePercent} size={46} stroke={5} tone={attendanceTone(row.attendancePercent, d.minPercent)} label="Attendance"><span className="text-[11px] font-semibold tabular-nums">{row.attendancePercent === null ? '—' : `${Math.round(row.attendancePercent)}%`}</span></Ring><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink-900">{row.courseTitle}</span><span className="text-[12.5px] text-ink-500"><span className="font-mono">{row.courseCode}</span> · {row.credits} credits · {row.instructorName ?? 'No teacher yet'}</span></span></li>)}{!d.courses.length && <li className="px-5 py-8 text-ink-500">Not registered in any course this term.</li>}</ul></Section>
        </div>
        <Section title="Record" bodyClassName="px-5 py-2"><dl className="divide-y divide-ink-100"><Fact label="CGPA">{gpa(d.cgpa)}</Fact><Fact label="Credits earned">{d.earnedCredits}</Fact><Fact label="Status">{humanize(d.status)}</Fact><Fact label="Phone">{d.phone}</Fact><Fact label="Email"><span className="break-all">{d.email}</span></Fact></dl></Section>
      </div>
    </>
  );
}
