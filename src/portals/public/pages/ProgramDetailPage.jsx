import { Link, useParams } from 'react-router-dom';
import { BookOpen, Briefcase, CalendarClock, CheckCircle2, Clock, GraduationCap, Layers, Target, Users } from 'lucide-react';
import { useProgram } from '@/features/academic/queries';
import { Accordion, Badge, Button, Card, ErrorState, Skeleton } from '@/shared/ui';
import { PageHero } from '@/shared/ui/public';
import { daysUntil, formatDate, formatMoney, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import NotFoundPage from './NotFoundPage';

const sections = [['overview', 'Overview'], ['curriculum', 'Curriculum'], ['eligibility', 'Eligibility'], ['fees', 'Fees'], ['careers', 'Careers']];

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-lg bg-ink-50 text-ink-700 ring-1 ring-ink-200"><Icon className="size-[18px]" aria-hidden="true" /></span>
      <span><span className="block text-[12.5px] text-ink-500">{label}</span><span className="font-medium text-ink-950">{value}</span></span>
    </div>
  );
}

/** P-03 Programme detail — docs/12. */
export default function ProgramDetailPage() {
  const { code } = useParams();
  const { data: program, isPending, isError, error, refetch } = useProgram(code);
  useDocumentTitle(program?.name);
  if (isPending) return <div className="container-page py-16"><Skeleton className="h-96" /></div>;
  if (isError) return error.status === 404 ? <NotFoundPage /> : <div className="container-page py-16"><ErrorState error={error} onRetry={refetch} /></div>;

  const { admission, feeStructure, curriculum } = program;
  return (
    <>
      <PageHero title={program.name} description={program.summary} breadcrumbs={[{ label: 'Programmes', to: '/academics/programs' }, { label: program.shortName }]}>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <Fact icon={GraduationCap} label="Level" value={program.levelName} />
          <Fact icon={Clock} label="Duration" value={`${program.durationYears} years · ${program.totalSemesters} semesters`} />
          <Fact icon={BookOpen} label="Credit hours" value={program.totalCreditHours} />
          <Fact icon={Layers} label="Timing" value={humanize(program.mode)} />
        </div>
      </PageHero>

      <nav aria-label="On this page" className="sticky top-16 z-20 border-b border-ink-200 bg-white/90 backdrop-blur-md">
        <div className="container-page flex gap-1 overflow-x-auto py-2">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-950">{label}</a>)}
        </div>
      </nav>

      <div className="container-page grid gap-12 py-14 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-16">
          <section id="overview" className="scroll-mt-32">
            <h2 className="text-3xl font-semibold">Overview</h2>
            <p className="mt-4 text-lg leading-8 text-ink-600">{program.description}</p>
            <p className="mt-4 text-ink-600">Offered by the <Link to={`/academics/departments/${program.departmentCode}`} className="font-semibold text-brand-600 hover:underline">{program.departmentName}</Link>, {program.facultyName}.</p>
            {program.outcomes.length > 0 && (
              <div className="mt-8 rounded-xl bg-ink-50 p-6">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><Target className="size-5 text-brand-600" aria-hidden="true" />What you will be able to do</h3>
                <ul className="mt-4 space-y-3">{program.outcomes.map((outcome) => <li key={outcome.code} className="flex gap-3 text-ink-700"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-700" aria-hidden="true" />{outcome.statement}</li>)}</ul>
              </div>
            )}
          </section>

          <section id="curriculum" className="scroll-mt-32">
            <h2 className="text-3xl font-semibold">Curriculum</h2>
            {curriculum ? (
              <>
                <p className="mt-2 text-ink-500">{curriculum.name} · {curriculum.totalCreditHours} credit hours</p>
                <Accordion className="mt-6" defaultValue="1" items={curriculum.semesters.map((semester) => ({
                  id: String(semester.number),
                  title: `Semester ${semester.number}`,
                  meta: `${semester.courses.length} courses · ${semester.creditHours} credit hours`,
                  content: (
                    <table className="w-full text-left text-[15px]">
                      <caption className="sr-only">Semester {semester.number} courses</caption>
                      <thead className="text-xs uppercase tracking-[0.08em] text-ink-500"><tr><th scope="col" className="py-2 pr-3 font-semibold">Code</th><th scope="col" className="py-2 pr-3 font-semibold">Course</th><th scope="col" className="py-2 text-right font-semibold">Cr. hrs</th></tr></thead>
                      <tbody className="divide-y divide-ink-100">
                        {semester.courses.map((course) => (
                          <tr key={course.code}>
                            <td className="py-2.5 pr-3 font-mono text-sm text-ink-600">{course.code}</td>
                            <td className="py-2.5 pr-3 text-ink-800">{course.title}{course.category === 'gen_ed' && <Badge intent="neutral" className="ml-2">General education</Badge>}{course.labCreditHours > 0 && <Badge intent="info" className="ml-2">Lab</Badge>}</td>
                            <td className="py-2.5 text-right tabular-nums text-ink-700">{course.creditHours}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ),
                }))} />
              </>
            ) : <p className="mt-4 text-ink-500">The scheme of studies will be published soon.</p>}
          </section>

          <section id="eligibility" className="scroll-mt-32">
            <h2 className="text-3xl font-semibold">Eligibility</h2>
            {admission.eligibility ? (
              <div className="mt-6 overflow-hidden rounded-xl border border-ink-200">
                <table className="w-full text-left">
                  <thead className="bg-ink-50 text-sm text-ink-600"><tr><th scope="col" className="px-5 py-3 font-semibold">Qualification</th><th scope="col" className="px-5 py-3 font-semibold">Minimum</th><th scope="col" className="px-5 py-3 font-semibold">Details</th></tr></thead>
                  <tbody className="divide-y divide-ink-100">
                    {admission.eligibility.rules.map((rule) => (
                      <tr key={rule.qualificationLevel}><td className="px-5 py-3.5 font-medium capitalize">{rule.qualificationLevel}</td><td className="px-5 py-3.5 tabular-nums">{rule.minPercent}%</td><td className="px-5 py-3.5 text-ink-600">{rule.note}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="mt-4 text-ink-500">Contact the admissions office for eligibility details.</p>}
            {admission.isOpen && <p className="mt-4 text-ink-600">Selection: {admission.requiresTest ? 'admission test' : ''}{admission.requiresTest && admission.requiresInterview ? ' and ' : ''}{admission.requiresInterview ? 'interview' : ''}, then merit list.</p>}
          </section>

          <section id="fees" className="scroll-mt-32">
            <h2 className="text-3xl font-semibold">Fees</h2>
            {feeStructure ? (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <Card className="p-6">
                  <h3 className="font-semibold">Every semester</h3>
                  <ul className="mt-4 divide-y divide-ink-100">{feeStructure.perSemester.map((line) => <li key={line.code} className="flex justify-between py-2.5 text-ink-700"><span>{line.name}</span><span className="tabular-nums">{formatMoney(line.amount)}</span></li>)}</ul>
                  <p className="mt-3 flex justify-between border-t border-ink-200 pt-3 font-semibold"><span>Semester total</span><span className="tabular-nums">{formatMoney(feeStructure.semesterTotal)}</span></p>
                </Card>
                <Card className="p-6">
                  <h3 className="font-semibold">One-time at admission</h3>
                  <ul className="mt-4 divide-y divide-ink-100">{feeStructure.oneTime.map((line) => <li key={line.code} className="flex justify-between py-2.5 text-ink-700"><span>{line.name}</span><span className="tabular-nums">{formatMoney(line.amount)}</span></li>)}</ul>
                  <div className="mt-4 rounded-lg bg-brand-50 p-4"><p className="text-sm text-brand-700">First semester payable</p><p className="font-display text-2xl font-semibold text-brand-800">{formatMoney(feeStructure.firstSemesterTotal)}</p></div>
                </Card>
                <p className="text-sm text-ink-500 md:col-span-2">Estimated total for the full programme: <strong className="text-ink-800">{formatMoney(feeStructure.programTotal)}</strong> ({feeStructure.academicYearLabel} rates). Scholarships can reduce this significantly — <Link to="/admissions/scholarships" className="font-semibold text-brand-600 hover:underline">see scholarships</Link>.</p>
              </div>
            ) : <p className="mt-4 text-ink-500">Fee details will be published soon.</p>}
          </section>

          <section id="careers" className="scroll-mt-32">
            <h2 className="text-3xl font-semibold">Career prospects</h2>
            <div className="mt-6 flex flex-wrap gap-3">{program.careerProspects.map((career) => <span key={career} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-ink-800 ring-1 ring-ink-200"><Briefcase className="size-4 text-brand-600" aria-hidden="true" />{career}</span>)}</div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-36 lg:self-start">
          <Card className="overflow-hidden">
            <div className={admission.isOpen ? 'bg-night-950 p-6 text-white' : 'bg-ink-50 p-6'}>
              {admission.isOpen ? (
                <>
                  <Badge intent="success" dot className="bg-white ring-0">Admissions open</Badge>
                  <p className="mt-3 font-display text-xl font-medium text-white">{admission.cycleName}</p>
                  <p className="mt-1 text-white/75">Apply by {formatDate(admission.closesAt)}{daysUntil(admission.closesAt) > 0 ? ` · ${daysUntil(admission.closesAt)} days left` : ''}</p>
                </>
              ) : (
                <><Badge intent="neutral" dot>Admissions closed</Badge><p className="mt-3 font-display text-lg font-semibold">Next intake opens soon</p><p className="mt-1 text-ink-500">Leave your details and we’ll notify you.</p></>
              )}
            </div>
            <div className="space-y-4 p-6">
              {admission.isOpen && (
                <ul className="space-y-3 text-sm text-ink-600">
                  <li className="flex items-center gap-2"><Users className="size-4 text-ink-400" aria-hidden="true" />{admission.totalSeats} seats</li>
                  {admission.testDate && <li className="flex items-center gap-2"><CalendarClock className="size-4 text-ink-400" aria-hidden="true" />Admission test {formatDate(admission.testDate)}</li>}
                  <li className="flex items-center gap-2"><BookOpen className="size-4 text-ink-400" aria-hidden="true" />Application fee {formatMoney(admission.applicationFee)}</li>
                </ul>
              )}
              <Button asChild variant="public-cta" size="lg" className="w-full"><Link to={admission.isOpen ? '/admissions' : `/admissions/inquiry?program=${program.code}`}>{admission.isOpen ? 'Apply now' : 'Notify me'}</Link></Button>
              <Button asChild variant="secondary" size="lg" className="w-full"><Link to={`/admissions/inquiry?program=${program.code}`}>Ask a question</Link></Button>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
