import { Link, useSearchParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useFeeStructures } from '@/features/finance/queries';
import { Button, QueryState, Select, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { formatMoney } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-04 Fee structure — docs/12. */
export default function FeeStructurePage() {
  useDocumentTitle('Fee structure');
  const [params, setParams] = useSearchParams();
  const program = params.get('program') ?? '';
  const all = useFeeStructures();
  const structures = all.data ?? [];
  const visible = program ? structures.filter((structure) => structure.programCode === program) : structures;
  return (
    <>
      <PageHero title="Fee structure" breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Fee structure' }]} />
      <Section>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 print:hidden">
          <label className="w-full max-w-sm">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Programme</span>
            <Select value={program} onChange={(event) => setParams(event.target.value ? { program: event.target.value } : {})}>
              <option value="">All programmes</option>
              {structures.map((structure) => <option key={structure.programCode} value={structure.programCode}>{structure.programName}</option>)}
            </Select>
          </label>
          <Button variant="secondary" onClick={() => window.print()}><Printer aria-hidden="true" />Print / save as PDF</Button>
        </div>
        <QueryState query={all} loading={<Skeleton className="h-96" />}>
          {() => (
            <div className="overflow-x-auto rounded-xl border border-ink-200 bg-white">
              <table className="stack-rows w-full min-w-[760px] text-left">
                <caption className="sr-only">Fees by programme ({visible[0]?.academicYearLabel})</caption>
                <thead className="sticky top-0 bg-ink-50 text-sm text-ink-600">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Programme</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">Tuition / semester</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">Other / semester</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">One-time</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">First semester</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-semibold">Full programme (est.)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 tabular-nums">
                  {visible.map((structure) => {
                    const tuition = structure.perSemester.find((line) => line.code === 'TUITION')?.amount ?? 0;
                    return (
                      <tr key={structure.programCode} className="hover:bg-ink-25">
                        <th scope="row" className="px-5 py-4 text-left font-medium"><Link to={`/academics/programs/${structure.programCode}`} className="text-ink-900 hover:text-brand-700">{structure.programName}</Link><span className="block text-xs font-normal text-ink-500">{structure.levelName}, {structure.totalSemesters} semesters</span></th>
                        <td data-label="Tuition a semester" className="px-5 py-4 text-right">{formatMoney(tuition)}</td>
                        <td data-label="Other fees a semester" className="px-5 py-4 text-right">{formatMoney(structure.semesterTotal - tuition)}</td>
                        <td data-label="One-time" className="px-5 py-4 text-right">{formatMoney(structure.oneTimeTotal)}</td>
                        <td data-label="First semester" className="px-5 py-4 text-right font-semibold text-brand-700">{formatMoney(structure.firstSemesterTotal)}</td>
                        <td data-label="Full programme (est.)" className="px-5 py-4 text-right">{formatMoney(structure.programTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </QueryState>
        {visible.length === 1 && (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {[['Charged every semester', visible[0].perSemester], ['Charged once at admission', visible[0].oneTime]].map(([title, lines]) => (
              <div key={title} className="rounded-xl border border-ink-200 p-6">
                <h2 className="text-lg font-semibold">{title}</h2>
                <ul className="mt-3 divide-y divide-ink-100">{lines.map((line) => <li key={line.code} className="flex justify-between py-2.5"><span>{line.name}</span><span className="tabular-nums">{formatMoney(line.amount)}</span></li>)}</ul>
              </div>
            ))}
          </div>
        )}
        <p className="mt-6 text-sm text-ink-500">Fees are for the {structures[0]?.academicYearLabel} academic year and may be revised annually. The security deposit is refundable on completion or withdrawal.</p>
      </Section>
    </>
  );
}
