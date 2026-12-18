import { Link } from 'react-router-dom';
import { useEligibility } from '@/features/admissions/queries';
import { Card, QueryState } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-04 Eligibility — docs/12. */
export default function EligibilityPage() {
  useDocumentTitle('Eligibility criteria');
  const query = useEligibility();
  return (
    <>
      <PageHero title="Eligibility criteria" description="Minimum qualifications for each group of programmes. Meeting the minimum makes you eligible to sit the admission test." breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Eligibility' }]} />
      <Section>
        <QueryState query={query}>
          {(sets) => (
            <div className="grid gap-6 lg:grid-cols-2">
              {sets.map((set) => (
                <Card key={set.name} className="overflow-hidden">
                  <div className="border-b border-ink-200 bg-ink-25 px-6 py-4"><h2 className="text-xl font-semibold">{set.name}</h2></div>
                  <table className="w-full text-left">
                    <caption className="sr-only">{set.name}</caption>
                    <thead className="text-xs uppercase tracking-[0.08em] text-ink-500"><tr><th scope="col" className="px-6 pt-4 font-semibold">Qualification</th><th scope="col" className="px-6 pt-4 font-semibold">Minimum</th></tr></thead>
                    <tbody>
                      {set.rules.map((rule) => (
                        <tr key={rule.qualificationLevel} className="align-top">
                          <td className="px-6 py-3"><p className="font-medium capitalize">{rule.qualificationLevel}</p><p className="text-sm text-ink-500">{rule.note}</p></td>
                          <td className="px-6 py-3 font-display text-lg font-semibold text-brand-700">{rule.minPercent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {set.programs.length > 0 && (
                    <div className="flex flex-wrap gap-2 border-t border-ink-100 px-6 py-4">
                      {set.programs.map((program) => <Link key={program.code} to={`/academics/programs/${program.code}`} className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700 hover:bg-brand-100">{program.shortName}</Link>)}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </QueryState>
      </Section>
    </>
  );
}
