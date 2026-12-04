import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { PageHero } from '@/components/shared/PageHero';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicProgramCatalog } from '@/modules/academic/catalog/api/catalogApi';
import { publicProgrammeLevel } from '@/services/publicContentService';
import type { PublicProgramListItem } from '@/modules/academic/catalog/types/catalog';
import { Pagination } from '@/components/ui/data-table/Pagination';
import { paths } from '@/routes/paths';

const pageSize = 12;

export function ProgramsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [compare, setCompare] = useState<PublicProgramListItem[]>([]);
  const search = searchParams.get('search') ?? searchParams.get('q') ?? '';
  const degreeLevel = searchParams.get('degreeLevel') ?? '';
  const faculty = searchParams.get('faculty') ?? '';
  const duration = searchParams.get('duration') ?? '';
  const intakeTerm = searchParams.get('intakeTerm') ?? '';
  const sort = (searchParams.get('sort') === '-name' ? '-name' : 'name') as 'name' | '-name';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const programsQuery = useQuery({
    queryKey: ['public-program-catalog', page, search, degreeLevel, faculty, duration, intakeTerm, sort],
    queryFn: () => getPublicProgramCatalog({
      page,
      pageSize,
      search,
      degreeLevel: degreeLevel || undefined,
      faculty: faculty || undefined,
      duration: duration || undefined,
      intakeTerm: intakeTerm || undefined,
      sort,
    }),
  });
  const programmes = programsQuery.data?.items ?? [];

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (key === 'search') next.delete('q');
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  }

  function changePage(nextPage: number) {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
  }

  function toggleCompare(program: PublicProgramListItem) {
    setCompare((current) => current.some((item) => item.program_id === program.program_id)
      ? current.filter((item) => item.program_id !== program.program_id)
      : current.length < 3 ? [...current, program] : current);
  }

  return (
    <>
      <PageHero eyebrow="Find your direction" title="Programmes built around possibility" description="Explore undergraduate and graduate study across disciplines. Compare options, ask questions, and find the path that fits your ambitions." />
      <section className="border-b border-slate-200/80 bg-slate-50 py-16 md:py-20">
        <div className="public-container grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold">Find a programme</h2>
            <label htmlFor="programme-search" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Search</label>
            <Input id="programme-search" type="search" value={search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Programme or subject" />
            <label htmlFor="programme-sort" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Sort by</label>
            <select id="programme-sort" value={sort} onChange={(event) => updateFilter('sort', event.target.value)} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm">
              <option value="name">Name (A to Z)</option>
              <option value="-name">Name (Z to A)</option>
            </select>
            <label htmlFor="degree-level-filter" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Study level</label>
            <select id="degree-level-filter" value={degreeLevel} onChange={(event) => updateFilter('degreeLevel', event.target.value)} className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm">
              <option value="">All levels</option>
              <option value="BACHELOR">Bachelor</option>
              <option value="MASTER">Master</option>
              <option value="MPHIL">MPhil</option>
              <option value="DOCTORATE">Doctorate</option>
              <option value="GRADUATE">Graduate</option>
            </select>
            <label htmlFor="faculty-filter" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Faculty</label>
            <Input id="faculty-filter" value={faculty} onChange={(event) => updateFilter('faculty', event.target.value)} placeholder="Faculty name or code" />
            <label htmlFor="duration-filter" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Duration</label>
            <Input id="duration-filter" value={duration} onChange={(event) => updateFilter('duration', event.target.value)} placeholder="e.g. 4 years" />
            <label htmlFor="intake-filter" className="mb-2 mt-5 block text-xs font-medium text-ink-muted">Intake</label>
            <Input id="intake-filter" value={intakeTerm} onChange={(event) => updateFilter('intakeTerm', event.target.value)} placeholder="Term name or code" />
          </aside>

          <div className="min-w-0">
            {compare.length > 0 && (
              <section aria-label="Programme comparison" className="mb-6 rounded-2xl border border-primary/30 bg-primary-soft p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="font-semibold">Compare programmes</h2><p className="mt-1 text-xs text-ink-muted">Compare up to three options side by side.</p></div>
                  <button type="button" onClick={() => setCompare([])} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:text-primary">Clear<X className="h-4 w-4" /></button>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {compare.map((item) => <article key={item.program_id} className="rounded-xl bg-white p-4"><h3 className="font-semibold">{item.name}</h3><p className="mt-2 text-xs text-ink-muted">{item.degree_level_name ?? item.academic_level} · {item.duration ?? 'Not specified'}</p><p className="mt-1 text-xs text-ink-muted">{item.faculty}</p></article>)}
                </div>
              </section>
            )}
            {programsQuery.isPending ? <p role="status" className="py-12 text-ink-muted">Loading published programmes…</p>
              : programsQuery.isError ? <p role="alert" className="py-12 text-danger">{getApiErrorMessage(programsQuery.error, 'Programmes could not be loaded.')}</p>
                : !programmes.length ? <p role="status" className="py-12 text-ink-muted">{search ? 'No published programmes match your search.' : 'No approved programmes are currently published.'}</p>
                  : (
                    <>
                      <p className="mb-5 text-sm text-ink-muted">Showing {programsQuery.data?.total ?? 0} matching published programmes</p>
                      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {programmes.map((program) => {
                          const added = compare.some((item) => item.program_id === program.program_id);
                          return (
                            <article key={program.program_id} className="public-lift flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:border-primary/40 hover:shadow-xl">
                              <Link to={`${paths.programs}/${program.slug}`} aria-label={`View ${program.name}`} className="block overflow-hidden">
                                <UniversityImage src={program.banner_url ?? publicImages.campusWalk} alt="Campus learning environment" className="aspect-[16/10] w-full" imageClassName="transition-transform duration-500 hover:scale-105" />
                              </Link>
                              <div className="flex flex-1 flex-col p-6">
                                <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{publicProgrammeLevel(program.academic_level)}</span>
                                  <span>{program.duration ?? 'Duration not specified'}</span>
                                </div>
                                <h2 className="mt-3 text-lg font-bold leading-snug text-ink">{program.page_title || program.name}</h2>
                                <p className="mt-1 text-xs font-medium text-primary">{program.faculty ?? 'Faculty not specified'}</p>
                                <p className="mt-3 line-clamp-3 text-sm leading-6 text-ink-muted">{program.summary ?? program.description ?? ''}</p>
                                <div className="mt-auto flex min-h-11 items-center justify-between gap-2 border-t border-slate-100 pt-5">
                                  <Link to={`${paths.programs}/${program.slug}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
                                    View programme<ArrowRight className="h-4 w-4" />
                                  </Link>
                                  <button type="button" aria-pressed={added} disabled={!added && compare.length >= 3} onClick={() => toggleCompare(program)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-primary hover:text-primary disabled:opacity-40">
                                    {added ? <Check className="h-3.5 w-3.5 text-primary" /> : null}
                                    {added ? 'Added' : 'Compare'}
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                      <div className="mt-6"><Pagination page={page} pageSize={pageSize} totalCount={programsQuery.data?.total ?? 0} onPageChange={changePage} /></div>
                    </>
                  )}
          </div>
        </div>
      </section>
    </>
  );
}
