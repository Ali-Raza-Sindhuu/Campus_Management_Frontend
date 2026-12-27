import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, CreditCard, FileCheck2, GraduationCap } from 'lucide-react';
import { useOpenCycles } from '@/features/admissions/queries';
import { Badge, Button, Card, EmptyState, QueryState, Skeleton } from '@/shared/ui';
import { PageHero, Section, SectionHeading } from '@/shared/ui/public';
import { daysUntil, formatDate, formatMoney, plural } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { IconTile } from '../components/Cards';

const steps = [
  { title: 'Apply online', text: 'Your details, marks and up to three programmes.' },
  { title: 'Pay the fee', text: 'Take the challan to any partner bank.' },
  { title: 'Document check', text: 'The admissions office verifies your papers.' },
  { title: 'Test and interview', text: 'Sit the admission test on campus.' },
  { title: 'Merit list', text: 'Accept your offer and pay to enrol.' },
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
        image="/media/site/graduate.jpg"
      >
        <div className="flex flex-wrap gap-4">
          <Button asChild variant="public-light" size="lg"><Link to="/apply">Start application</Link></Button>
          <Button asChild variant="public-outline-light" size="lg"><Link to="/admissions/inquiry">Ask admissions</Link></Button>
        </div>
      </PageHero>

      <Section>
        <SectionHeading title={`${['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][steps.length] ?? steps.length} steps to Northbridge`} />
        <ol className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="border-t-[3px] border-brand-600 pt-4">
              <span className="font-display text-[34px] font-medium leading-none text-brand-600">{index + 1}</span>
              <h3 className="mt-3 text-[19px] font-medium leading-snug">{title}</h3>
              <p className="mt-1.5 text-[14.5px] leading-6 text-ink-600">{text}</p>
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
                  <Button asChild variant="public-cta" size="lg" className="mt-7 w-full"><Link to="/apply">Apply now, {plural(daysUntil(item.closesAt), 'day')} left</Link></Button>
                </Card>
                <Card className="p-7">
                  <h2 className="text-2xl font-semibold">Programmes in this intake</h2>
                  <p className="mt-1 text-ink-500">{item.programs.length} programmes are accepting applications.</p>
                  <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                    {item.programs.map((program) => (
                      <li key={program.code}>
                        <Link to={`/academics/programs/${program.code}`} className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50">
                          <span><span className="block font-medium text-ink-900">{program.name}</span><span className="text-xs text-ink-500">{program.totalSeats} seats, {program.requiresInterview ? 'test and interview' : 'admission test'}</span></span>
                          <ArrowRight className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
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
