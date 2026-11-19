import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import { PageHero } from '@/components/shared/PageHero';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicDepartments, getPublicPrograms } from '@/services/publicContentService';
import { useQuery } from '@tanstack/react-query';
import type { ProgrammeLevel } from '@/types/university';
import { paths } from '@/routes/paths';

type LevelFilter = 'all' | ProgrammeLevel;

const levels: { value: LevelFilter; label: string }[] = [
  { value: 'all', label: 'All levels' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'graduate', label: 'Graduate' },
  { value: 'postgraduate', label: 'Postgraduate' },
];

const programmeImages: Record<string, string> = {
  'bs-cs': publicImages.computerLab,
  'bs-se': 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&h=500&fit=crop&q=82',
  'bs-ai': publicImages.ai,
  'bs-it': 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&h=500&fit=crop&q=82',
  'bba': publicImages.business,
  'bs-ee': publicImages.engineering,
  'ms-cs': 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&h=500&fit=crop&q=82',
  'ms-ai': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&h=500&fit=crop&q=82',
  'mba': 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=500&fit=crop&q=82',
  'ms-se': 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800&h=500&fit=crop&q=82',
};

export function ProgramsPage() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [level, setLevel] = useState<LevelFilter>((params.get('level') as LevelFilter) || 'all');
  const [faculty, setFaculty] = useState('all');
  const [duration, setDuration] = useState('all');
  const [compare, setCompare] = useState<string[]>([]);
  const programsQuery = useQuery({ queryKey: ['public-programs'], queryFn: getPublicPrograms });
  const departmentsQuery = useQuery({ queryKey: ['public-departments'], queryFn: getPublicDepartments });
  const programmes = programsQuery.data ?? [];
  const faculties = [...new Set(programmes.map((program) => program.faculty))].sort();
  const durations = [...new Set(programmes.map((program) => program.duration))].sort();

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return programmes.filter((program) => {
      return (level === 'all' || program.level === level)
        && (faculty === 'all' || program.faculty === faculty)
        && (duration === 'all' || program.duration === duration)
        && (!term || `${program.name} ${program.faculty} ${program.summary}`.toLowerCase().includes(term));
    });
  }, [programmes, query, level, faculty, duration]);
  const compareItems = programmes.filter((program) => compare.includes(program.id));

  function toggleCompare(id: string) {
    setCompare((current) => current.includes(id)
      ? current.filter((value) => value !== id)
      : current.length < 3 ? [...current, id] : current);
  }

  return (
    <>
      <PageHero eyebrow="Find your direction" title="Programmes built around possibility" description="Explore undergraduate and graduate study across disciplines. Compare options, ask questions, and find the path that fits your ambitions." />
      <section className="bg-slate-50 py-16 md:py-20 border-b border-slate-200/80">
        <div className="public-container grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold">Find a programme</h2>
            <label htmlFor="programme-search" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Search</label>
            <Input id="programme-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Programme or subject" />
            <fieldset className="mt-6">
              <legend className="mb-2 text-xs font-medium text-ink-muted">Study level</legend>
              <div className="space-y-1">
                {levels.map((item) => (
                  <label key={item.value} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                    <input type="radio" name="programme-level" checked={level === item.value} onChange={() => setLevel(item.value)} className="h-4 w-4 accent-primary" />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label htmlFor="faculty-filter" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Faculty</label>
            <select id="faculty-filter" value={faculty} onChange={(event) => setFaculty(event.target.value)} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <option value="all">All faculties</option>
              {faculties.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <label htmlFor="duration-filter" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Duration</label>
            <select id="duration-filter" value={duration} onChange={(event) => setDuration(event.target.value)} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <option value="all">Any duration</option>
              {durations.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            {departmentsQuery.isError && <p role="status" className="mt-4 text-xs text-ink-muted">{getApiErrorMessage(departmentsQuery.error, 'Department list is temporarily unavailable.')}</p>}
          </aside>

          <div className="min-w-0">
            {compareItems.length > 0 && (
              <section aria-label="Programme comparison" className="mb-6 rounded-2xl border border-primary/30 bg-primary-soft p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="font-semibold">Compare programmes</h2><p className="mt-1 text-xs text-ink-muted">Compare up to three options side by side.</p></div>
                  <button type="button" onClick={() => setCompare([])} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:text-primary">Clear<X className="h-4 w-4" /></button>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {compareItems.map((item) => <article key={item.id} className="rounded-xl bg-white p-4"><h3 className="font-semibold">{item.name}</h3><p className="mt-2 text-xs text-ink-muted">{item.level} · {item.duration}</p><p className="mt-1 text-xs text-ink-muted">{item.faculty}</p></article>)}
                </div>
              </section>
            )}
            {programsQuery.isLoading ? <p role="status" className="py-12 text-ink-muted">Loading programmes…</p>
              : programsQuery.isError ? <p role="alert" className="py-12 text-danger">{getApiErrorMessage(programsQuery.error, 'Programmes could not be loaded.')}</p>
                : !programmes.length ? <p role="status" className="py-12 text-ink-muted">Approved programme information is not available yet. Please check back soon.</p>
                  : results.length ? (
                    <>
                      <p className="mb-5 text-sm text-ink-muted">{results.length} {results.length === 1 ? 'programme' : 'programmes'} found</p>
                      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {results.map((program) => {
                          const imgSrc = programmeImages[program.id] ?? publicImages.campusWalk;
                          return (
                            <article key={program.id} className="public-lift flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm hover:border-primary/40 hover:shadow-xl transition-all">
                              <Link to={`${paths.programs}/${program.id}`} aria-label={`View ${program.name}`} className="block overflow-hidden">
                                <UniversityImage src={imgSrc} alt={`${program.name} students learning`} className="aspect-[16/10] w-full" imageClassName="transition-transform duration-500 hover:scale-105" />
                              </Link>
                              <div className="flex flex-1 flex-col p-6">
                                <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{program.level}</span>
                                  <span>{program.duration}</span>
                                </div>
                                <h2 className="mt-3 text-lg font-bold leading-snug text-ink">{program.name}</h2>
                                <p className="mt-1 text-xs font-medium text-primary">{program.faculty}</p>
                                <p className="mt-3 line-clamp-3 text-sm leading-6 text-ink-muted">{program.summary}</p>
                                <div className="mt-auto pt-5 flex min-h-11 items-center justify-between gap-2 border-t border-slate-100">
                                  <Link to={`${paths.programs}/${program.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
                                    View programme<ArrowRight className="h-4 w-4" />
                                  </Link>
                                  <button type="button" aria-pressed={compare.includes(program.id)} disabled={!compare.includes(program.id) && compare.length >= 3} onClick={() => toggleCompare(program.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-primary hover:text-primary transition-colors disabled:opacity-40">
                                    {compare.includes(program.id) ? <Check className="h-3.5 w-3.5 text-primary" /> : null}
                                    {compare.includes(program.id) ? 'Added' : 'Compare'}
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </>
                  ) : <p role="status" className="rounded-xl bg-primary-soft p-8 text-center text-sm text-ink-muted">No programmes match those filters. Try broadening your search.</p>}
          </div>
        </div>
      </section>
    </>
  );
}
