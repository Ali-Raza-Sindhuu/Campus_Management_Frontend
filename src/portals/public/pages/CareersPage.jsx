import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CalendarClock, HeartPulse, GraduationCap, Plane, Users } from 'lucide-react';
import { useVacancies } from '@/features/hr/queries';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import { PageHero, Section, SectionHeading } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { daysUntil, formatDate, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const perks = [
  [HeartPulse, 'Medical cover', 'For you and your family'],
  [GraduationCap, 'Study support', 'Tuition concessions and research grants'],
  [Plane, 'Conference travel', 'Present your work internationally'],
  [Users, 'Collegial culture', 'Mentoring for early-career staff'],
];

/** P-09 Careers — docs/12. */
export default function CareersPage() {
  useDocumentTitle('Careers');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? undefined;
  const query = useVacancies({ category });
  const tab = (active) => cn('rounded-md px-5 py-2 text-sm font-semibold transition', active ? 'bg-white text-brand-700 shadow-xs' : 'text-ink-600 hover:text-ink-900');
  return (
    <>
      <PageHero title="Work at Northbridge" description="Join a community of teachers, researchers and professionals shaping the next generation." breadcrumbs={[{ label: 'Careers' }]} image="/images/campus-hero.png" />
      <Section tone="subtle" className="py-12 md:py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {perks.map(([Icon, title, text]) => <div key={title} className="flex gap-3 rounded-xl bg-white p-5 ring-1 ring-ink-200"><Icon className="size-6 shrink-0 text-brand-600" aria-hidden="true" /><div><p className="font-display font-semibold">{title}</p><p className="text-sm text-ink-500">{text}</p></div></div>)}
        </div>
      </Section>
      <Section>
        <SectionHeading title="Open positions" />
        <div className="mb-6 inline-flex rounded-lg bg-ink-100 p-1" role="tablist" aria-label="Category">
          {[[undefined, 'All'], ['teaching', 'Faculty'], ['non_teaching', 'Staff']].map(([value, label]) => (
            <button key={label} type="button" role="tab" aria-selected={category === value} className={tab(category === value)} onClick={() => setParams(value ? { category: value } : {})}>{label}</button>
          ))}
        </div>
        {query.isPending ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-28" />)}</div> : query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : query.data.length === 0 ? (
          <EmptyState icon={BriefcaseBusiness} title="No open positions right now" description="New vacancies are posted here first — please check back soon." />
        ) : (
          <ul className="space-y-3">
            {query.data.map((vacancy) => (
              <li key={vacancy.slug}>
                <Link to={`/careers/${vacancy.slug}`} className="group flex flex-col gap-4 rounded-xl border border-ink-200 bg-white p-5 transition hover:border-brand-200 hover:shadow-raised md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap gap-2"><Badge intent={vacancy.category === 'teaching' ? 'brand' : 'info'}>{vacancy.category === 'teaching' ? 'Faculty' : 'Staff'}</Badge><Badge>{humanize(vacancy.employmentType)}</Badge></div>
                    <h3 className="mt-2 font-display text-lg font-semibold group-hover:text-brand-700">{vacancy.title}</h3>
                    <p className="text-sm text-ink-500">{vacancy.departmentName ?? vacancy.facultyName ?? 'Northbridge University'} · {vacancy.positions} {vacancy.positions === 1 ? 'position' : 'positions'}</p>
                  </div>
                  <div className="flex items-center gap-5">
                    <span className="flex items-center gap-1.5 text-sm text-ink-600"><CalendarClock className="size-4" aria-hidden="true" />Apply by {formatDate(vacancy.closesOn)}{daysUntil(vacancy.closesOn) <= 7 && <Badge intent="warning" className="ml-1">Closing soon</Badge>}</span>
                    <ArrowRight className="size-5 text-brand-600 transition group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
