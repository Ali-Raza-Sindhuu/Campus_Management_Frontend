import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, ClipboardList, CreditCard, FileCheck2, GraduationCap, Info, PenLine, UserPlus } from 'lucide-react';
import { useOpenCycles } from '@/features/admissions/queries';
import { Badge, Button, Card, EmptyState, QueryState, Skeleton } from '@/shared/ui';
import { PageHero, Section, SectionHeading } from '@/shared/ui/public';
import { daysUntil, formatDate, formatMoney } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { IconTile } from '../components/Cards';

const steps = [
  { icon: UserPlus, title: 'Create your account', text: 'Register with your email and verify it with a one-time code.' },
  { icon: PenLine, title: 'Fill the application', text: 'Personal details, academic record and up to three programme choices.' },
  { icon: CreditCard, title: 'Pay the application fee', text: 'Download the bank challan or pay online, then upload proof.' },
  { icon: ClipboardList, title: 'Test & interview', text: 'Download your roll slip and sit the admission test on campus.' },
  { icon: GraduationCap, title: 'Merit list & offer', text: 'Accept your offer, pay the admission fee and you’re enrolled.' },
];

/** P-04 Admissions overview — docs/12. */
export default function AdmissionsPage() {
  useDocumentTitle('Admissions');
  const query = useOpenCycles();
  const cycle = query.data?.[0];
  return (
    <>
      <PageHero
        title={cycle ? `${cycle.name} are open` : 'Admissions'}
        description={cycle ? `Apply by ${formatDate(cycle.closesAt)} for classes starting ${formatDate(cycle.classesStartOn)}.` : 'Everything you need to know about joining Northbridge.'}
        breadcrumbs={[{ label: 'Admissions' }]}
        image="/images/students.png"
      >
        <div className="flex flex-wrap gap-4">
          <Button asChild variant="public-cta" size="xl"><a href="#apply">Start application<ArrowRight aria-hidden="true" /></a></Button>
          <Button asChild variant="public-outline-light" size="xl"><Link to="/admissions/inquiry">Ask admissions</Link></Button>
        </div>
      </PageHero>

      <Section>
        <SectionHeading index="01" eyebrow="How to apply" title={`${['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][steps.length] ?? steps.length} steps to Northbridge`} />
        <ol className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="flex flex-col rounded-xl bg-ink-50 p-5">
              <span className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-lg bg-white text-ink-800 ring-1 ring-ink-200"><Icon className="size-[18px]" aria-hidden="true" /></span>
                <span className="font-display text-[12.5px] tabular-nums text-brand-600">Step {String(index + 1).padStart(2, '0')}</span>
              </span>
              <h3 className="mt-8 text-[17px] font-medium">{title}</h3>
              <p className="mt-1 text-[14px] leading-6 text-ink-500">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="subtle" id="apply">
        <QueryState query={query} loading={<Skeleton className="h-80" />}>
          {(cycles) => cycles.length === 0 ? (
            <EmptyState icon={CalendarClock} title="Admissions are currently closed" description="The next intake will be announced here. Leave your details and we’ll let you know." action={<Button asChild><Link to="/admissions/inquiry">Notify me</Link></Button>} />
          ) : cycles.map((item) => (
            <div key={item.code}>
              <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
                <Card className="p-7">
                  <Badge intent="success" dot>Open now</Badge>
                  <h2 className="mt-3 text-2xl font-semibold">Important dates</h2>
                  <dl className="mt-6 space-y-4">
                    {[['Applications open', item.opensAt], ['Last date to apply', item.closesAt], ['Admission test', item.testDate], ['Merit list', item.meritListDate], ['Classes begin', item.classesStartOn]].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4 border-b border-ink-100 pb-3"><dt className="text-ink-500">{label}</dt><dd className="font-semibold">{formatDate(value)}</dd></div>
                    ))}
                    <div className="flex justify-between gap-4"><dt className="text-ink-500">Application fee</dt><dd className="font-semibold">{formatMoney(item.applicationFee)}</dd></div>
                  </dl>
                  {daysUntil(item.closesAt) > 0 && <p className="mt-6 rounded-lg bg-warning-50 p-3 text-sm font-medium text-warning-700">{daysUntil(item.closesAt)} days left to apply</p>}
                </Card>
                <Card className="p-7">
                  <h2 className="text-2xl font-semibold">Programmes in this intake</h2>
                  <p className="mt-1 text-ink-500">{item.programs.length} programmes are accepting applications.</p>
                  <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                    {item.programs.map((program) => (
                      <li key={program.code}>
                        <Link to={`/academics/programs/${program.code}`} className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50">
                          <span><span className="block font-medium text-ink-900">{program.name}</span><span className="text-xs text-ink-500">{program.totalSeats} seats · {program.requiresInterview ? 'Test + interview' : 'Test'}</span></span>
                          <ArrowRight className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-info-200 bg-info-50 p-5 text-info-700" role="note">
                <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <p>The online applicant portal is being launched shortly. Until then, apply in person at the Admissions Office (Administration Block) or send us your details through the <Link to="/admissions/inquiry" className="font-semibold underline">admissions inquiry form</Link> and an officer will guide you.</p>
              </div>
            </div>
          ))}
        </QueryState>
      </Section>

      <Section>
        <SectionHeading title="Plan your application" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <IconTile icon={FileCheck2} title="Eligibility" text="Minimum marks and subjects" to="/admissions/eligibility" />
          <IconTile icon={CreditCard} title="Fee structure" text="What each programme costs" to="/admissions/fee-structure" />
          <IconTile icon={CheckCircle2} title="Scholarships" text="Financial support you can get" to="/admissions/scholarships" />
          <IconTile icon={GraduationCap} title="International" text="Applying from abroad" to="/admissions/international" />
        </div>
      </Section>
    </>
  );
}
