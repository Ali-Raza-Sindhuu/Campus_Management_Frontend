import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SearchX, X } from 'lucide-react';
import { useDegreeLevels, useFaculties, usePrograms } from '@/features/academic/queries';
import { Button, CardGridSkeleton, EmptyState, ErrorState, Input, Select } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { ProgramCard } from '../components/Cards';

const FILTER_KEYS = ['faculty', 'level', 'mode', 'search', 'admissionOpen'];

/** P-03 Programme finder — docs/12. All filters live in the URL so results are shareable. */
export default function ProgramsPage() {
  useDocumentTitle('Programmes');
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? undefined]));
  const [searchText, setSearchText] = useState(filters.search ?? '');
  const faculties = useFaculties();
  const levels = useDegreeLevels();
  const programs = usePrograms(filters);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  useEffect(() => {
    const timer = setTimeout(() => { if ((filters.search ?? '') !== searchText.trim()) update('search', searchText.trim()); }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const activeCount = FILTER_KEYS.filter((key) => filters[key]).length;
  const clear = () => { setSearchText(''); setParams({}, { replace: true }); };

  return (
    <>
      <PageHero title="Find your programme" description="Browse undergraduate, graduate and doctoral programmes across all faculties." breadcrumbs={[{ label: 'Academics' }, { label: 'Programmes' }]} />
      <Section className="pt-10 md:pt-12">
        <div className="sticky top-16 z-20 -mx-2 mb-8 rounded-xl border border-ink-200 bg-white/95 p-3 shadow-card backdrop-blur">
          <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
            <label className="relative">
              <span className="sr-only">Search programmes</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <Input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search by name, code or department" className="pl-10" />
            </label>
            <Select aria-label="Faculty" value={filters.faculty ?? ''} onChange={(event) => update('faculty', event.target.value)}>
              <option value="">All faculties</option>
              {(faculties.data ?? []).map((faculty) => <option key={faculty.code} value={faculty.code}>{faculty.name.replace('Faculty of ', '')}</option>)}
            </Select>
            <Select aria-label="Degree level" value={filters.level ?? ''} onChange={(event) => update('level', event.target.value)}>
              <option value="">All levels</option>
              {(levels.data ?? []).map((level) => <option key={level.code} value={level.code}>{level.name}</option>)}
            </Select>
            <Select aria-label="Study mode" value={filters.mode ?? ''} onChange={(event) => update('mode', event.target.value)}>
              <option value="">Any timing</option>
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
              <option value="weekend">Weekend</option>
            </Select>
            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-medium text-ink-700 ring-1 ring-inset ring-ink-300 hover:ring-brand-300">
              <input type="checkbox" className="size-4 accent-brand-600" checked={filters.admissionOpen === 'true'} onChange={(event) => update('admissionOpen', event.target.checked ? 'true' : '')} />
              Admissions open
            </label>
          </div>
        </div>
        <div className="mb-6 flex items-center justify-between">
          <p className="text-ink-600" aria-live="polite">{programs.data ? `${programs.data.length} programme${programs.data.length === 1 ? '' : 's'}` : 'Loading programmes…'}</p>
          {activeCount > 0 && <Button variant="ghost" size="sm" onClick={clear}><X aria-hidden="true" />Clear filters ({activeCount})</Button>}
        </div>
        {programs.isPending ? <CardGridSkeleton /> : programs.isError ? <ErrorState error={programs.error} onRetry={programs.refetch} /> : programs.data.length === 0 ? (
          <EmptyState icon={SearchX} title="No programmes match your filters" description="Try a different faculty or level, or clear the filters to see everything." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
        ) : (
          <div className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${programs.isPlaceholderData ? 'opacity-60' : ''}`}>
            {programs.data.map((program) => <ProgramCard key={program.code} program={program} />)}
          </div>
        )}
      </Section>
    </>
  );
}
