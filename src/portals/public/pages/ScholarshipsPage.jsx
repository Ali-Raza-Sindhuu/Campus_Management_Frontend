import { Link } from 'react-router-dom';
import { Award, HandCoins, HeartHandshake, Landmark, Medal, Trophy, Users } from 'lucide-react';
import { useScholarships } from '@/features/finance/queries';
import { Badge, Button, Card, QueryState } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { formatMoney, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const icons = { merit: Trophy, need_based: HeartHandshake, external: Landmark, sports: Medal, hafiz: Award, employee_ward: Users };

/** P-04 Scholarships — docs/12. */
export default function ScholarshipsPage() {
  useDocumentTitle('Scholarships');
  const query = useScholarships();
  return (
    <>
      <PageHero title="Scholarships & financial aid" description="More than a third of our students receive support. Talent should never be held back by cost." breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Scholarships' }]} />
      <Section>
        <QueryState query={query}>
          {(schemes) => (
            <div className="grid gap-6 md:grid-cols-2">
              {schemes.map((scheme) => {
                const Icon = icons[scheme.schemeType] ?? HandCoins;
                return (
                  <Card key={scheme.code} as="article" className="flex flex-col p-7">
                    <div className="flex items-start justify-between gap-4">
                      <span className="flex size-12 items-center justify-center rounded-lg bg-ink-50 text-ink-800 ring-1 ring-ink-200"><Icon className="size-6" aria-hidden="true" /></span>
                      <span className="text-right"><span className="block font-display text-3xl font-medium tabular-nums text-brand-700">{scheme.valueType === 'percent' ? `${scheme.value}%` : formatMoney(scheme.value)}</span><span className="text-sm text-ink-500">{scheme.valueType === 'percent' ? 'of tuition' : 'per year'}</span></span>
                    </div>
                    <h2 className="mt-5 text-xl font-semibold">{scheme.name}</h2>
                    <div className="mt-2 flex flex-wrap gap-2"><Badge intent="brand">{humanize(scheme.schemeType)}</Badge>{scheme.fundingSource && <Badge>{scheme.fundingSource}</Badge>}</div>
                    <p className="mt-4 text-ink-600">{scheme.summary}</p>
                    <dl className="mt-5 space-y-3 border-t border-ink-100 pt-5 text-[15px]">
                      <div><dt className="font-semibold text-ink-900">Who can apply</dt><dd className="text-ink-600">{scheme.eligibility}</dd></div>
                      <div><dt className="font-semibold text-ink-900">How to apply</dt><dd className="text-ink-600">{scheme.howToApply}</dd></div>
                      {scheme.renewalMinCgpa && <div><dt className="font-semibold text-ink-900">Renewal</dt><dd className="text-ink-600">Maintain a CGPA of {scheme.renewalMinCgpa.toFixed(2)} or above each semester.</dd></div>}
                    </dl>
                  </Card>
                );
              })}
            </div>
          )}
        </QueryState>
        <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-ink-200 bg-ink-50 p-10 text-center">
          <h2 className="text-2xl font-medium">Not sure which scholarship fits you?</h2>
          <p className="max-w-xl text-ink-600">Our Financial Aid Office will review your situation and guide you.</p>
          <Button asChild variant="public-cta" size="lg"><Link to="/admissions/inquiry">Talk to financial aid</Link></Button>
        </div>
      </Section>
    </>
  );
}
